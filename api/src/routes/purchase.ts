import { Router } from 'express'
import { PrismaClient } from '@prisma/client'
import { authenticateToken, AuthRequest } from '../middleware/auth'

const router = Router()
const prisma = new PrismaClient()

// 获取采购订单列表
router.get('/', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { shopId, status } = req.query
    const userId = req.user?.id

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' })
    }

    const where: any = {
      shop: { userId },
    }

    if (shopId) {
      where.shopId = shopId as string
    }

    if (status) {
      where.status = status as string
    }

    const orders = await prisma.purchaseOrder.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        shop: {
          select: { name: true, platform: true },
        },
      },
    })

    res.json({ success: true, data: orders })
  } catch (error: any) {
    console.error('Get purchase orders error:', error)
    res.status(500).json({ error: error.message })
  }
})

// 创建采购订单
router.post('/', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { shopId, supplierName, supplierUrl, items, notes } = req.body
    const userId = req.user?.id

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' })
    }

    // 验证店铺归属
    const shop = await prisma.shop.findFirst({
      where: { id: shopId, userId },
    })

    if (!shop) {
      return res.status(403).json({ error: 'Shop not found or access denied' })
    }

    // 计算总成本
    const totalCost = items.reduce(
      (sum: number, item: any) => sum + item.costPrice * item.quantity,
      0
    )

    const order = await prisma.purchaseOrder.create({
      data: {
        shopId,
        supplierName,
        supplierUrl,
        status: 'DRAFT',
        items,
        totalCost,
        notes,
      },
    })

    res.json({ success: true, data: order })
  } catch (error: any) {
    console.error('Create purchase order error:', error)
    res.status(500).json({ error: error.message })
  }
})

// 获取单个采购订单
router.get('/:id', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params
    const userId = req.user?.id

    const order = await prisma.purchaseOrder.findFirst({
      where: {
        id,
        shop: { userId },
      },
      include: {
        shop: {
          select: { name: true, platform: true },
        },
      },
    })

    if (!order) {
      return res.status(404).json({ error: 'Purchase order not found' })
    }

    res.json({ success: true, data: order })
  } catch (error: any) {
    console.error('Get purchase order error:', error)
    res.status(500).json({ error: error.message })
  }
})

// 更新采购订单状态
router.patch('/:id/status', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params
    const { status, trackingNumber, trackingCarrier, platformOrderId, platformOrderUrl } = req.body
    const userId = req.user?.id

    const existing = await prisma.purchaseOrder.findFirst({
      where: { id, shop: { userId } },
    })

    if (!existing) {
      return res.status(404).json({ error: 'Purchase order not found' })
    }

    const updateData: any = { status }
    if (trackingNumber) updateData.trackingNumber = trackingNumber
    if (trackingCarrier) updateData.trackingCarrier = trackingCarrier
    if (platformOrderId) updateData.platformOrderId = platformOrderId
    if (platformOrderUrl) updateData.platformOrderUrl = platformOrderUrl

    const order = await prisma.purchaseOrder.update({
      where: { id },
      data: updateData,
    })

    // 如果已发货，更新关联的TikTok订单
    if (status === 'SHIPPED' && trackingNumber) {
      // TODO: 调用TikTok API回填运单号
      console.log(`Tracking number ${trackingNumber} should be synced to TikTok orders:`, order.orderIds)
    }

    res.json({ success: true, data: order })
  } catch (error: any) {
    console.error('Update purchase order status error:', error)
    res.status(500).json({ error: error.message })
  }
})

// 更新物流信息
router.patch('/:id/logistics', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params
    const { trackingNumber, trackingCarrier, logisticsData } = req.body
    const userId = req.user?.id

    const existing = await prisma.purchaseOrder.findFirst({
      where: { id, shop: { userId } },
    })

    if (!existing) {
      return res.status(404).json({ error: 'Purchase order not found' })
    }

    const order = await prisma.purchaseOrder.update({
      where: { id },
      data: {
        trackingNumber,
        trackingCarrier,
        logisticsData,
        status: trackingNumber ? 'SHIPPED' : existing.status,
      },
    })

    res.json({ success: true, data: order })
  } catch (error: any) {
    console.error('Update logistics error:', error)
    res.status(500).json({ error: error.message })
  }
})

// 删除采购订单
router.delete('/:id', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params
    const userId = req.user?.id

    const existing = await prisma.purchaseOrder.findFirst({
      where: { id, shop: { userId } },
    })

    if (!existing) {
      return res.status(404).json({ error: 'Purchase order not found' })
    }

    await prisma.purchaseOrder.delete({ where: { id } })

    res.json({ success: true, message: 'Purchase order deleted' })
  } catch (error: any) {
    console.error('Delete purchase order error:', error)
    res.status(500).json({ error: error.message })
  }
})

// 智能生成采购单 - 合并同供应商订单
router.post('/smart-generate', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { shopId, orderIds } = req.body
    const userId = req.user?.id

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' })
    }

    // 获取待采购的订单
    const orders = await prisma.order.findMany({
      where: {
        shopId,
        shop: { userId },
        status: 'PENDING',
        id: { in: orderIds },
      },
      include: {
        product: true,
        variant: true,
      },
    })

    // 按供应商分组（这里简化处理，实际应从商品数据中获取供应商信息）
    const supplierGroups: { [key: string]: typeof orders } = {}

    orders.forEach((order) => {
      // 从商品sourceUrl推断供应商
      const supplier = order.product.sourceUrl.includes('1688.com')
        ? '1688'
        : order.product.sourceUrl.includes('taobao.com')
          ? '淘宝'
          : '其他'

      if (!supplierGroups[supplier]) {
        supplierGroups[supplier] = []
      }
      supplierGroups[supplier].push(order)
    })

    // 为每个供应商创建采购单
    const purchaseOrders = []
    for (const [supplierName, supplierOrders] of Object.entries(supplierGroups)) {
      const items = supplierOrders.map((order) => ({
        orderId: order.id,
        productId: order.productId,
        variantId: order.variantId,
        quantity: order.quantity,
        costPrice: order.costPrice,
        title: order.product.title,
        image: order.product.images[0],
      }))

      const totalCost = items.reduce(
        (sum, item) => sum + parseFloat(item.costPrice.toString()) * item.quantity,
        0
      )

      const purchaseOrder = await prisma.purchaseOrder.create({
        data: {
          shopId,
          supplierName,
          status: 'DRAFT',
          items,
          totalCost,
          orderIds: supplierOrders.map((o) => o.id),
        },
      })

      // 更新订单状态为CONFIRMED
      await prisma.order.updateMany({
        where: { id: { in: supplierOrders.map((o) => o.id) } },
        data: { status: 'CONFIRMED' },
      })

      purchaseOrders.push(purchaseOrder)
    }

    res.json({ success: true, data: purchaseOrders })
  } catch (error: any) {
    console.error('Smart generate purchase orders error:', error)
    res.status(500).json({ error: error.message })
  }
})

// 查询物流跟踪
router.get('/:id/tracking', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params
    const userId = req.user?.id

    const order = await prisma.purchaseOrder.findFirst({
      where: { id, shop: { userId } },
    })

    if (!order) {
      return res.status(404).json({ error: 'Purchase order not found' })
    }

    if (!order.trackingNumber) {
      return res.json({ success: true, data: null, message: 'No tracking number' })
    }

    // TODO: 调用17track或其他物流API查询
    // 这里返回模拟数据
    const mockTracking = {
      carrier: order.trackingCarrier || '顺丰',
      trackingNumber: order.trackingNumber,
      status: 'in_transit',
      updates: [
        { time: new Date().toISOString(), status: '运输中', location: '深圳市' },
        { time: new Date(Date.now() - 86400000).toISOString(), status: '已揽收', location: '深圳市' },
      ],
    }

    res.json({ success: true, data: mockTracking })
  } catch (error: any) {
    console.error('Get tracking error:', error)
    res.status(500).json({ error: error.message })
  }
})

export default router
