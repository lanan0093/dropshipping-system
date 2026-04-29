import { prisma } from '../config/database'
import { Errors } from '../middleware/errorHandler'

export interface CreateOrderInput {
  shopId: string
  platformOrderId: string
  productId: string
  variantId?: string
  quantity: number
  totalAmount: number
  currency: string
  costPrice: number
  customerName?: string
  customerEmail?: string
  shippingAddress?: any
}

export const orderService = {
  async createOrder(input: CreateOrderInput, userId: string) {
    // Validate shop access
    const shop = await prisma.shop.findFirst({
      where: { id: input.shopId, userId },
    })

    if (!shop) {
      throw Errors.NotFound('Shop not found')
    }

    // Validate product exists
    const product = await prisma.product.findFirst({
      where: { id: input.productId, shopId: input.shopId },
    })

    if (!product) {
      throw Errors.NotFound('Product not found')
    }

    // Calculate profit
    const costTotal = input.costPrice * input.quantity
    const profit = input.totalAmount - costTotal

    // Create order
    const order = await prisma.order.create({
      data: {
        shopId: input.shopId,
        platformOrderId: input.platformOrderId,
        productId: input.productId,
        variantId: input.variantId,
        quantity: input.quantity,
        totalAmount: input.totalAmount,
        currency: input.currency,
        costPrice: costTotal,
        profit,
        status: 'PENDING',
        customerName: input.customerName,
        customerEmail: input.customerEmail,
        shippingAddress: input.shippingAddress,
      },
      include: {
        product: true,
        variant: true,
        shop: true,
      },
    })

    return order
  },

  async getShopOrders(shopId: string, userId: string) {
    // Validate shop access
    await prisma.shop.findFirstOrThrow({
      where: { id: shopId, userId },
    })

    const orders = await prisma.order.findMany({
      where: { shopId },
      include: {
        product: true,
        variant: true,
      },
      orderBy: { createdAt: 'desc' },
    })

    return orders
  },

  async getOrderById(orderId: string, userId: string) {
    const order = await prisma.order.findFirst({
      where: { id: orderId },
      include: {
        product: true,
        variant: true,
        shop: true,
      },
    })

    if (!order) {
      throw Errors.NotFound('Order not found')
    }

    // Validate user has access to this order's shop
    if (order.shop.userId !== userId) {
      throw Errors.Forbidden('You do not have access to this order')
    }

    return order
  },

  async updateOrderStatus(orderId: string, userId: string, status: string) {
    const order = await this.getOrderById(orderId, userId)

    const updatedOrder = await prisma.order.update({
      where: { id: orderId },
      data: { status: status as any },
      include: {
        product: true,
        variant: true,
      },
    })

    return updatedOrder
  },

  async updatePurchaseInfo(
    orderId: string,
    userId: string,
    data: {
      purchaseOrderId?: string
      purchaseUrl?: string
      purchaseStatus?: string
      trackingNumber?: string
      trackingCarrier?: string
    }
  ) {
    const order = await this.getOrderById(orderId, userId)

    const updatedOrder = await prisma.order.update({
      where: { id: orderId },
      data: {
        purchaseOrderId: data.purchaseOrderId,
        purchaseUrl: data.purchaseUrl,
        purchaseStatus: data.purchaseStatus,
        trackingNumber: data.trackingNumber,
        trackingCarrier: data.trackingCarrier,
      },
      include: {
        product: true,
        variant: true,
      },
    })

    return updatedOrder
  },

  async getOrderStats(shopId: string, userId: string) {
    // Validate shop access
    await prisma.shop.findFirstOrThrow({
      where: { id: shopId, userId },
    })

    // Get stats by status
    const statsByStatus = await prisma.order.groupBy({
      by: ['status'],
      where: { shopId },
      _count: {
        status: true,
      },
      _sum: {
        totalAmount: true,
        profit: true,
      },
    })

    // Get daily stats for last 7 days
    const sevenDaysAgo = new Date()
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)

    const dailyStats = await prisma.order.groupBy({
      by: ['createdAt'],
      where: {
        shopId,
        createdAt: {
          gte: sevenDaysAgo,
        },
      },
      _count: {
        id: true,
      },
      _sum: {
        totalAmount: true,
        profit: true,
      },
    })

    return {
      byStatus: statsByStatus,
      daily: dailyStats,
    }
  },

  async getTopProducts(shopId: string, userId: string, limit: number = 10) {
    await prisma.shop.findFirstOrThrow({
      where: { id: shopId, userId },
    })

    const topProducts = await prisma.order.groupBy({
      by: ['productId'],
      where: { shopId },
      _sum: {
        quantity: true,
        profit: true,
      },
      _count: {
        id: true,
      },
      orderBy: {
        _sum: {
          profit: 'desc',
        },
      },
      take: limit,
    })

    // Get product details
    const productIds = topProducts.map((p) => p.productId)
    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
      select: {
        id: true,
        title: true,
        images: true,
      },
    })

    return topProducts.map((stat) => ({
      ...stat,
      product: products.find((p) => p.id === stat.productId),
    }))
  },
}
