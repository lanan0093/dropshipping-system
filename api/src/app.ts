import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import rateLimit from 'express-rate-limit'

import authRoutes from './routes/auth'
import shopRoutes from './routes/shops'
import productRoutes from './routes/products'
import orderRoutes from './routes/orders'
import tiktokRoutes from './routes/tiktok'
import translateRoutes from './routes/translate'
import imageRoutes from './routes/images'
import analyticsRoutes from './routes/analytics'
import syncRoutes from './routes/sync'
import crawlerRoutes from './routes/crawler'
import businessRoutes from './routes/business'
import purchaseRoutes from './routes/purchase'
import chatRoutes from './routes/chat'
import tiktokApiRoutes from './routes/tiktokApi'
import { errorHandler } from './middleware/errorHandler'

const app = express()

// Security middleware
app.use(helmet())

// CORS
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
}))

// Body parsing
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true }))

// Logging
app.use(morgan('dev'))

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: 'Too many requests, please try again later.',
})
app.use('/api/', limiter)

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
  })
})

// API routes
app.use('/api/auth', authRoutes)
app.use('/api/shops', shopRoutes)
app.use('/api/products', productRoutes)
app.use('/api/orders', orderRoutes)
app.use('/api/tiktok', tiktokRoutes)
app.use('/api/translate', translateRoutes)
app.use('/api/images', imageRoutes)
app.use('/api/analytics', analyticsRoutes)
app.use('/api/sync', syncRoutes)
app.use('/api/crawler', crawlerRoutes)
app.use('/api/business', businessRoutes)
app.use('/api/purchase', purchaseRoutes)
app.use('/api/chat', chatRoutes)
app.use('/api/tiktok-shop', tiktokApiRoutes)

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: {
      message: 'Route not found',
      code: 'NOT_FOUND',
    },
  })
})

// Global error handler
app.use(errorHandler)

export default app
