import { Router, Response } from 'express'
import { body, param } from 'express-validator'
import { orderService } from '../services/orderService'
import { authenticate, AuthRequest } from '../middleware/auth'
import { Errors, asyncHandler } from '../middleware/errorHandler'

const router = Router()

// Get orders by shop
router.get(
  '/shop/:shopId',
  authenticate,
  [param('shopId').isUUID().withMessage('Invalid shop ID')],
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const orders = await orderService.getShopOrders(req.params.shopId, req.user!.id)
    res.json({
      success: true,
      data: { orders },
    })
  })
)

// Get single order
router.get(
  '/:id',
  authenticate,
  [param('id').isUUID().withMessage('Invalid order ID')],
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const order = await orderService.getOrderById(req.params.id, req.user!.id)
    res.json({
      success: true,
      data: { order },
    })
  })
)

// Create order
router.post(
  '/',
  authenticate,
  [
    body('shopId').isUUID().withMessage('Invalid shop ID'),
    body('platformOrderId').notEmpty().withMessage('Platform order ID is required'),
    body('productId').isUUID().withMessage('Invalid product ID'),
    body('quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
    body('totalAmount').isFloat({ min: 0 }).withMessage('Total amount must be positive'),
    body('currency').notEmpty().withMessage('Currency is required'),
  ],
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const order = await orderService.createOrder(req.body, req.user!.id)
    res.status(201).json({
      success: true,
      data: { order },
    })
  })
)

// Update order status
router.patch(
  '/:id/status',
  authenticate,
  [
    param('id').isUUID().withMessage('Invalid order ID'),
    body('status').isIn(['PENDING', 'CONFIRMED', 'PURCHASED', 'SHIPPED', 'DELIVERED', 'CANCELLED'])
      .withMessage('Invalid status'),
  ],
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const order = await orderService.updateOrderStatus(req.params.id, req.user!.id, req.body.status)
    res.json({
      success: true,
      data: { order },
    })
  })
)

// Update purchase info
router.patch(
  '/:id/purchase',
  authenticate,
  [param('id').isUUID().withMessage('Invalid order ID')],
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const order = await orderService.updatePurchaseInfo(req.params.id, req.user!.id, req.body)
    res.json({
      success: true,
      data: { order },
    })
  })
)

// Get order stats
router.get(
  '/shop/:shopId/stats',
  authenticate,
  [param('shopId').isUUID().withMessage('Invalid shop ID')],
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const stats = await orderService.getOrderStats(req.params.shopId, req.user!.id)
    res.json({
      success: true,
      data: { stats },
    })
  })
)

// Get top products
router.get(
  '/shop/:shopId/top-products',
  authenticate,
  [param('shopId').isUUID().withMessage('Invalid shop ID')],
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const limit = parseInt(req.query.limit as string) || 10
    const topProducts = await orderService.getTopProducts(req.params.shopId, req.user!.id, limit)
    res.json({
      success: true,
      data: { topProducts },
    })
  })
)

export default router
