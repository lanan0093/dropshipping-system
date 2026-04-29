import { Router } from 'express'
import { PrismaClient, OrderStatus } from '@prisma/client'
import { authenticateToken, AuthRequest } from '../middleware/auth'
import { tiktokShopService } from '../services/tiktokShop'

const router = Router()
const prisma = new PrismaClient()

// 获取授权链接
router.get('/auth/url', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { shopId } = req.query
    const userId = req.user?.id

    if (!shopId) {
      return res.status(400).json({ error: 'Shop ID required' })
    }

    // 验证店铺归属
    const shop = await prisma.shop.findFirst({
      where: { id: shopId as string, userId },
    })

    if (!shop) {
      return res.status(403).json({ error: 'Shop not found or access denied' })
    }

    // 生成授权链接
    const redirectUri = `${process.env.FRONTEND_URL}/tiktok/callback`
    const state = Buffer.from(JSON.stringify({ shopId, userId })).toString('base64')

    const authUrl = tiktokShopService.getAuthUrl(redirectUri, state)

    res.json({ success: true, data: { authUrl } })
  } catch (error: any) {
    console.error('Get TikTok auth URL error:', error)
    res.status(500).json({ error: error.message })
  }
})

// OAuth 回调处理
router.post('/auth/callback', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { code, state } = req.body

    if (!code || !state) {
      return res.status(400).json({ error: 'Code and state required' })
    }

    // 解析state
    const { shopId, userId } = JSON.parse(Buffer.from(state, 'base64').toString())

    // 验证店铺归属
    const shop = await prisma.shop.findFirst({
      where: { id: shopId, userId },
    })

    if (!shop) {
      return res.status(403).json({ error: 'Shop not found or access denied' })
    }

    // 获取访问令牌
    const tokenData = await tiktokShopService.getAccessToken(code)

    // 更新店铺信息
    await prisma.shop.update({
      where: { id: shopId },
      data: {
        accessToken: tokenData.accessToken,
        refreshToken: tokenData.refreshToken,
        tokenExpiresAt: new Date(tokenData.expireTime * 1000),
        status: 'ACTIVE',
      },
    })

    res.json({
      success: true,
      data: {
        shopId,
        expiresAt: tokenData.expireTime,
      },
    })
  } catch (error: any) {
    console.error('TikTok auth callback error:', error)
    res.status(500).json({ error: error.message })
  }
})

// 刷新令牌
router.post('/auth/refresh', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { shopId } = req.body
    const userId = req.user?.id

    const shop = await prisma.shop.findFirst({
      where: { id: shopId, userId },
    })

    if (!shop || !shop.refreshToken) {
      return res.status(403).json({ error: 'Shop not found or no refresh token' })
    }

    const tokenData = await tiktokShopService.refreshAccessToken(shop.refreshToken)

    await prisma.shop.update({
      where: { id: shopId },
      data: {
        accessToken: tokenData.accessToken,
        refreshToken: tokenData.refreshToken,
        tokenExpiresAt: new Date(tokenData.expireTime * 1000),
      },
    })

    res.json({ success: true, data: { expiresAt: tokenData.expireTime } })
  } catch (error: any) {
    console.error('TikTok token refresh error:', error)
    res.status(500).json({ error: error.message })
  }
})

// 发布商品到 TikTok Shop
router.post('/products/publish', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { productId, shopId } = req.body
    const userId = req.user?.id

    // 验证店铺
    const shop = await prisma.shop.findFirst({
      where: { id: shopId, userId },
    })

    if (!shop || !shop.accessToken) {
      return res.status(403).json({ error: 'Shop not connected to TikTok' })
    }

    // 获取商品信息
    const product = await prisma.product.findFirst({
      where: { id: productId, shopId },
    })

    if (!product) {
      return res.status(404).json({ error: 'Product not found' })
    }

    // 更新 TikTok 服务配置
    tiktokShopService.updateConfig({
      appKey: process.env.TIKTOK_APP_KEY!,
      appSecret: process.env.TIKTOK_APP_SECRET!,
      shopId: shop.platformShopId || undefined,
      accessToken: shop.accessToken,
    })

    // 准备商品数据
    // TODO: 根据实际类目映射获取正确的 categoryId
    const tiktokProduct = {
      title: product.titleEn || product.title,
      description: product.descriptionEn || product.description || '',
      categoryId: '600001', // TODO: 映射实际类目
      images: product.images,
      price: {
        amount: product.salePrice.toString(),
        currency: product.currency,
      },
      stock: 100, // TODO: 从库存获取
    }

    // 发布商品
    const result = await tiktokShopService.createProduct(tiktokProduct)

    // 更新商品状态
    await prisma.product.update({
      where: { id: productId },
      data: {
        platformProductId: result.productId,
        status: 'PUBLISHED',
      },
    })

    res.json({
      success: true,
      data: {
        productId: productId,
        tiktokProductId: result.productId,
      },
    })
  } catch (error: any) {
    console.error('Publish to TikTok error:', error)
    res.status(500).json({ error: error.message })
  }
})

// 同步 TikTok 订单
router.post('/orders/sync', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { shopId, startTime, endTime } = req.body
    const userId = req.user?.id

    const shop = await prisma.shop.findFirst({
      where: { id: shopId, userId },
    })

    if (!shop || !shop.accessToken) {
      return res.status(403).json({ error: 'Shop not connected to TikTok' })
    }

    // 更新配置
    tiktokShopService.updateConfig({
      appKey: process.env.TIKTOK_APP_KEY!,
      appSecret: process.env.TIKTOK_APP_SECRET!,
      shopId: shop.platformShopId || undefined,
      accessToken: shop.accessToken,
    })

    // 获取订单列表
    const orders = await tiktokShopService.getOrders({
      status: 'UNSHIP',
      startTime: startTime || Date.now() - 7 * 24 * 60 * 60 * 1000,
      endTime: endTime || Date.now(),
      pageSize: 100,
    })

    // 同步订单到本地
    const syncedOrders = []
    for (const tiktokOrder of orders.orders) {
      // 查找是否已存在
      const existingOrder = await prisma.order.findFirst({
        where: { platformOrderId: tiktokOrder.orderId },
      })

      if (!existingOrder) {
        // 创建新订单
        const orderData = {
          shopId,
          platformOrderId: tiktokOrder.orderId,
          productId: '', // TODO: 关联商品
          variantId: null,
          quantity: tiktokOrder.items.reduce((sum, item) => sum + item.quantity, 0),
          totalAmount: tiktokOrder.paymentInfo.totalAmount,
          currency: tiktokOrder.paymentInfo.currency,
          costPrice: 0, // TODO: 从商品获取成本价
          profit: tiktokOrder.paymentInfo.totalAmount, // TODO: 计算利润
          status: OrderStatus.PENDING,
          customerName: tiktokOrder.recipientInfo.name,
          customerEmail: tiktokOrder.buyerInfo.buyerEmail,
          shippingAddress: tiktokOrder.recipientInfo.address,
        }

        const newOrder = await prisma.order.create({ data: orderData })
        syncedOrders.push(newOrder)
      }
    }

    res.json({
      success: true,
      data: {
        synced: syncedOrders.length,
        orders: syncedOrders,
      },
    })
  } catch (error: any) {
    console.error('Sync TikTok orders error:', error)
    res.status(500).json({ error: error.message })
  }
})

// 更新 TikTok 订单物流
router.post('/orders/:orderId/tracking', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { orderId } = req.params
    const { trackingNumber, trackingCarrier } = req.body
    const userId = req.user?.id

    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        shop: { userId },
      },
      include: { shop: true },
    })

    if (!order) {
      return res.status(404).json({ error: 'Order not found' })
    }

    if (!order.shop.accessToken) {
      return res.status(403).json({ error: 'Shop not connected to TikTok' })
    }

    // 更新配置
    tiktokShopService.updateConfig({
      appKey: process.env.TIKTOK_APP_KEY!,
      appSecret: process.env.TIKTOK_APP_SECRET!,
      shopId: order.shop.platformShopId || undefined,
      accessToken: order.shop.accessToken,
    })

    // 更新 TikTok 订单物流
    await tiktokShopService.updateOrderTracking(order.platformOrderId, {
      trackingNumber,
      trackingCarrier,
    })

    // 更新本地订单
    await prisma.order.update({
      where: { id: orderId },
      data: {
        trackingNumber,
        trackingCarrier,
        status: 'SHIPPED',
      },
    })

    res.json({ success: true })
  } catch (error: any) {
    console.error('Update TikTok tracking error:', error)
    res.status(500).json({ error: error.message })
  }
})

// 获取 TikTok 消息
router.get('/messages', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { shopId, conversationId } = req.query
    const userId = req.user?.id

    const shop = await prisma.shop.findFirst({
      where: { id: shopId as string, userId },
    })

    if (!shop || !shop.accessToken) {
      return res.status(403).json({ error: 'Shop not connected to TikTok' })
    }

    // 更新配置
    tiktokShopService.updateConfig({
      appKey: process.env.TIKTOK_APP_KEY!,
      appSecret: process.env.TIKTOK_APP_SECRET!,
      shopId: shop.platformShopId || undefined,
      accessToken: shop.accessToken,
    })

    // 获取消息
    const messages = await tiktokShopService.getMessages({
      conversationId: conversationId as string | undefined,
      pageSize: 50,
    })

    res.json({ success: true, data: messages })
  } catch (error: any) {
    console.error('Get TikTok messages error:', error)
    res.status(500).json({ error: error.message })
  }
})

// 发送 TikTok 消息
router.post('/messages/send', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { shopId, conversationId, content } = req.body
    const userId = req.user?.id

    const shop = await prisma.shop.findFirst({
      where: { id: shopId, userId },
    })

    if (!shop || !shop.accessToken) {
      return res.status(403).json({ error: 'Shop not connected to TikTok' })
    }

    // 更新配置
    tiktokShopService.updateConfig({
      appKey: process.env.TIKTOK_APP_KEY!,
      appSecret: process.env.TIKTOK_APP_SECRET!,
      shopId: shop.platformShopId || undefined,
      accessToken: shop.accessToken,
    })

    // 发送消息
    const result = await tiktokShopService.sendMessage(conversationId, content)

    res.json({ success: true, data: result })
  } catch (error: any) {
    console.error('Send TikTok message error:', error)
    res.status(500).json({ error: error.message })
  }
})

// 模拟 TikTok 订单推送（用于开发测试）
router.post('/webhook/simulate-order', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { shopId } = req.body
    const userId = req.user?.id

    const shop = await prisma.shop.findFirst({
      where: { id: shopId, userId },
    })

    if (!shop) {
      return res.status(403).json({ error: 'Shop not found' })
    }

    // 生成模拟订单
    const mockOrder = {
      orderId: `TikTok_${Date.now()}`,
      status: 'UNSHIP',
      createTime: new Date().toISOString(),
      updateTime: new Date().toISOString(),
      buyerInfo: {
        buyerId: `buyer_${Math.random().toString(36).substr(2, 9)}`,
        buyerName: '模拟买家',
        buyerEmail: 'buyer@example.com',
      },
      recipientInfo: {
        name: '张三',
        phone: '+86 138****8888',
        address: {
          fullAddress: '广东省深圳市南山区科技园',
          region: 'CN',
          state: '广东省',
          city: '深圳市',
          zipcode: '518000',
        },
      },
      items: [
        {
          productId: `product_${Math.random().toString(36).substr(2, 9)}`,
          productName: '测试商品',
          skuId: `sku_${Math.random().toString(36).substr(2, 9)}`,
          skuName: '默认规格',
          quantity: 1,
          price: 29.99,
          currency: 'USD',
        },
      ],
      paymentInfo: {
        totalAmount: 29.99,
        currency: 'USD',
        shippingFee: 0,
      },
    }

    // 检查订单是否已存在
    const existingOrder = await prisma.order.findFirst({
      where: { platformOrderId: mockOrder.orderId },
    })

    if (!existingOrder) {
      await prisma.order.create({
        data: {
          shopId,
          platformOrderId: mockOrder.orderId,
          productId: '',
          quantity: mockOrder.items[0].quantity,
          totalAmount: mockOrder.paymentInfo.totalAmount,
          currency: mockOrder.paymentInfo.currency,
          costPrice: 15,
          profit: 14.99,
          status: OrderStatus.PENDING,
          customerName: mockOrder.recipientInfo.name,
          customerEmail: mockOrder.buyerInfo.buyerEmail,
          shippingAddress: mockOrder.recipientInfo.address,
        },
      })
    }

    res.json({ success: true, data: mockOrder })
  } catch (error: any) {
    console.error('Simulate TikTok order error:', error)
    res.status(500).json({ error: error.message })
  }
})

export default router
