import { Router, Response } from 'express'
import { body, validationResult } from 'express-validator'
import { authService } from '../services/authService'
import { authenticate, AuthRequest } from '../middleware/auth'
import { Errors, asyncHandler } from '../middleware/errorHandler'

const router = Router()

// Register
router.post(
  '/register',
  [
    body('email').isEmail().normalizeEmail().withMessage('Invalid email'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('name').optional().trim(),
  ],
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      throw Errors.ValidationError(errors.array()[0].msg)
    }

    const result = await authService.register(req.body)
    res.status(201).json({
      success: true,
      data: result,
    })
  })
)

// Login
router.post(
  '/login',
  [
    body('email').isEmail().normalizeEmail().withMessage('Invalid email'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      throw Errors.ValidationError(errors.array()[0].msg)
    }

    const result = await authService.login(req.body)
    res.json({
      success: true,
      data: result,
    })
  })
)

// Get current user
router.get(
  '/me',
  authenticate,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const user = await authService.getUserById(req.user!.id)
    res.json({
      success: true,
      data: { user },
    })
  })
)

export default router
