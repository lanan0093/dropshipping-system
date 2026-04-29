import { Request, Response, NextFunction } from 'express'
import jwt from 'jsonwebtoken'
import { prisma } from '../config/database'
import { Errors } from './errorHandler'

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key'

export interface AuthRequest extends Request {
  user?: {
    id: string
    email: string
  }
  shopId?: string
}

export const authenticate = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const authHeader = req.headers.authorization

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw Errors.Unauthorized('No token provided')
    }

    const token = authHeader.substring(7)

    // Verify token
    let decoded: { userId: string; email: string }
    try {
      decoded = jwt.verify(token, JWT_SECRET) as { userId: string; email: string }
    } catch (err) {
      throw Errors.Unauthorized('Invalid or expired token')
    }

    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
    })

    if (!user || user.status === 'INACTIVE') {
      throw Errors.Unauthorized('User not found or inactive')
    }

    req.user = {
      id: decoded.userId,
      email: decoded.email,
    }

    next()
  } catch (error) {
    next(error)
  }
}

// Optional auth - doesn't throw if no token
export const optionalAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const authHeader = req.headers.authorization

    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7)
      const decoded = jwt.verify(token, JWT_SECRET) as { userId: string; email: string }

      const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
      })

      if (user && user.status === 'ACTIVE') {
        req.user = {
          id: decoded.userId,
          email: decoded.email,
        }
      }
    }

    next()
  } catch (error) {
    // Silently continue without auth
    next()
  }
}

// 别名导出，用于兼容现有代码
export { authenticate as authenticateToken }
