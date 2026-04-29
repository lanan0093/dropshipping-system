import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface TikTokShopState {
  isConnected: boolean
  isConnecting: boolean
  error: string | null

  // Actions
  getAuthUrl: (shopId: string) => Promise<string | null>
  handleCallback: (code: string, state: string) => Promise<boolean>
  refreshToken: (shopId: string) => Promise<boolean>
  disconnect: (shopId: string) => Promise<void>
}

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'

export const useTikTokShopStore = create<TikTokShopState>()(
  persist(
    (set, get) => ({
      isConnected: false,
      isConnecting: false,
      error: null,

      getAuthUrl: async (shopId) => {
        try {
          const token = localStorage.getItem('token')
          const res = await fetch(
            `${API_BASE_URL}/api/tiktok-shop/auth/url?shopId=${shopId}`,
            {
              headers: { Authorization: `Bearer ${token}` },
            }
          )
          const data = await res.json()
          if (data.success) {
            return data.data.authUrl
          }
          return null
        } catch (err: any) {
          set({ error: err.message })
          return null
        }
      },

      handleCallback: async (code, state) => {
        set({ isConnecting: true, error: null })
        try {
          const token = localStorage.getItem('token')
          const res = await fetch(`${API_BASE_URL}/api/tiktok-shop/auth/callback`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ code, state }),
          })
          const data = await res.json()
          if (data.success) {
            set({ isConnected: true })
            return true
          }
          set({ error: data.error })
          return false
        } catch (err: any) {
          set({ error: err.message })
          return false
        } finally {
          set({ isConnecting: false })
        }
      },

      refreshToken: async (shopId) => {
        try {
          const token = localStorage.getItem('token')
          const res = await fetch(`${API_BASE_URL}/api/tiktok-shop/auth/refresh`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ shopId }),
          })
          const data = await res.json()
          return data.success
        } catch (err: any) {
          set({ error: err.message })
          return false
        }
      },

      disconnect: async (shopId) => {
        // TODO: 实现断开连接
        set({ isConnected: false })
      },
    }),
    {
      name: 'tiktok-shop-storage',
    }
  )
)

export default useTikTokShopStore
