// Central API configuration
const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api'
const CRAWLER_URL = import.meta.env.VITE_CRAWLER_URL || 'http://localhost:8000'

export const API_CONFIG = {
  BASE_URL: API_BASE,
  CRAWLER_URL: CRAWLER_URL,

  // Auth
  AUTH: {
    LOGIN: `${API_BASE}/auth/login`,
    REGISTER: `${API_BASE}/auth/register`,
    ME: `${API_BASE}/auth/me`,
  },

  // Shops
  SHOPS: {
    LIST: `${API_BASE}/shops`,
    CREATE: `${API_BASE}/shops`,
    UPDATE: (id: string) => `${API_BASE}/shops/${id}`,
    DELETE: (id: string) => `${API_BASE}/shops/${id}`,
    TIKTOK_AUTH: `${API_BASE}/tiktok/auth-url`,
  },

  // Products
  PRODUCTS: {
    LIST: (shopId: string) => `${API_BASE}/products/shop/${shopId}`,
    CREATE: `${API_BASE}/products`,
    UPDATE: (id: string) => `${API_BASE}/products/${id}`,
    DELETE: (id: string) => `${API_BASE}/products/${id}`,
    PUBLISH: (id: string) => `${API_BASE}/products/${id}/publish`,
  },

  // Orders
  ORDERS: {
    LIST: (shopId: string) => `${API_BASE}/orders/shop/${shopId}`,
    CREATE: `${API_BASE}/orders`,
    UPDATE_STATUS: (id: string) => `${API_BASE}/orders/${id}/status`,
    UPDATE_PURCHASE: (id: string) => `${API_BASE}/orders/${id}/purchase`,
    STATS: (shopId: string) => `${API_BASE}/orders/shop/${shopId}/stats`,
    TOP_PRODUCTS: (shopId: string) => `${API_BASE}/orders/shop/${shopId}/top-products`,
  },

  // Crawler (through API proxy)
  CRAWLER: {
    CRAWL: `${API_BASE}/crawler/crawl`,
    BATCH: `${API_BASE}/crawler/crawl/batch`,
    HEALTH: `${API_BASE}/crawler/health`,
  },

  // Translation
  TRANSLATE: {
    TEXT: `${API_BASE}/translate/translate`,
    BATCH: `${API_BASE}/translate/batch`,
    PRODUCT: `${API_BASE}/translate/product`,
    DETECT: `${API_BASE}/translate/detect`,
  },

  // Images
  IMAGES: {
    PROXY: `${API_BASE}/images/proxy`,
    PROXY_BATCH: `${API_BASE}/images/proxy/batch`,
    UPLOAD: `${API_BASE}/images/upload`,
    UPLOAD_BATCH: `${API_BASE}/images/upload/batch`,
  },

  // Analytics
  ANALYTICS: {
    PROFIT: `${API_BASE}/analytics/profit`,
    DASHBOARD: `${API_BASE}/analytics/dashboard`,
    TOP_PRODUCTS: `${API_BASE}/analytics/top-products`,
    ORDER_STATUS: `${API_BASE}/analytics/order-status`,
  },

  // Sync
  SYNC: {
    ORDERS: (shopId: string) => `${API_BASE}/sync/shop/${shopId}/sync`,
    STATUS: (shopId: string) => `${API_BASE}/sync/shop/${shopId}/sync-status`,
  },
}

// Helper to get auth headers
export const getAuthHeaders = () => {
  const token = localStorage.getItem('token')
  return {
    'Content-Type': 'application/json',
    ...(token && { 'Authorization': `Bearer ${token}` }),
  }
}

// Generic API fetch wrapper
export const apiFetch = async (url: string, options: RequestInit = {}) => {
  const response = await fetch(url, {
    ...options,
    headers: {
      ...getAuthHeaders(),
      ...(options.headers || {}),
    },
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: { message: 'Unknown error' } }))
    throw new Error(error.error?.message || `HTTP ${response.status}`)
  }

  return response.json()
}
