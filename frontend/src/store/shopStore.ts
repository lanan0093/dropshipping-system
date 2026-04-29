import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface Shop {
  id: string
  name: string
  platform: 'tiktok' | 'shopify' | 'amazon' | 'ebay'
  status: 'active' | 'paused' | 'error'
  apiKey?: string
  accessToken?: string
  settings: {
    autoPublish: boolean
    defaultProfitMargin: number
    currency: string
  }
  stats: {
    totalOrders: number
    totalRevenue: number
    todayOrders: number
  }
  createdAt: string
}

interface ShopState {
  shops: Shop[]
  currentShopId: string | null
  currentShop: Shop | null
  isLoading: boolean
  error: string | null

  // Actions
  setCurrentShop: (shopId: string) => void
  addShop: (shop: Omit<Shop, 'id' | 'createdAt'>) => void
  updateShop: (shopId: string, updates: Partial<Shop>) => void
  removeShop: (shopId: string) => void
  updateShopStats: (shopId: string, stats: Partial<Shop['stats']>) => void
  getCurrentShop: () => Shop | null
  getActiveShops: () => Shop[]
}

const defaultShops: Shop[] = [
  {
    id: 'shop-1',
    name: 'TikTok Shop #1',
    platform: 'tiktok',
    status: 'active',
    settings: {
      autoPublish: false,
      defaultProfitMargin: 30,
      currency: 'USD',
    },
    stats: {
      totalOrders: 156,
      totalRevenue: 12580.50,
      todayOrders: 12,
    },
    createdAt: new Date().toISOString(),
  },
]

export const useShopStore = create<ShopState>()(
  persist(
    (set, get) => ({
      shops: defaultShops,
      currentShopId: 'shop-1',
      currentShop: defaultShops[0],
      isLoading: false,
      error: null,

      setCurrentShop: (shopId) => {
        const shop = get().shops.find((s) => s.id === shopId) || null
        set({ currentShopId: shopId, currentShop: shop })
      },

      addShop: (shop) => {
        const newShop: Shop = {
          ...shop,
          id: `shop-${Date.now()}`,
          createdAt: new Date().toISOString(),
        }
        set((state) => ({
          shops: [...state.shops, newShop],
          currentShopId: newShop.id,
          currentShop: newShop,
        }))
      },

      updateShop: (shopId, updates) => {
        set((state) => {
          const newShops = state.shops.map((shop) =>
            shop.id === shopId ? { ...shop, ...updates } : shop
          )
          return {
            shops: newShops,
            currentShop: state.currentShopId === shopId
              ? newShops.find(s => s.id === shopId) || null
              : state.currentShop,
          }
        })
      },

      removeShop: (shopId) => {
        set((state) => {
          const remaining = state.shops.filter((shop) => shop.id !== shopId)
          const newCurrentId = state.currentShopId === shopId
            ? remaining[0]?.id || null
            : state.currentShopId
          return {
            shops: remaining,
            currentShopId: newCurrentId,
            currentShop: remaining.find((s) => s.id === newCurrentId) || null,
          }
        })
      },

      updateShopStats: (shopId, stats) => {
        set((state) => ({
          shops: state.shops.map((shop) =>
            shop.id === shopId
              ? { ...shop, stats: { ...shop.stats, ...stats } }
              : shop
          ),
        }))
      },

      getCurrentShop: () => {
        const { shops, currentShopId } = get()
        return shops.find((shop) => shop.id === currentShopId) || null
      },

      getActiveShops: () => {
        return get().shops.filter((shop) => shop.status === 'active')
      },
    }),
    {
      name: 'shop-storage',
    }
  )
)
