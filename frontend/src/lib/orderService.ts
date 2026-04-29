// 订单服务 - 订单同步、利润计算、状态管理

import { useShopStore } from '@/store/shopStore'
import { API_CONFIG } from '@/config/api'

export interface Order {
  id: string
  shopId: string
  platformOrderId: string
  platform: string
  productId: string
  productName: string
  variantName?: string
  quantity: number
  salePrice: number // 售价（美元）
  costPrice: number // 成本价（人民币）
  shippingCost: number // 运费（美元）
  platformFee: number // 平台费（美元）
  profit: number // 毛利润（美元）
  profitMargin: number // 利润率（%）
  currency: string
  status: 'PENDING' | 'CONFIRMED' | 'PURCHASED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED'
  customerName: string
  customerAddress?: string
  trackingNumber?: string
  sourceUrl?: string // 1688 采购链接
  createdAt: string
  updatedAt: string
}

interface OrderSyncResult {
  newOrders: Order[]
  updatedOrders: Order[]
  errors: string[]
}

export class OrderService {
  // 使用配置中的 API_BASE
  private static readonly API_BASE = API_CONFIG.BASE_URL.replace('/api', '')
  private static readonly SYNC_INTERVAL = 30000 // 30秒同步一次
  private syncTimer: ReturnType<typeof setTimeout> | null = null

  /**
   * 同步店铺订单
   */
  async syncOrders(shopId: string): Promise<OrderSyncResult> {
    try {
      const response = await fetch(`${OrderService.API_BASE}/shops/${shopId}/orders/sync`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
      })

      if (!response.ok) {
        throw new Error(`Sync failed: ${response.status}`)
      }

      const data = await response.json()

      // 处理返回的订单数据，计算利润
      const processedOrders = data.orders.map((order: any) =>
        this.calculateOrderProfit(order)
      )

      return {
        newOrders: processedOrders.filter((o: Order) => o.status === 'PENDING'),
        updatedOrders: processedOrders.filter((o: Order) => o.status !== 'PENDING'),
        errors: data.errors || [],
      }
    } catch (error) {
      console.error('Order sync failed:', error)
      return {
        newOrders: [],
        updatedOrders: [],
        errors: [error instanceof Error ? error.message : 'Unknown error'],
      }
    }
  }

  /**
   * 批量同步所有店铺订单
   */
  async syncAllShops(): Promise<Record<string, OrderSyncResult>> {
    const { shops } = useShopStore.getState()
    const results: Record<string, OrderSyncResult> = {}

    for (const shop of shops.filter((s) => s.status === 'active')) {
      results[shop.id] = await this.syncOrders(shop.id)
      // 添加延迟避免 API 限流
      await new Promise((resolve) => setTimeout(resolve, 1000))
    }

    return results
  }

  /**
   * 计算订单利润
   */
  private calculateOrderProfit(order: Partial<Order>): Order {
    const exchangeRate = 7.2 // 美元兑人民币汇率
    const platformFeeRate = 0.08 // 平台费率 8%

    // 转换成本为美元
    const costUSD = (order.costPrice || 0) / exchangeRate

    // 计算平台费
    const platformFee = (order.salePrice || 0) * platformFeeRate

    // 计算毛利润
    const profit =
      (order.salePrice || 0) -
      costUSD -
      (order.shippingCost || 5) -
      platformFee

    // 计算利润率
    const profitMargin = order.salePrice
      ? (profit / order.salePrice) * 100
      : 0

    return {
      id: order.id || '',
      shopId: order.shopId || '',
      platformOrderId: order.platformOrderId || '',
      platform: order.platform || 'tiktok',
      productId: order.productId || '',
      productName: order.productName || '',
      variantName: order.variantName,
      quantity: order.quantity || 1,
      salePrice: order.salePrice || 0,
      costPrice: order.costPrice || 0,
      shippingCost: order.shippingCost || 5,
      platformFee: Math.round(platformFee * 100) / 100,
      profit: Math.round(profit * 100) / 100,
      profitMargin: Math.round(profitMargin * 100) / 100,
      currency: order.currency || 'USD',
      status: order.status || 'PENDING',
      customerName: order.customerName || '',
      customerAddress: order.customerAddress,
      trackingNumber: order.trackingNumber,
      sourceUrl: order.sourceUrl,
      createdAt: order.createdAt || new Date().toISOString(),
      updatedAt: order.updatedAt || new Date().toISOString(),
    }
  }

  /**
   * 更新订单状态
   */
  async updateOrderStatus(
    orderId: string,
    status: Order['status'],
    trackingNumber?: string
  ): Promise<Order | null> {
    try {
      const response = await fetch(
        `${OrderService.API_BASE}/orders/${orderId}/status`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`,
          },
          body: JSON.stringify({
            status,
            trackingNumber,
            updatedAt: new Date().toISOString(),
          }),
        }
      )

      if (!response.ok) {
        throw new Error(`Update failed: ${response.status}`)
      }

      const data = await response.json()
      return this.calculateOrderProfit(data.order)
    } catch (error) {
      console.error('Order status update failed:', error)
      return null
    }
  }

  /**
   * 获取订单列表
   */
  async getOrders(params: {
    shopId?: string
    status?: Order['status']
    startDate?: string
    endDate?: string
    page?: number
    limit?: number
  }): Promise<{ orders: Order[]; total: number }> {
    const queryParams = new URLSearchParams()

    if (params.shopId) queryParams.set('shopId', params.shopId)
    if (params.status) queryParams.set('status', params.status)
    if (params.startDate) queryParams.set('startDate', params.startDate)
    if (params.endDate) queryParams.set('endDate', params.endDate)
    if (params.page) queryParams.set('page', String(params.page))
    if (params.limit) queryParams.set('limit', String(params.limit))

    try {
      const response = await fetch(
        `${OrderService.API_BASE}/orders?${queryParams.toString()}`,
        {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`,
          },
        }
      )

      if (!response.ok) {
        throw new Error(`Fetch failed: ${response.status}`)
      }

      const data = await response.json()

      return {
        orders: data.orders.map((order: any) => this.calculateOrderProfit(order)),
        total: data.total,
      }
    } catch (error) {
      console.error('Failed to fetch orders:', error)
      return { orders: [], total: 0 }
    }
  }

  /**
   * 获取利润统计
   */
  async getProfitStats(shopId?: string, period: 'day' | 'week' | 'month' = 'day'): Promise<{
    totalRevenue: number
    totalProfit: number
    totalOrders: number
    averageProfitMargin: number
    profitByPeriod: Array<{ date: string; profit: number; orders: number }>
  }> {
    try {
      const params = new URLSearchParams()
      if (shopId) params.set('shopId', shopId)
      params.set('period', period)

      const response = await fetch(
        `${OrderService.API_BASE}/analytics/profit?${params.toString()}`,
        {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`,
          },
        }
      )

      if (!response.ok) {
        throw new Error(`Fetch failed: ${response.status}`)
      }

      return await response.json()
    } catch (error) {
      console.error('Failed to fetch profit stats:', error)
      return {
        totalRevenue: 0,
        totalProfit: 0,
        totalOrders: 0,
        averageProfitMargin: 0,
        profitByPeriod: [],
      }
    }
  }

  /**
   * 启动自动同步
   */
  startAutoSync(callback?: (results: Record<string, OrderSyncResult>) => void): void {
    if (this.syncTimer) {
      clearInterval(this.syncTimer)
    }

    this.syncTimer = setInterval(async () => {
      const results = await this.syncAllShops()
      if (callback) {
        callback(results)
      }
    }, OrderService.SYNC_INTERVAL)
  }

  /**
   * 停止自动同步
   */
  stopAutoSync(): void {
    if (this.syncTimer) {
      clearInterval(this.syncTimer)
      this.syncTimer = null
    }
  }

  /**
   * 导出订单数据
   */
  async exportOrders(params: {
    shopId?: string
    startDate?: string
    endDate?: string
    format?: 'csv' | 'excel'
  }): Promise<Blob | null> {
    try {
      const queryParams = new URLSearchParams()
      if (params.shopId) queryParams.set('shopId', params.shopId)
      if (params.startDate) queryParams.set('startDate', params.startDate)
      if (params.endDate) queryParams.set('endDate', params.endDate)
      if (params.format) queryParams.set('format', params.format)

      const response = await fetch(
        `${OrderService.API_BASE}/orders/export?${queryParams.toString()}`,
        {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`,
          },
        }
      )

      if (!response.ok) {
        throw new Error(`Export failed: ${response.status}`)
      }

      return await response.blob()
    } catch (error) {
      console.error('Failed to export orders:', error)
      return null
    }
  }
}

// 导出单例实例
export const orderService = new OrderService()

// 导出便捷函数
export const syncOrders = (shopId: string) => orderService.syncOrders(shopId)
export const syncAllShops = () => orderService.syncAllShops()
export const getOrders = (params: any) => orderService.getOrders(params)
export const getProfitStats = (shopId?: string, period?: 'day' | 'week' | 'month') =>
  orderService.getProfitStats(shopId, period)
