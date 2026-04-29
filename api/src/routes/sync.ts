import { Router, Request, Response } from 'express'
import { param, body } from 'express-validator'
import { authenticate, AuthRequest } from '../middleware/auth'
import { asyncHandler, Errors } from '../middleware/errorHandler'
import { prisma } from '../config/database'

const router = Router()

// Mock TikTok Shop API (replace with actual API integration)
async function mockFetchTikTokOrders(shopId: string, accessToken: string) {
  // In production, this would call TikTok Shop API
  // https://partner.tiktokshop.com/docv2/page/63b5b9f6b0adf90046ec5e6c

  // Return mock data for development
  return [
    {
      platformOrderId: `TT-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      productId: 'mock-product-1',
      quantity: 2,
      totalAmount: 59.99,
      currency: 'USD',
      customerName: 'John Smith',
      customerEmail: 'john@example.com',
      status: 'PENDING' as const,
      createdAt: new Date().toISOString(),
    },
    {
      platformOrderId: `TT-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      productId: 'mock-product-2',
      quantity: 1,
      totalAmount: 29.99,
      currency: 'USD',
      customerName: 'Emma Johnson',
      customerEmail: 'emma@example.com',
      status: 'CONFIRMED' as const,
      createdAt: new Date(Date.now() - 86400000).toISOString(),
    },
  ]
}

// Sync orders from TikTok Shop
router.post(
  '/shop/:shopId/sync',
  authenticate,
  [param('shopId').isUUID().withMessage('Invalid shop ID')],
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { shopId } = req.params

    // Get shop with access token
    const shop = await prisma.shop.findFirst({
      where: { id: shopId, userId: req.user!.id },
    })

    if (!shop) {
      throw Errors.NotFound('Shop not found')
    }

    if (!shop.accessToken) {
      throw Errors.BadRequest('Shop not authorized. Please connect TikTok Shop first.')
    }

    // Fetch orders from TikTok Shop API (mock for now)
    const platformOrders = await mockFetchTikTokOrders(shopId, shop.accessToken)

    const results = {
      created: 0,
      updated: 0,
      errors: 0,
      orders: [] as any[],
    }

    for (const platformOrder of platformOrders) {
      try {
        // Check if order already exists
        const existingOrder = await prisma.order.findFirst({
          where: {
            shopId,
            platformOrderId: platformOrder.platformOrderId,
          },
        })

        // Find product by platform product ID
        const product = await prisma.product.findFirst({
          where: {
            shopId,
            platformProductId: platformOrder.productId,
          },
        })

        const orderData = {
          shopId,
          platformOrderId: platformOrder.platformOrderId,
          productId: product?.id || '',
          quantity: platformOrder.quantity,
          totalAmount: platformOrder.totalAmount,
          currency: platformOrder.currency,
          costPrice: product ? Number(product.costPrice) * platformOrder.quantity : 0,
          profit: product
            ? platformOrder.totalAmount - Number(product.costPrice) * platformOrder.quantity
            : 0,
          status: platformOrder.status,
          customerName: platformOrder.customerName,
          customerEmail: platformOrder.customerEmail,
        }

        if (existingOrder) {
          // Update existing order
          const updated = await prisma.order.update({
            where: { id: existingOrder.id },
            data: {
              shopId: orderData.shopId,
              platformOrderId: orderData.platformOrderId,
              productId: orderData.productId,
              quantity: orderData.quantity,
              totalAmount: orderData.totalAmount,
              currency: orderData.currency,
              costPrice: orderData.costPrice,
              profit: orderData.profit,
              status: orderData.status as any,
              customerName: orderData.customerName,
              customerEmail: orderData.customerEmail,
            },
            include: {
              product: true,
              shop: true,
            },
          })
          results.updated++
          results.orders.push(updated)
        } else {
          // Create new order
          const created = await prisma.order.create({
            data: {
              shopId: orderData.shopId,
              platformOrderId: orderData.platformOrderId,
              productId: orderData.productId,
              quantity: orderData.quantity,
              totalAmount: orderData.totalAmount,
              currency: orderData.currency,
              costPrice: orderData.costPrice,
              profit: orderData.profit,
              status: orderData.status as any,
              customerName: orderData.customerName,
              customerEmail: orderData.customerEmail,
            },
            include: {
              product: true,
              shop: true,
            },
          })
          results.created++
          results.orders.push(created)
        }
      } catch (error) {
        console.error('Order sync error:', error)
        results.errors++
      }
    }

    res.json({
      success: true,
      data: results,
    })
  })
)

// Webhook for TikTok Shop order events
router.post(
  '/webhook/tiktok',
  asyncHandler(async (req: Request, res: Response) => {
    const { event, data } = req.body

    // Verify webhook signature in production
    // const signature = req.headers['x-tiktok-shop-signature']
    // verifySignature(signature, req.body)

    console.log('TikTok webhook received:', event, data)

    // Handle different event types
    switch (event) {
      case 'order.create':
        // New order created
        await handleOrderCreate(data)
        break
      case 'order.update':
        // Order updated
        await handleOrderUpdate(data)
        break
      case 'order.cancel':
        // Order cancelled
        await handleOrderCancel(data)
        break
      default:
        console.log('Unknown webhook event:', event)
    }

    res.json({ success: true })
  })
)

async function handleOrderCreate(data: any) {
  // Find shop by platform shop ID
  const shop = await prisma.shop.findFirst({
    where: { platformShopId: data.shop_id },
  })

  if (!shop) {
    console.error('Shop not found for webhook:', data.shop_id)
    return
  }

  // Find product
  const product = await prisma.product.findFirst({
    where: {
      shopId: shop.id,
      platformProductId: data.product_id,
    },
  })

  // Create order
  await prisma.order.create({
    data: {
      shopId: shop.id,
      platformOrderId: data.order_id,
      productId: product?.id || '',
      quantity: data.quantity,
      totalAmount: data.total_amount,
      currency: data.currency,
      costPrice: product ? Number(product.costPrice) * data.quantity : 0,
      profit: product
        ? data.total_amount - Number(product.costPrice) * data.quantity
        : 0,
      status: 'PENDING',
      customerName: data.customer?.name,
      customerEmail: data.customer?.email,
    },
  })
}

async function handleOrderUpdate(data: any) {
  const order = await prisma.order.findFirst({
    where: { platformOrderId: data.order_id },
  })

  if (!order) {
    console.error('Order not found for webhook:', data.order_id)
    return
  }

  await prisma.order.update({
    where: { id: order.id },
    data: {
      status: data.status,
      trackingNumber: data.tracking_number,
      trackingCarrier: data.tracking_carrier,
    },
  })
}

async function handleOrderCancel(data: any) {
  const order = await prisma.order.findFirst({
    where: { platformOrderId: data.order_id },
  })

  if (!order) {
    console.error('Order not found for webhook:', data.order_id)
    return
  }

  await prisma.order.update({
    where: { id: order.id },
    data: {
      status: 'CANCELLED',
    },
  })
}

// Get sync status
router.get(
  '/shop/:shopId/sync-status',
  authenticate,
  [param('shopId').isUUID().withMessage('Invalid shop ID')],
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { shopId } = req.params

    // Validate shop access
    await prisma.shop.findFirstOrThrow({
      where: { id: shopId, userId: req.user!.id },
    })

    // Get last sync time (most recent order)
    const lastOrder = await prisma.order.findFirst({
      where: { shopId },
      orderBy: { updatedAt: 'desc' },
      select: { updatedAt: true },
    })

    // Count pending orders
    const pendingCount = await prisma.order.count({
      where: { shopId, status: 'PENDING' },
    })

    res.json({
      success: true,
      data: {
        lastSyncAt: lastOrder?.updatedAt || null,
        pendingOrders: pendingCount,
        isConnected: true,
      },
    })
  })
)

export default router
