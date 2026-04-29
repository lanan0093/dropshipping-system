// Simple API client for frontend
const API_BASE_URL = import.meta.env?.VITE_API_URL || 'http://localhost:4000/api'

export async function apiFetch(endpoint: string, options: RequestInit = {}) {
  const url = `${API_BASE_URL}${endpoint}`
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  })

  if (!response.ok) {
    throw new Error(`API error: ${response.status}`)
  }

  return response.json()
}

// Auth API
export const authApi = {
  login: async (data: { email: string; password: string }) => {
    const res = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    })
    return { data: res }
  },
  register: async (data: { email: string; password: string; name: string }) => {
    const res = await apiFetch('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    })
    return { data: res }
  },
}

export const API_CONFIG = {
  BASE_URL: API_BASE_URL,
  CRAWLER: {
    CRAWL: '/crawler/crawl',
    BATCH: '/crawler/crawl/batch',
  },
  PRODUCTS: {
    LIST: '/products',
    CREATE: '/products',
    PUBLISH: (id: string) => `/products/${id}/publish`,
  },
  ORDERS: {
    LIST: (shopId: string) => `/orders/shop/${shopId}`,
    SYNC: (shopId: string) => `/sync/shop/${shopId}/sync`,
  },
  TRANSLATE: {
    TEXT: '/translate/translate',
    PRODUCT: '/translate/product',
  },
  IMAGES: {
    PROXY: '/images/proxy',
    UPLOAD: '/images/upload',
  },
}
