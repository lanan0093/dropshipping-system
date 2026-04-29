// 图片处理服务 - 下载、压缩、上传
import { API_CONFIG } from '@/config/api'

interface ImageProcessingOptions {
  maxWidth?: number
  maxHeight?: number
  quality?: number
  format?: 'jpeg' | 'webp' | 'png'
}

interface ProcessedImage {
  originalUrl: string
  processedUrl: string
  blob: Blob
  dimensions: { width: number; height: number }
  size: { original: number; processed: number }
}

export class ImageProcessor {
  private static readonly DEFAULT_OPTIONS: ImageProcessingOptions = {
    maxWidth: 1200,
    maxHeight: 1200,
    quality: 0.85,
    format: 'jpeg',
  }

  /**
   * 下载图片
   */
  static async downloadImage(url: string): Promise<Blob> {
    // 使用 API 代理避免 CORS 问题
    const proxyUrl = `${API_CONFIG.IMAGES.PROXY}?url=${encodeURIComponent(url)}`

    const response = await fetch(proxyUrl)
    if (!response.ok) {
      throw new Error(`Failed to download image: ${response.status}`)
    }

    return response.blob()
  }

  /**
   * 批量下载图片
   */
  static async downloadImages(urls: string[]): Promise<Map<string, Blob>> {
    const results = new Map<string, Blob>()
    const errors: string[] = []

    // 并行下载，但限制并发数
    const batchSize = 3
    for (let i = 0; i < urls.length; i += batchSize) {
      const batch = urls.slice(i, i + batchSize)
      const promises = batch.map(async (url) => {
        try {
          const blob = await this.downloadImage(url)
          results.set(url, blob)
        } catch (error) {
          errors.push(url)
          console.error(`Failed to download ${url}:`, error)
        }
      })

      await Promise.all(promises)

      // 添加延迟避免请求过快
      if (i + batchSize < urls.length) {
        await new Promise((resolve) => setTimeout(resolve, 500))
      }
    }

    if (errors.length > 0) {
      console.warn(`Failed to download ${errors.length} images:`, errors)
    }

    return results
  }

  /**
   * 处理图片（压缩、调整尺寸、格式转换）
   */
  static async processImage(
    blob: Blob,
    options: ImageProcessingOptions = {}
  ): Promise<ProcessedImage> {
    const opts = { ...this.DEFAULT_OPTIONS, ...options }

    return new Promise((resolve, reject) => {
      const img = new Image()
      const url = URL.createObjectURL(blob)

      img.onload = () => {
        try {
          // 计算新尺寸
          let { width, height } = this.calculateDimensions(
            img.width,
            img.height,
            opts.maxWidth!,
            opts.maxHeight!
          )

          // 创建 canvas
          const canvas = document.createElement('canvas')
          canvas.width = width
          canvas.height = height

          const ctx = canvas.getContext('2d')
          if (!ctx) {
            reject(new Error('Failed to get canvas context'))
            return
          }

          // 使用更好的图片质量
          ctx.imageSmoothingEnabled = true
          ctx.imageSmoothingQuality = 'high'

          // 绘制图片
          ctx.drawImage(img, 0, 0, width, height)

          // 转换为 blob
          const mimeType = `image/${opts.format}`
          canvas.toBlob(
            (processedBlob) => {
              if (!processedBlob) {
                reject(new Error('Failed to process image'))
                return
              }

              const processedUrl = URL.createObjectURL(processedBlob)

              resolve({
                originalUrl: url,
                processedUrl,
                blob: processedBlob,
                dimensions: { width, height },
                size: {
                  original: blob.size,
                  processed: processedBlob.size,
                },
              })

              // 清理原始 URL
              URL.revokeObjectURL(url)
            },
            mimeType,
            opts.quality
          )
        } catch (error) {
          reject(error)
        }
      }

      img.onerror = () => {
        URL.revokeObjectURL(url)
        reject(new Error('Failed to load image'))
      }

      img.src = url
    })
  }

  /**
   * 批量处理图片
   */
  static async processImages(
    blobs: Map<string, Blob>,
    options?: ImageProcessingOptions
  ): Promise<Map<string, ProcessedImage>> {
    const results = new Map<string, ProcessedImage>()

    for (const [url, blob] of blobs) {
      try {
        const processed = await this.processImage(blob, options)
        results.set(url, processed)
      } catch (error) {
        console.error(`Failed to process image ${url}:`, error)
      }
    }

    return results
  }

  /**
   * 上传到 API (代替 S3)
   */
  static async uploadToS3(
    blob: Blob,
    key: string,
    config: {
      endpoint: string
      bucket: string
      accessKey: string
      secretKey: string
    }
  ): Promise<string> {
    // Convert blob to base64 for API upload
    const buffer = await blob.arrayBuffer()
    const base64 = btoa(String.fromCharCode(...new Uint8Array(buffer)))

    const response = await fetch(API_CONFIG.IMAGES.UPLOAD, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token') || ''}`,
      },
      body: JSON.stringify({
        image: base64,
        filename: key,
        contentType: blob.type || 'image/jpeg',
      }),
    })

    if (!response.ok) {
      throw new Error(`Upload failed: ${response.status}`)
    }

    const data = await response.json()
    return data.data?.url || data.url
  }

  /**
   * 完整的图片处理流程：下载 -> 处理 -> 上传
   */
  static async processAndUpload(
    imageUrls: string[],
    uploadConfig: {
      endpoint: string
      bucket: string
      accessKey: string
      secretKey: string
    },
    options?: ImageProcessingOptions
  ): Promise<Map<string, string>> {
    const urlMap = new Map<string, string>()

    // 1. 下载所有图片
    console.log(`Downloading ${imageUrls.length} images...`)
    const downloadedBlobs = await this.downloadImages(imageUrls)

    // 2. 处理图片
    console.log(`Processing ${downloadedBlobs.size} images...`)
    const processedImages = await this.processImages(downloadedBlobs, options)

    // 3. 上传到 S3
    console.log(`Uploading ${processedImages.size} images...`)
    let uploadedCount = 0
    for (const [originalUrl, processed] of processedImages) {
      try {
        const key = `products/${Date.now()}-${uploadedCount}.jpg`
        const uploadedUrl = await this.uploadToS3(processed.blob, key, uploadConfig)
        urlMap.set(originalUrl, uploadedUrl)
        uploadedCount++

        // 清理 blob URL
        URL.revokeObjectURL(processed.processedUrl)
      } catch (error) {
        console.error(`Failed to upload image ${originalUrl}:`, error)
      }
    }

    console.log(`Successfully processed and uploaded ${uploadedCount} images`)
    return urlMap
  }

  /**
   * 计算缩放后的尺寸
   */
  private static calculateDimensions(
    origWidth: number,
    origHeight: number,
    maxWidth: number,
    maxHeight: number
  ): { width: number; height: number } {
    let width = origWidth
    let height = origHeight

    // 如果图片大于最大尺寸，等比例缩放
    if (width > maxWidth || height > maxHeight) {
      const ratio = Math.min(maxWidth / width, maxHeight / height)
      width = Math.round(width * ratio)
      height = Math.round(height * ratio)
    }

    return { width, height }
  }

  /**
   * 生成缩略图
   */
  static async generateThumbnail(
    blob: Blob,
    size: number = 200
  ): Promise<Blob> {
    return new Promise((resolve, reject) => {
      const img = new Image()
      const url = URL.createObjectURL(blob)

      img.onload = () => {
        const canvas = document.createElement('canvas')
        canvas.width = size
        canvas.height = size

        const ctx = canvas.getContext('2d')
        if (!ctx) {
          reject(new Error('Failed to get canvas context'))
          return
        }

        // 居中裁剪
        const minDim = Math.min(img.width, img.height)
        const sx = (img.width - minDim) / 2
        const sy = (img.height - minDim) / 2

        ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size)

        canvas.toBlob(
          (thumbnailBlob) => {
            if (thumbnailBlob) {
              resolve(thumbnailBlob)
            } else {
              reject(new Error('Failed to generate thumbnail'))
            }
            URL.revokeObjectURL(url)
          },
          'image/jpeg',
          0.8
        )
      }

      img.onerror = () => {
        URL.revokeObjectURL(url)
        reject(new Error('Failed to load image'))
      }

      img.src = url
    })
  }
}

// 导出便捷函数
export const processProductImages = (
  imageUrls: string[],
  uploadConfig: any,
  options?: ImageProcessingOptions
) => ImageProcessor.processAndUpload(imageUrls, uploadConfig, options)

export const downloadProductImage = (url: string) =>
  ImageProcessor.downloadImage(url)
