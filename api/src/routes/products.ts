import { Router, Response } from 'express'
import { body, param } from 'express-validator'
import { productService } from '../services/productService'
import { authenticate, AuthRequest } from '../middleware/auth'
import { Errors, asyncHandler } from '../middleware/errorHandler'

const router = Router()

// Get products by shop
router.get(
  '/shop/:shopId',
  authenticate,
  [param('shopId').isUUID().withMessage('Invalid shop ID')],
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const products = await productService.getShopProducts(req.params.shopId, req.user!.id)
    res.json({
      success: true,
      data: { products },
    })
  })
)

// Get single product
router.get(
  '/:id',
  authenticate,
  [param('id').isUUID().withMessage('Invalid product ID')],
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const product = await productService.getProductById(req.params.id, req.user!.id)
    res.json({
      success: true,
      data: { product },
    })
  })
)

// Create product
router.post(
  '/',
  authenticate,
  [
    body('shopId').isUUID().withMessage('Invalid shop ID'),
    body('title').notEmpty().withMessage('Product title is required'),
    body('sourceUrl').isURL().withMessage('Invalid source URL'),
    body('costPrice').isFloat({ min: 0 }).withMessage('Cost price must be positive'),
    body('salePrice').isFloat({ min: 0 }).withMessage('Sale price must be positive'),
  ],
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const product = await productService.createProduct(req.body, req.user!.id)
    res.status(201).json({
      success: true,
      data: { product },
    })
  })
)

// Update product
router.put(
  '/:id',
  authenticate,
  [param('id').isUUID().withMessage('Invalid product ID')],
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const product = await productService.updateProduct(req.params.id, req.user!.id, req.body)
    res.json({
      success: true,
      data: { product },
    })
  })
)

// Publish product
router.post(
  '/:id/publish',
  authenticate,
  [
    param('id').isUUID().withMessage('Invalid product ID'),
    body('platformProductId').notEmpty().withMessage('Platform product ID is required'),
  ],
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const product = await productService.publishProduct(
      req.params.id,
      req.user!.id,
      req.body.platformProductId
    )
    res.json({
      success: true,
      data: { product },
    })
  })
)

// Delete product
router.delete(
  '/:id',
  authenticate,
  [param('id').isUUID().withMessage('Invalid product ID')],
  asyncHandler(async (req: AuthRequest, res: Response) => {
    await productService.deleteProduct(req.params.id, req.user!.id)
    res.json({
      success: true,
      message: 'Product deleted successfully',
    })
  })
)

export default router
