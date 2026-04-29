import { Router, Response } from 'express'
import { param, query } from 'express-validator'
import { authenticate, AuthRequest } from '../middleware/auth'
import { asyncHandler, Errors } from '../middleware/errorHandler'
import { prisma } from '../config/database'

const router = Router()

// Get profit statistics
router.get(
  '/profit',
  authenticate,
  [
    query('shopId').optional().isUUID(),
    query('period').optional().isIn(['day', 'week', 'month']),
    query('startDate').optional().isISO8601(),
    query('endDate').optional().isISO8601(),
  ],
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { shopId, period = 'day', startDate, endDate } = req.query

    // Build where clause
    const where: any = {}
    if (shopId) {
      // Validate shop access
      const shop = await prisma.shop.findFirst({
        where: { id: shopId as string, userId: req.user!.id },
      })
      if (!shop) {
        throw Errors.Forbidden('You do not have access to this shop')
      }
      where.shopId = shopId
    } else {
      // Get all user's shops
      const shops = await prisma.shop.findMany({
        where: { userId: req.user!.id },
        select: { id: true },
      })
      where.shopId = { in: shops.map((s) => s.id) }
    }

    // Date range
    if (startDate || endDate) {
      where.createdAt = {}
      if (startDate) where.createdAt.gte = new Date(startDate as string)
      if (endDate) where.createdAt.lte = new Date(endDate as string)
    }

    // Get total stats
    const totalStats = await prisma.order.aggregate({
      where,
      _sum: {
        totalAmount: true,
        profit: true,
      },
      _count: {
        id: true,
      },
      _avg: {
        profit: true,
      },
    })

    // Get daily/weekly/monthly breakdown
    const now = new Date()
    const daysBack = period === 'day' ? 7 : period === 'week' ? 28 : 90
    const startOfPeriod = new Date()
    startOfPeriod.setDate(now.getDate() - daysBack)

    const periodWhere = {
      ...where,
      createdAt: {
        gte: startOfPeriod,
        lte: now,
      },
    }

    const orders = await prisma.order.findMany({
      where: periodWhere,
      select: {
        createdAt: true,
        totalAmount: true,
        profit: true,
        status: true,
      },
      orderBy: {
        createdAt: 'asc',
      },
    })

    // Group by period
    const grouped = new Map<string, { date: string; revenue: number; profit: number; orders: number }>()

    orders.forEach((order) => {
      const date = new Date(order.createdAt)
      let key: string

      if (period === 'day') {
        key = date.toISOString().split('T')[0]
      } else if (period === 'week') {
        const weekStart = new Date(date)
        weekStart.setDate(date.getDate() - date.getDay())
        key = weekStart.toISOString().split('T')[0]
      } else {
        key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      }

      if (!grouped.has(key)) {
        grouped.set(key, { date: key, revenue: 0, profit: 0, orders: 0 })
      }

      const group = grouped.get(key)!
      group.revenue += Number(order.totalAmount)
      group.profit += Number(order.profit)
      group.orders += 1
    })

    // Convert to array and sort
    const profitByPeriod = Array.from(grouped.values()).sort((a, b) =>
      a.date.localeCompare(b.date)
    )

    res.json({
      success: true,
      data: {
        totalRevenue: Number(totalStats._sum.totalAmount || 0),
        totalProfit: Number(totalStats._sum.profit || 0),
        totalOrders: totalStats._count.id,
        averageProfit: Number(totalStats._avg.profit || 0),
        profitByPeriod,
      },
    })
  })
)

// Get dashboard summary
router.get(
  '/dashboard',
  authenticate,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    // Get all user's shops
    const shops = await prisma.shop.findMany({
      where: { userId: req.user!.id },
      select: { id: true },
    })
    const shopIds = shops.map((s) => s.id)

    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)

    // Today's stats
    const todayStats = await prisma.order.aggregate({
      where: {
        shopId: { in: shopIds },
        createdAt: { gte: today },
      },
      _sum: {
        totalAmount: true,
        profit: true,
      },
      _count: {
        id: true,
      },
    })

    // Yesterday's stats
    const yesterdayStats = await prisma.order.aggregate({
      where: {
        shopId: { in: shopIds },
        createdAt: {
          gte: yesterday,
          lt: today,
        },
      },
      _sum: {
        totalAmount: true,
        profit: true,
      },
      _count: {
        id: true,
      },
    })

    // Total stats
    const totalStats = await prisma.order.aggregate({
      where: {
        shopId: { in: shopIds },
      },
      _sum: {
        totalAmount: true,
        profit: true,
      },
      _count: {
        id: true,
      },
    })

    // Pending orders count
    const pendingOrders = await prisma.order.count({
      where: {
        shopId: { in: shopIds },
        status: 'PENDING',
      },
    })

    // Product counts
    const totalProducts = await prisma.product.count({
      where: {
        shopId: { in: shopIds },
      },
    })

    const publishedProducts = await prisma.product.count({
      where: {
        shopId: { in: shopIds },
        status: 'PUBLISHED',
      },
    })

    res.json({
      success: true,
      data: {
        today: {
          revenue: Number(todayStats._sum.totalAmount || 0),
          profit: Number(todayStats._sum.profit || 0),
          orders: todayStats._count.id,
        },
        yesterday: {
          revenue: Number(yesterdayStats._sum.totalAmount || 0),
          profit: Number(yesterdayStats._sum.profit || 0),
          orders: yesterdayStats._count.id,
        },
        total: {
          revenue: Number(totalStats._sum.totalAmount || 0),
          profit: Number(totalStats._sum.profit || 0),
          orders: totalStats._count.id,
        },
        pendingOrders,
        products: {
          total: totalProducts,
          published: publishedProducts,
          draft: totalProducts - publishedProducts,
        },
      },
    })
  })
)

// Get top products by profit
router.get(
  '/top-products',
  authenticate,
  [
    query('shopId').optional().isUUID(),
    query('limit').optional().isInt({ min: 1, max: 50 }),
  ],
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { shopId, limit = '5' } = req.query

    const where: any = {}
    if (shopId) {
      const shop = await prisma.shop.findFirst({
        where: { id: shopId as string, userId: req.user!.id },
      })
      if (!shop) {
        throw Errors.Forbidden('You do not have access to this shop')
      }
      where.shopId = shopId
    } else {
      const shops = await prisma.shop.findMany({
        where: { userId: req.user!.id },
        select: { id: true },
      })
      where.shopId = { in: shops.map((s) => s.id) }
    }

    const topProducts = await prisma.order.groupBy({
      by: ['productId'],
      where,
      _sum: {
        quantity: true,
        profit: true,
        totalAmount: true,
      },
      _count: {
        id: true,
      },
      orderBy: {
        _sum: {
          profit: 'desc',
        },
      },
      take: parseInt(limit as string),
    })

    // Get product details
    const productIds = topProducts.map((p) => p.productId)
    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
      select: {
        id: true,
        title: true,
        titleEn: true,
        images: true,
        costPrice: true,
        salePrice: true,
      },
    })

    const result = topProducts.map((stat) => {
      const product = products.find((p) => p.id === stat.productId)
      return {
        productId: stat.productId,
        product: product
          ? {
              title: product.titleEn || product.title,
              image: product.images[0] || null,
              costPrice: product.costPrice,
              salePrice: product.salePrice,
            }
          : null,
        stats: {
          orders: stat._count.id,
          quantity: stat._sum.quantity,
          revenue: Number(stat._sum.totalAmount || 0),
          profit: Number(stat._sum.profit || 0),
        },
      }
    })

    res.json({
      success: true,
      data: { topProducts: result },
    })
  })
)

// Get order status breakdown
router.get(
  '/order-status',
  authenticate,
  [query('shopId').optional().isUUID()],
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { shopId } = req.query

    const where: any = {}
    if (shopId) {
      const shop = await prisma.shop.findFirst({
        where: { id: shopId as string, userId: req.user!.id },
      })
      if (!shop) {
        throw Errors.Forbidden('You do not have access to this shop')
      }
      where.shopId = shopId
    } else {
      const shops = await prisma.shop.findMany({
        where: { userId: req.user!.id },
        select: { id: true },
      })
      where.shopId = { in: shops.map((s) => s.id) }
    }

    const statusBreakdown = await prisma.order.groupBy({
      by: ['status'],
      where,
      _count: {
        status: true,
      },
      _sum: {
        totalAmount: true,
        profit: true,
      },
    })

    res.json({
      success: true,
      data: {
        breakdown: statusBreakdown.map((s) => ({
          status: s.status,
          count: s._count.status,
          revenue: Number(s._sum.totalAmount || 0),
          profit: Number(s._sum.profit || 0),
        })),
      },
    })
  })
)

export default router
