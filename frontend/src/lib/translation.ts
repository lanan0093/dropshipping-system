// 翻译服务
import { API_CONFIG, apiFetch } from '@/config/api'

interface TranslateResponse {
  text: string
  detectedLanguage?: string
  confidence?: number
}

interface TranslateRequest {
  text: string
  targetLanguage: string
  sourceLanguage?: string
}

export class TranslationService {
  // 通过后端 API 代理翻译请求

  /**
   * 翻译文本
   */
  static async translate(request: TranslateRequest): Promise<TranslateResponse> {
    const { text, targetLanguage = 'EN', sourceLanguage = 'ZH' } = request

    if (!text || text.trim().length === 0) {
      return { text: '' }
    }

    try {
      const data = await apiFetch(API_CONFIG.TRANSLATE.TEXT, {
        method: 'POST',
        body: JSON.stringify({
          text,
          source: sourceLanguage.toLowerCase(),
          target: targetLanguage.toLowerCase(),
        }),
      })

      return {
        text: data.data?.translatedText || text,
        detectedLanguage: data.data?.detectedLanguage,
        confidence: data.data?.confidence,
      }
    } catch (error) {
      console.error('Translation failed:', error)
      // 失败时返回原文
      return { text }
    }
  }

  /**
   * 批量翻译
   */
  static async translateBatch(
    texts: string[],
    targetLanguage: string = 'EN',
    sourceLanguage: string = 'ZH'
  ): Promise<TranslateResponse[]> {
    const results = []
    for (const text of texts) {
      const result = await this.translate({ text, targetLanguage, sourceLanguage })
      results.push(result)
      // 添加延迟避免 API 限制
      await new Promise((resolve) => setTimeout(resolve, 100))
    }
    return results
  }

  /**
   * 翻译商品信息
   */
  static async translateProduct(
    product: {
      title: string
      description?: string
      variants?: { name: string }[]
    },
    targetLanguage: string = 'EN'
  ): Promise<{
    title: string
    description: string
    variants: { name: string; nameEn: string }[]
  }> {
    const texts = [product.title]
    if (product.description) {
      texts.push(product.description)
    }
    if (product.variants) {
      texts.push(...product.variants.map((v) => v.name))
    }

    const results = await this.translateBatch(texts, targetLanguage)

    const translatedVariants =
      product.variants?.map((variant, index) => ({
        name: variant.name,
        nameEn: results[texts.indexOf(variant.name)]?.text || variant.name,
      })) || []

    return {
      title: results[0]?.text || product.title,
      description: results[1]?.text || product.description || '',
      variants: translatedVariants,
    }
  }

  /**
   * 模拟翻译（开发环境使用）
   */
  private static mockTranslate(text: string, targetLanguage: string): TranslateResponse {
    // 简单的中文到英文映射（用于演示）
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
    }

    // 简单的替换逻辑
    let translated = text
    Object.entries(mockDict).forEach(([cn, en]) => {
      translated = translated.replace(new RegExp(cn, 'g'), en)
    })

    // 如果没有匹配，添加英文前缀
    if (translated === text) {
      translated = `[EN] ${text}`
    }

    return {
      text: translated,
      detectedLanguage: 'ZH',
      confidence: 0.95,
    }
  }

  /**
   * 检测文本是否为英文
   */
  private static isEnglish(text: string): boolean {
    const englishRatio = text.replace(/[^a-zA-Z]/g, '').length / text.length
    return englishRatio > 0.5
  }

  /**
   * 检测语言
   */
  static detectLanguage(text: string): string {
    const chineseRatio = text.replace(/[^一-龥]/g, '').length / text.length
    if (chineseRatio > 0.3) return 'ZH'

    const englishRatio = text.replace(/[^a-zA-Z]/g, '').length / text.length
    if (englishRatio > 0.5) return 'EN'

    return 'UNKNOWN'
  }
}

// 导出便捷函数
export const translateText = (text: string, targetLanguage: string = 'en') =>
  TranslationService.translate({ text, targetLanguage })

export const translateProduct = (product: any, targetLanguage: string = 'en') =>
  TranslationService.translateProduct(product, targetLanguage)
