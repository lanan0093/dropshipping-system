/**
 * TikTok Shop API Service
 *
 * 文档参考: https://partner.tiktokshop.com/docv2/page/6509d3fc3a9b0a02941b0b6e
 *
 * 需要先在 TikTok Shop Partner Center 注册开发者账号
 * 获取 app_key 和 app_secret
 */

import crypto from 'crypto'
import axios from 'axios'

const TIKTOK_API_BASE = 'https://open-api.tiktokglobalshop.com'
const TIKTOK_AUTH_URL = 'https://services.tiktokshop.com/open/authorize'

interface TikTokConfig {
  appKey: string
  appSecret: string
  shopId?: string
  accessToken?: string
}

interface TikTokProduct {
  title: string
  description: string
  categoryId: string
  images: string[]
  price: {
    amount: string
    currency: string
  }
  stock: number
  sku?: string
  weight?: {
    value: number
    unit: string
  }
  packageInfo?: {
    length: number
    width: number
    height: number
    unit: string
  }
}

interface TikTokOrder {
  orderId: string
  status: string
  createTime: string
  updateTime: string
  buyerInfo: {
    buyerId: string
    buyerName: string
    buyerEmail?: string
  }
  recipientInfo: {
    name: string
    phone: string
    address: {
      fullAddress: string
      region: string
      state: string
      city: string
      zipcode: string
    }
  }
  items: Array<{
    productId: string
    productName: string
    skuId: string
    skuName: string
    quantity: number
    price: number
    currency: string
  }>
  paymentInfo: {
    totalAmount: number
    currency: string
    shippingFee: number
  }
}

export class TikTokShopService {
  private config: TikTokConfig

  constructor(config: TikTokConfig) {
    this.config = config
  }

  /**
   * 生成授权链接
   */
  getAuthUrl(redirectUri: string, state?: string): string {
    const params = new URLSearchParams({
      app_key: this.config.appKey,
      redirect_uri: redirectUri,
    })
    if (state) {
      params.append('state', state)
    }
    return `${TIKTOK_AUTH_URL}?${params.toString()}`
  }

  /**
   * 获取访问令牌
   */
  async getAccessToken(authCode: string): Promise<{
    accessToken: string
    refreshToken: string
    expireTime: number
  }> {
    const timestamp = Math.floor(Date.now() / 1000)
    const sign = this.generateSign({
      app_key: this.config.appKey,
      auth_code: authCode,
      timestamp: timestamp.toString(),
    })

    const res = await axios.post(`${TIKTOK_API_BASE}/api/v2/token/get`, {
      app_key: this.config.appKey,
      auth_code: authCode,
      timestamp,
      sign,
    })

    if (res.data.code !== 0) {
      throw new Error(`TikTok API Error: ${res.data.message}`)
    }

    return {
      accessToken: res.data.data.access_token,
      refreshToken: res.data.data.refresh_token,
      expireTime: res.data.data.expire_time,
    }
  }

  /**
   * 刷新访问令牌
   */
  async refreshAccessToken(refreshToken: string): Promise<{
    accessToken: string
    refreshToken: string
    expireTime: number
  }> {
    const timestamp = Math.floor(Date.now() / 1000)
    const sign = this.generateSign({
      app_key: this.config.appKey,
      refresh_token: refreshToken,
      timestamp: timestamp.toString(),
    })

    const res = await axios.post(`${TIKTOK_API_BASE}/api/v2/token/refresh`, {
      app_key: this.config.appKey,
      refresh_token: refreshToken,
      timestamp,
      sign,
    })

    if (res.data.code !== 0) {
      throw new Error(`TikTok API Error: ${res.data.message}`)
    }

    return {
      accessToken: res.data.data.access_token,
      refreshToken: res.data.data.refresh_token,
      expireTime: res.data.data.expire_time,
    }
  }

  /**
   * 发布商品
   */
  async createProduct(product: TikTokProduct): Promise<{
    productId: string
    skuId?: string
  }> {
    this.ensureAuthenticated()

    const timestamp = Math.floor(Date.now() / 1000)
    const payload = {
      product_name: product.title,
      description: product.description,
      category_id: product.categoryId,
      images: product.images,
      price: product.price,
      stock: product.stock,
      ...(product.sku && { sku: product.sku }),
      ...(product.weight && { weight: product.weight }),
      ...(product.packageInfo && { package_info: product.packageInfo }),
    }

    const sign = this.generateSign({
      app_key: this.config.appKey,
      shop_id: this.config.shopId!,
      timestamp: timestamp.toString(),
      ...payload,
    })

    const res = await axios.post(
      `${TIKTOK_API_BASE}/api/v2/product/create`,
      {
        app_key: this.config.appKey,
        shop_id: this.config.shopId,
        timestamp,
        sign,
        ...payload,
      },
      {
        headers: {
          'x-tts-access-token': this.config.accessToken,
        },
      }
    )

    if (res.data.code !== 0) {
      throw new Error(`TikTok API Error: ${res.data.message}`)
    }

    return {
      productId: res.data.data.product_id,
      skuId: res.data.data.sku_id,
    }
  }

  /**
   * 获取订单列表
   */
  async getOrders(params: {
    status?: string
    startTime?: number
    endTime?: number
    pageSize?: number
    pageToken?: string
  }): Promise<{
    orders: TikTokOrder[]
    nextPageToken?: string
  }> {
    this.ensureAuthenticated()

    const timestamp = Math.floor(Date.now() / 1000)
    const queryParams: any = {
      app_key: this.config.appKey,
      shop_id: this.config.shopId,
      timestamp,
      ...(params.status && { status: params.status }),
      ...(params.startTime && { start_time: params.startTime }),
      ...(params.endTime && { end_time: params.endTime }),
      ...(params.pageSize && { page_size: params.pageSize }),
      ...(params.pageToken && { page_token: params.pageToken }),
    }

    const sign = this.generateSign(queryParams)
    queryParams.sign = sign

    const res = await axios.get(`${TIKTOK_API_BASE}/api/v2/order/list`, {
      params: queryParams,
      headers: {
        'x-tts-access-token': this.config.accessToken,
      },
    })

    if (res.data.code !== 0) {
      throw new Error(`TikTok API Error: ${res.data.message}`)
    }

    return {
      orders: res.data.data.orders || [],
      nextPageToken: res.data.data.next_page_token,
    }
  }

  /**
   * 获取订单详情
   */
  async getOrderDetail(orderId: string): Promise<TikTokOrder> {
    this.ensureAuthenticated()

    const timestamp = Math.floor(Date.now() / 1000)
    const queryParams: Record<string, any> = {
      app_key: this.config.appKey,
      shop_id: this.config.shopId,
      timestamp,
      order_id: orderId,
    }

    const sign = this.generateSign(queryParams)
    queryParams.sign = sign

    const res = await axios.get(`${TIKTOK_API_BASE}/api/v2/order/detail`, {
      params: queryParams,
      headers: {
        'x-tts-access-token': this.config.accessToken,
      },
    })

    if (res.data.code !== 0) {
      throw new Error(`TikTok API Error: ${res.data.message}`)
    }

    return res.data.data
  }

  /**
   * 更新订单物流信息
   */
  async updateOrderTracking(
    orderId: string,
    trackingInfo: {
      trackingNumber: string
      trackingCarrier: string
    }
  ): Promise<void> {
    this.ensureAuthenticated()

    const timestamp = Math.floor(Date.now() / 1000)
    const payload = {
      order_id: orderId,
      tracking_number: trackingInfo.trackingNumber,
      tracking_carrier: trackingInfo.trackingCarrier,
    }

    const sign = this.generateSign({
      app_key: this.config.appKey,
      shop_id: this.config.shopId!,
      timestamp: timestamp.toString(),
      ...payload,
    })

    const res = await axios.post(
      `${TIKTOK_API_BASE}/api/v2/order/tracking/update`,
      {
        app_key: this.config.appKey,
        shop_id: this.config.shopId,
        timestamp,
        sign,
        ...payload,
      },
      {
        headers: {
          'x-tts-access-token': this.config.accessToken,
        },
      }
    )

    if (res.data.code !== 0) {
      throw new Error(`TikTok API Error: ${res.data.message}`)
    }
  }

  /**
   * 获取消息列表
   */
  async getMessages(params: {
    conversationId?: string
    pageSize?: number
    pageToken?: string
  }): Promise<{
    messages: Array<{
      messageId: string
      conversationId: string
      senderId: string
      senderName: string
      content: string
      createTime: string
    }>
    nextPageToken?: string
  }> {
    this.ensureAuthenticated()

    const timestamp = Math.floor(Date.now() / 1000)
    const queryParams: any = {
      app_key: this.config.appKey,
      shop_id: this.config.shopId,
      timestamp,
      ...(params.conversationId && { conversation_id: params.conversationId }),
      ...(params.pageSize && { page_size: params.pageSize }),
      ...(params.pageToken && { page_token: params.pageToken }),
    }

    const sign = this.generateSign(queryParams)
    queryParams.sign = sign

    const res = await axios.get(`${TIKTOK_API_BASE}/api/v2/message/list`, {
      params: queryParams,
      headers: {
        'x-tts-access-token': this.config.accessToken,
      },
    })

    if (res.data.code !== 0) {
      throw new Error(`TikTok API Error: ${res.data.message}`)
    }

    return {
      messages: res.data.data.messages || [],
      nextPageToken: res.data.data.next_page_token,
    }
  }

  /**
   * 发送消息
   */
  async sendMessage(
    conversationId: string,
    content: string
  ): Promise<{ messageId: string }> {
    this.ensureAuthenticated()

    const timestamp = Math.floor(Date.now() / 1000)
    const payload = {
      conversation_id: conversationId,
      content,
    }

    const sign = this.generateSign({
      app_key: this.config.appKey,
      shop_id: this.config.shopId!,
      timestamp: timestamp.toString(),
      ...payload,
    })

    const res = await axios.post(
      `${TIKTOK_API_BASE}/api/v2/message/send`,
      {
        app_key: this.config.appKey,
        shop_id: this.config.shopId,
        timestamp,
        sign,
        ...payload,
      },
      {
        headers: {
          'x-tts-access-token': this.config.accessToken,
        },
      }
    )

    if (res.data.code !== 0) {
      throw new Error(`TikTok API Error: ${res.data.message}`)
    }

    return {
      messageId: res.data.data.message_id,
    }
  }

  /**
   * 生成签名
   */
  private generateSign(params: Record<string, any>): string {
    // 1. 按key排序
    const sortedKeys = Object.keys(params).sort()

    // 2. 拼接字符串
    let signString = this.config.appSecret
    for (const key of sortedKeys) {
      const value = params[key]
      if (value !== undefined && value !== null && value !== '') {
        signString += key + value
      }
    }
    signString += this.config.appSecret

    // 3. SHA256加密
    return crypto.createHash('sha256').update(signString).digest('hex')
  }

  /**
   * 确保已认证
   */
  private ensureAuthenticated(): void {
    if (!this.config.accessToken) {
      throw new Error('Access token not set')
    }
    if (!this.config.shopId) {
      throw new Error('Shop ID not set')
    }
  }

  /**
   * 更新配置
   */
  updateConfig(config: Partial<TikTokConfig>): void {
    this.config = { ...this.config, ...config }
  }
}

// 导出单例（用于开发测试的模拟模式）
export const tiktokShopService = new TikTokShopService({
  appKey: process.env.TIKTOK_APP_KEY || '',
  appSecret: process.env.TIKTOK_APP_SECRET || '',
})

export default TikTokShopService
