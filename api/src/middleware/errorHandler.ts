import { Request, Response, NextFunction } from 'express'

export interface ApiError extends Error {
  statusCode?: number
  code?: string
  isOperational?: boolean
}

export const errorHandler = (
  err: ApiError,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const statusCode = err.statusCode || 500
  const message = err.message || 'Internal Server Error'

  // Log error for debugging
  console.error(`[ERROR] ${statusCode} - ${message}`)
  console.error(err.stack)

  // Don't leak error details in production
  const isDev = process.env.NODE_ENV === 'development'

  res.status(statusCode).json({
    success: false,
    error: {
      message,
      code: err.code || 'INTERNAL_ERROR',
      ...(isDev && { stack: err.stack }),
    },
  })
}

// Async handler wrapper - simple version for Express
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const asyncHandler = (fn: any) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next)
  }
}

// Custom error class
export class AppError extends Error implements ApiError {
  statusCode: number
  code: string
  isOperational: boolean

  constructor(message: string, statusCode: number = 500, code: string = 'INTERNAL_ERROR') {
    super(message)
    this.statusCode = statusCode
    this.code = code
    this.isOperational = true

    Error.captureStackTrace(this, this.constructor)
  }
}

// Common error types
export const Errors = {
  BadRequest: (message: string) => new AppError(message, 400, 'BAD_REQUEST'),
  Unauthorized: (message: string = 'Unauthorized') => new AppError(message, 401, 'UNAUTHORIZED'),
  Forbidden: (message: string = 'Forbidden') => new AppError(message, 403, 'FORBIDDEN'),
  NotFound: (message: string = 'Resource not found') => new AppError(message, 404, 'NOT_FOUND'),
  Conflict: (message: string) => new AppError(message, 409, 'CONFLICT'),
  ValidationError: (message: string) => new AppError(message, 422, 'VALIDATION_ERROR'),
  TooManyRequests: (message: string = 'Too many requests') => new AppError(message, 429, 'TOO_MANY_REQUESTS'),
}
