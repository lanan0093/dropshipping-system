import { Router, Response } from 'express'
import { body, param } from 'express-validator'
import { shopService } from '../services/shopService'
import { authenticate, AuthRequest } from '../middleware/auth'
import { Errors, asyncHandler } from '../middleware/errorHandler'

const router = Router()

// Get all shops for user
router.get(
  '/',
  authenticate,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const shops = await shopService.getUserShops(req.user!.id)
    res.json({
      success: true,
      data: { shops },
    })
  })
)

// Get single shop
router.get(
  '/:id',
  authenticate,
  [param('id').isUUID().withMessage('Invalid shop ID')],
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const shop = await shopService.getShopById(req.params.id, req.user!.id)
    res.json({
      success: true,
      data: { shop },
    })
  })
)

// Create shop
router.post(
  '/',
  authenticate,
  [
    body('name').notEmpty().withMessage('Shop name is required'),
    body('platform').isIn(['TIKTOK', 'SHOPEE', 'LAZADA']).withMessage('Invalid platform'),
  ],
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const shop = await shopService.createShop({
      ...req.body,
      userId: req.user!.id,
    })
    res.status(201).json({
      success: true,
      data: { shop },
    })
  })
)

// Update shop
router.put(
  '/:id',
  authenticate,
  [param('id').isUUID().withMessage('Invalid shop ID')],
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const shop = await shopService.updateShop(req.params.id, req.user!.id, req.body)
    res.json({
      success: true,
      data: { shop },
    })
  })
)

// Delete shop
router.delete(
  '/:id',
  authenticate,
  [param('id').isUUID().withMessage('Invalid shop ID')],
  asyncHandler(async (req: AuthRequest, res: Response) => {
    await shopService.deleteShop(req.params.id, req.user!.id)
    res.json({
      success: true,
      message: 'Shop deleted successfully',
    })
  })
)

export default router
