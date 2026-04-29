import { Router } from 'express'
import { PrismaClient } from '@prisma/client'
import { authenticateToken, AuthRequest } from '../middleware/auth'

const router = Router()
const prisma = new PrismaClient()

// 获取会话列表
router.get('/conversations', authenticateToken, async (req: AuthRequest, res) => {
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

    const conversations = await prisma.conversation.findMany({
      where,
      orderBy: { lastMessageAt: 'desc' },
      include: {
        shop: {
          select: { name: true, platform: true },
        },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    })

    res.json({ success: true, data: conversations })
  } catch (error: any) {
    console.error('Get conversations error:', error)
    res.status(500).json({ error: error.message })
  }
})

// 获取单个会话详情
router.get('/conversations/:id', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params
    const userId = req.user?.id

    const conversation = await prisma.conversation.findFirst({
      where: {
        id,
        shop: { userId },
      },
      include: {
        shop: {
          select: { name: true, platform: true },
        },
        messages: {
          orderBy: { createdAt: 'asc' },
        },
      },
    })

    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' })
    }

    // 重置未读计数
    await prisma.conversation.update({
      where: { id },
      data: { unreadCount: 0 },
    })

    res.json({ success: true, data: conversation })
  } catch (error: any) {
    console.error('Get conversation error:', error)
    res.status(500).json({ error: error.message })
  }
})

// 发送消息
router.post('/conversations/:id/messages', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params
    const { content, attachments } = req.body
    const userId = req.user?.id

    const conversation = await prisma.conversation.findFirst({
      where: { id, shop: { userId } },
    })

    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' })
    }

    const message = await prisma.message.create({
      data: {
        conversationId: id,
        content,
        senderType: 'SELLER',
        attachments,
      },
    })

    // 更新会话最后消息时间
    await prisma.conversation.update({
      where: { id },
      data: { lastMessageAt: new Date() },
    })

    // TODO: 调用TikTok API发送消息到平台

    res.json({ success: true, data: message })
  } catch (error: any) {
    console.error('Send message error:', error)
    res.status(500).json({ error: error.message })
  }
})

// 关闭会话
router.patch('/conversations/:id/close', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params
    const userId = req.user?.id

    const conversation = await prisma.conversation.findFirst({
      where: { id, shop: { userId } },
    })

    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' })
    }

    await prisma.conversation.update({
      where: { id },
      data: { status: 'CLOSED' },
    })

    res.json({ success: true, message: 'Conversation closed' })
  } catch (error: any) {
    console.error('Close conversation error:', error)
    res.status(500).json({ error: error.message })
  }
})

// 快捷回复模板 - 获取列表
router.get('/quick-replies', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { shopId, category } = req.query
    const userId = req.user?.id

    const where: any = {
      shop: { userId },
    }

    if (shopId) {
      where.shopId = shopId as string
    }

    if (category) {
      where.category = category as string
    }

    const quickReplies = await prisma.quickReply.findMany({
      where,
      orderBy: { usageCount: 'desc' },
    })

    res.json({ success: true, data: quickReplies })
  } catch (error: any) {
    console.error('Get quick replies error:', error)
    res.status(500).json({ error: error.message })
  }
})

// 创建快捷回复
router.post('/quick-replies', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { shopId, title, content, category, shortcut } = req.body
    const userId = req.user?.id

    // 验证店铺归属
    const shop = await prisma.shop.findFirst({
      where: { id: shopId, userId },
    })

    if (!shop) {
      return res.status(403).json({ error: 'Shop not found or access denied' })
    }

    const quickReply = await prisma.quickReply.create({
      data: {
        shopId,
        title,
        content,
        category,
        shortcut,
      },
    })

    res.json({ success: true, data: quickReply })
  } catch (error: any) {
    console.error('Create quick reply error:', error)
    res.status(500).json({ error: error.message })
  }
})

// 更新快捷回复
router.patch('/quick-replies/:id', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params
    const { title, content, category, shortcut } = req.body
    const userId = req.user?.id

    const existing = await prisma.quickReply.findFirst({
      where: { id, shop: { userId } },
    })

    if (!existing) {
      return res.status(404).json({ error: 'Quick reply not found' })
    }

    const quickReply = await prisma.quickReply.update({
      where: { id },
      data: {
        title,
        content,
        category,
        shortcut,
      },
    })

    res.json({ success: true, data: quickReply })
  } catch (error: any) {
    console.error('Update quick reply error:', error)
    res.status(500).json({ error: error.message })
  }
})

// 删除快捷回复
router.delete('/quick-replies/:id', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params
    const userId = req.user?.id

    const existing = await prisma.quickReply.findFirst({
      where: { id, shop: { userId } },
    })

    if (!existing) {
      return res.status(404).json({ error: 'Quick reply not found' })
    }

    await prisma.quickReply.delete({ where: { id } })

    res.json({ success: true, message: 'Quick reply deleted' })
  } catch (error: any) {
    console.error('Delete quick reply error:', error)
    res.status(500).json({ error: error.message })
  }
})

// 使用快捷回复（增加使用计数）
router.post('/quick-replies/:id/use', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params
    const userId = req.user?.id

    const existing = await prisma.quickReply.findFirst({
      where: { id, shop: { userId } },
    })

    if (!existing) {
      return res.status(404).json({ error: 'Quick reply not found' })
    }

    await prisma.quickReply.update({
      where: { id },
      data: { usageCount: { increment: 1 } },
    })

    res.json({ success: true })
  } catch (error: any) {
    console.error('Use quick reply error:', error)
    res.status(500).json({ error: error.message })
  }
})

// 模拟接收消息（用于测试）
router.post('/webhook/simulate', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { shopId, buyerId, buyerName, content, orderId } = req.body
    const userId = req.user?.id

    // 验证店铺
    const shop = await prisma.shop.findFirst({
      where: { id: shopId, userId },
    })

    if (!shop) {
      return res.status(403).json({ error: 'Shop not found or access denied' })
    }

    // 查找或创建会话
    let conversation = await prisma.conversation.findFirst({
      where: {
        shopId,
        buyerId,
      },
    })

    if (!conversation) {
      conversation = await prisma.conversation.create({
        data: {
          shopId,
          platform: 'TIKTOK',
          platformConvId: `conv_${Date.now()}`,
          buyerId,
          buyerName,
          orderId,
          status: 'ACTIVE',
          unreadCount: 1,
          lastMessageAt: new Date(),
        },
      })
    } else {
      // 更新未读计数
      await prisma.conversation.update({
        where: { id: conversation.id },
        data: {
          unreadCount: { increment: 1 },
          lastMessageAt: new Date(),
        },
      })
    }

    // 创建消息
    const message = await prisma.message.create({
      data: {
        conversationId: conversation.id,
        content,
        senderType: 'BUYER',
      },
    })

    res.json({ success: true, data: { conversation, message } })
  } catch (error: any) {
    console.error('Simulate webhook error:', error)
    res.status(500).json({ error: error.message })
  }
})

export default router
