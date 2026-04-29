import { Router, Request, Response } from 'express'
import { authenticate, AuthRequest } from '../middleware/auth'
import { asyncHandler, Errors } from '../middleware/errorHandler'
import axios from 'axios'
import { v4 as uuidv4 } from 'uuid'
import path from 'path'
import fs from 'fs/promises'
import { existsSync, mkdirSync } from 'fs'

const router = Router()

// Image storage directory (in production, use S3)
const UPLOAD_DIR = process.env.UPLOAD_DIR || './uploads'

// Ensure upload directory exists
if (!existsSync(UPLOAD_DIR)) {
  mkdirSync(UPLOAD_DIR, { recursive: true })
}

// In-memory storage for development (replace with S3 in production)
const imageStorage = new Map<string, { buffer: Buffer; contentType: string; filename: string }>()

// Proxy image from external URL (solves CORS issues)
router.get(
  '/proxy',
  asyncHandler(async (req: Request, res: Response) => {
    const { url } = req.query

    if (!url || typeof url !== 'string') {
      throw Errors.ValidationError('Image URL is required')
    }

    try {
      // Decode URL if it's encoded
      const decodedUrl = decodeURIComponent(url)

      // Fetch image with browser-like headers
      const response = await axios.get(decodedUrl, {
        responseType: 'arraybuffer',
        timeout: 30000,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'image/webp,image/apng,image/*,*/*;q=0.8',
          'Referer': 'https://www.1688.com/',
        },
        maxRedirects: 5,
      })

      const contentType = response.headers['content-type'] || 'image/jpeg'

      // Set CORS headers
      res.set({
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=86400',
        'Access-Control-Allow-Origin': '*',
      })

      res.send(response.data)
    } catch (error) {
      console.error('Image proxy error:', error)
      throw Errors.BadRequest('Failed to fetch image')
    }
  })
)

// Proxy multiple images
router.post(
  '/proxy/batch',
  authenticate,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { urls } = req.body

    if (!Array.isArray(urls) || urls.length === 0) {
      throw Errors.ValidationError('URLs array is required')
    }

    const results: any[] = []
    const errors: any[] = []

    // Process in batches of 3
    for (let i = 0; i < urls.length; i += 3) {
      const batch = urls.slice(i, i + 3)

      await Promise.all(
        batch.map(async (url: string) => {
          try {
            const decodedUrl = decodeURIComponent(url)
            const response = await axios.get(decodedUrl, {
              responseType: 'arraybuffer',
              timeout: 30000,
              headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Accept': 'image/webp,image/apng,image/*,*/*;q=0.8',
                'Referer': 'https://www.1688.com/',
              },
            })

            results.push({
              url,
              success: true,
              contentType: response.headers['content-type'] || 'image/jpeg',
              size: response.data.length,
            })
          } catch (error) {
            errors.push({ url, error: 'Failed to fetch' })
          }
        })
      )

      // Delay between batches
      if (i + 3 < urls.length) {
        await new Promise((resolve) => setTimeout(resolve, 500))
      }
    }

    res.json({
      success: true,
      data: {
        results,
        errors,
        total: urls.length,
        successCount: results.length,
      },
    })
  })
)

// Upload image (base64)
router.post(
  '/upload',
  authenticate,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { image, filename, contentType = 'image/jpeg' } = req.body

    if (!image) {
      throw Errors.ValidationError('Image data is required')
    }

    // Generate unique key
    const key = `products/${Date.now()}-${uuidv4()}${path.extname(filename || '.jpg')}`

    // Decode base64
    const buffer = Buffer.from(image, 'base64')

    // Store in memory (replace with S3 upload in production)
    imageStorage.set(key, {
      buffer,
      contentType,
      filename: filename || 'image.jpg',
    })

    // Also save to disk for persistence
    const filePath = path.join(UPLOAD_DIR, key)
    await fs.mkdir(path.dirname(filePath), { recursive: true })
    await fs.writeFile(filePath, buffer)

    res.json({
      success: true,
      data: {
        key,
        url: `/api/images/${key}`,
        size: buffer.length,
        contentType,
      },
    })
  })
)

// Upload multiple images
router.post(
  '/upload/batch',
  authenticate,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { images } = req.body

    if (!Array.isArray(images) || images.length === 0) {
      throw Errors.ValidationError('Images array is required')
    }

    const results: any[] = []
    const errors: any[] = []

    for (let i = 0; i < images.length; i++) {
      const { image, filename, contentType = 'image/jpeg' } = images[i]

      try {
        const key = `products/${Date.now()}-${uuidv4()}${path.extname(filename || '.jpg')}`
        const buffer = Buffer.from(image, 'base64')

        // Store in memory
        imageStorage.set(key, {
          buffer,
          contentType,
          filename: filename || 'image.jpg',
        })

        // Save to disk
        const filePath = path.join(UPLOAD_DIR, key)
        await fs.mkdir(path.dirname(filePath), { recursive: true })
        await fs.writeFile(filePath, buffer)

        results.push({
          key,
          url: `/api/images/${key}`,
          size: buffer.length,
          contentType,
          originalName: filename,
        })
      } catch (error) {
        errors.push({ index: i, error: 'Upload failed' })
      }
    }

    res.json({
      success: true,
      data: {
        results,
        errors,
        total: images.length,
        successCount: results.length,
      },
    })
  })
)

// Get uploaded image
router.get(
  '/:key(*)',
  asyncHandler(async (req: Request, res: Response) => {
    const { key } = req.params

    // Try memory first
    const stored = imageStorage.get(key)
    if (stored) {
      res.set({
        'Content-Type': stored.contentType,
        'Cache-Control': 'public, max-age=31536000',
      })
      return res.send(stored.buffer)
    }

    // Try disk
    try {
      const filePath = path.join(UPLOAD_DIR, key)
      const buffer = await fs.readFile(filePath)

      // Detect content type from extension
      const ext = path.extname(key).toLowerCase()
      const contentTypeMap: Record<string, string> = {
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.png': 'image/png',
        '.gif': 'image/gif',
        '.webp': 'image/webp',
      }

      res.set({
        'Content-Type': contentTypeMap[ext] || 'image/jpeg',
        'Cache-Control': 'public, max-age=31536000',
      })
      return res.send(buffer)
    } catch (error) {
      throw Errors.NotFound('Image not found')
    }
  })
)

// Delete image
router.delete(
  '/:key(*)',
  authenticate,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { key } = req.params

    // Remove from memory
    imageStorage.delete(key)

    // Remove from disk
    try {
      const filePath = path.join(UPLOAD_DIR, key)
      await fs.unlink(filePath)
    } catch (error) {
      // Ignore if file doesn't exist
    }

    res.json({
      success: true,
      message: 'Image deleted',
    })
  })
)

export default router
