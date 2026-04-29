import { Router, Response } from 'express'
import { body } from 'express-validator'
import { authenticate, AuthRequest } from '../middleware/auth'
import { asyncHandler } from '../middleware/errorHandler'
import axios from 'axios'

const router = Router()

// LibreTranslate API endpoint (free, self-hostable)
const TRANSLATE_API = process.env.TRANSLATE_API_URL || 'https://libretranslate.de/translate'

interface TranslateRequest {
  text: string
  source?: string
  target?: string
}

interface TranslateResponse {
  translatedText: string
  detectedLanguage?: {
    language: string
    confidence: number
  }
}

// Mock translation dictionary for development
const mockDict: Record<string, string> = {
  '无线蓝牙耳机': 'Wireless Bluetooth Earphones',
  '手机支架': 'Phone Stand',
  'Type-C 数据线': 'Type-C Cable',
  '快充': 'Fast Charging',
  '原装正品': 'Genuine Original',
  '包邮': 'Free Shipping',
  '现货': 'In Stock',
  '新款': 'New Arrival',
  '高清': 'High Definition',
  '便携': 'Portable',
  '智能': 'Smart',
  '防水': 'Waterproof',
  '耐用': 'Durable',
  '多功能': 'Multi-functional',
  '折叠': 'Foldable',
  '调节': 'Adjustable',
  '旋转': 'Rotatable',
  '迷你': 'Mini',
  '大号': 'Large',
  '小号': 'Small',
}

// Simple mock translation for development
function mockTranslate(text: string, target: string = 'en'): string {
  if (target !== 'en') return `[${target.toUpperCase()}] ${text}`

  let translated = text
  Object.entries(mockDict).forEach(([cn, en]) => {
    translated = translated.replace(new RegExp(cn, 'g'), en)
  })

  if (translated === text) {
    translated = `[EN] ${text}`
  }

  return translated
}

// Detect if text is mostly English
function isEnglish(text: string): boolean {
  const englishRatio = text.replace(/[^a-zA-Z]/g, '').length / text.length
  return englishRatio > 0.5
}

// Translate single text
router.post(
  '/translate',
  authenticate,
  [
    body('text').notEmpty().withMessage('Text is required'),
    body('source').optional().isString(),
    body('target').optional().isString(),
  ],
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { text, source = 'zh', target = 'en' } = req.body

    // If already English, return as-is
    if (isEnglish(text) && target === 'en') {
      return res.json({
        success: true,
        data: {
          text,
          translatedText: text,
          detectedLanguage: 'en',
        },
      })
    }

    // Use mock translation in development
    if (process.env.NODE_ENV === 'development' || !process.env.TRANSLATE_API_KEY) {
      const translated = mockTranslate(text, target)
      return res.json({
        success: true,
        data: {
          text,
          translatedText: translated,
          detectedLanguage: source,
        },
      })
    }

    // Call LibreTranslate API
    try {
      const response = await axios.post<TranslateResponse>(TRANSLATE_API, {
        q: text,
        source,
        target,
        format: 'text',
      }, {
        headers: {
          'Content-Type': 'application/json',
        },
        timeout: 10000,
      })

      res.json({
        success: true,
        data: {
          text,
          translatedText: response.data.translatedText,
          detectedLanguage: response.data.detectedLanguage?.language || source,
        },
      })
    } catch (error) {
      // Fallback to mock translation on API failure
      const translated = mockTranslate(text, target)
      res.json({
        success: true,
        data: {
          text,
          translatedText: translated,
          detectedLanguage: source,
          fallback: true,
        },
      })
    }
  })
)

// Batch translate
router.post(
  '/translate/batch',
  authenticate,
  [
    body('texts').isArray({ min: 1 }).withMessage('Texts array is required'),
    body('source').optional().isString(),
    body('target').optional().isString(),
  ],
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { texts, source = 'zh', target = 'en' } = req.body

    // Process translations with delay to avoid rate limiting
    const results = []
    for (const text of texts) {
      // Skip English text
      if (isEnglish(text) && target === 'en') {
        results.push({
          text,
          translatedText: text,
          detectedLanguage: 'en',
        })
        continue
      }

      // Use mock translation
      const translated = mockTranslate(text, target)
      results.push({
        text,
        translatedText: translated,
        detectedLanguage: source,
      })

      // Small delay between translations
      await new Promise((resolve) => setTimeout(resolve, 100))
    }

    res.json({
      success: true,
      data: {
        translations: results,
      },
    })
  })
)

// Translate product (title, description, variants)
router.post(
  '/translate/product',
  authenticate,
  [
    body('title').notEmpty().withMessage('Product title is required'),
    body('description').optional().isString(),
    body('variants').optional().isArray(),
  ],
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { title, description, variants = [], target = 'en' } = req.body

    // Collect all texts to translate
    const textsToTranslate = [title]
    if (description) textsToTranslate.push(description)
    variants.forEach((v: any) => {
      if (v.name) textsToTranslate.push(v.name)
    })

    // Translate all texts
    const translations = textsToTranslate.map((text) => ({
      original: text,
      translated: isEnglish(text) && target === 'en' ? text : mockTranslate(text, target),
    }))

    // Build response
    const result: any = {
      title: translations[0].translated,
    }

    let index = 1
    if (description) {
      result.description = translations[index].translated
      index++
    }

    if (variants.length > 0) {
      result.variants = variants.map((v: any, i: number) => ({
        ...v,
        nameEn: translations[index + i].translated,
      }))
    }

    res.json({
      success: true,
      data: result,
    })
  })
)

// Detect language
router.post(
  '/detect',
  authenticate,
  [body('text').notEmpty().withMessage('Text is required')],
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { text } = req.body

    const chineseRatio = text.replace(/[^一-龥]/g, '').length / text.length
    const englishRatio = text.replace(/[^a-zA-Z]/g, '').length / text.length

    let detected = 'unknown'
    if (chineseRatio > 0.3) detected = 'zh'
    else if (englishRatio > 0.5) detected = 'en'

    res.json({
      success: true,
      data: {
        language: detected,
        confidence: Math.max(chineseRatio, englishRatio),
      },
    })
  })
)

export default router
