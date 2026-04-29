import { Router, Request, Response } from 'express'
import { body, query } from 'express-validator'
import { authenticate, AuthRequest } from '../middleware/auth'
import { asyncHandler, Errors } from '../middleware/errorHandler'
import axios from 'axios'

const router = Router()

// Crawler service URL
const CRAWLER_URL = process.env.CRAWLER_URL || 'http://localhost:8000'

// Crawl single product
router.post(
  '/crawl',
  authenticate,
  [
    body('url').isURL().withMessage('Valid URL is required'),
    body('platform').optional().isIn(['1688', 'taobao', 'pinduoduo']),
  ],
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { url, platform = '1688' } = req.body

    try {
      // Call crawler service
      const response = await axios.post(`${CRAWLER_URL}/crawl`, {
        url,
        platform,
      }, {
        timeout: 60000, // 60s timeout for crawling
      })

      if (response.data.success) {
        res.json({
          success: true,
          data: response.data.data,
        })
      } else {
        throw Errors.BadRequest(response.data.error || 'Crawl failed')
      }
    } catch (error: any) {
      console.error('Crawl error:', error.message)

      // Return fallback data if crawler fails
      res.json({
        success: true,
        data: {
          title: '商品标题（采集失败，请手动填写）',
          description: '商品描述（采集失败，请手动填写）',
          price: 0,
          currency: 'CNY',
          images: [],
          variants: [],
          stock: 0,
          sourceUrl: url,
          platform,
          error: error.message,
        },
      })
    }
  })
)

// Batch crawl products
router.post(
  '/crawl/batch',
  authenticate,
  [
    body('urls').isArray({ min: 1, max: 10 }).withMessage('1-10 URLs required'),
    body('platform').optional().isIn(['1688', 'taobao', 'pinduoduo']),
  ],
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { urls, platform = '1688' } = req.body

    const results = []
    const errors = []

    // Process in batches
    for (let i = 0; i < urls.length; i++) {
      try {
        const response = await axios.post(`${CRAWLER_URL}/crawl`, {
          url: urls[i],
          platform,
        }, {
          timeout: 60000,
        })

        if (response.data.success) {
          results.push({
            url: urls[i],
            success: true,
            data: response.data.data,
          })
        } else {
          errors.push({
            url: urls[i],
            error: response.data.error || 'Unknown error',
          })
        }
      } catch (error: any) {
        errors.push({
          url: urls[i],
          error: error.message,
        })
      }

      // Small delay between requests
      if (i < urls.length - 1) {
        await new Promise((resolve) => setTimeout(resolve, 1000))
      }
    }

    res.json({
      success: true,
      data: {
        results,
        errors,
        total: urls.length,
        successCount: results.length,
        errorCount: errors.length,
      },
    })
  })
)

// Check crawler health
router.get(
  '/health',
  asyncHandler(async (req: Request, res: Response) => {
    try {
      const response = await axios.get(`${CRAWLER_URL}/health`, {
        timeout: 5000,
      })

      res.json({
        success: true,
        data: {
          crawler: response.data,
          status: 'connected',
        },
      })
    } catch (error: any) {
      res.json({
        success: true,
        data: {
          crawler: null,
          status: 'disconnected',
          error: error.message,
        },
      })
    }
  })
)

export default router
