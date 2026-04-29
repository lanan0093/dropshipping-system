import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type PurchaseStatus = 'DRAFT' | 'PURCHASING' | 'PURCHASED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED'

export interface PurchaseItem {
  orderId: string
  productId: string
  variantId?: string
  quantity: number
  costPrice: number
  title: string
  image?: string
}

export interface LogisticsUpdate {
  time: string
  status: string
  location: string
}

export interface LogisticsData {
  carrier: string
  trackingNumber: string
  status: string
  updates: LogisticsUpdate[]
}

export interface PurchaseOrder {
  id: string
  shopId: string
  orderIds: string[]
  supplierName: string
  supplierUrl?: string
  status: PurchaseStatus
  items: PurchaseItem[]
  totalCost: number
  currency: string
  trackingNumber?: string
  trackingCarrier?: string
  logisticsData?: LogisticsData
  platformOrderId?: string
  platformOrderUrl?: string
  notes?: string
  createdAt: string
  updatedAt: string
  shop?: {
    name: string
    platform: string
  }
}

interface PurchaseState {
  orders: PurchaseOrder[]
  currentOrder: PurchaseOrder | null
  isLoading: boolean
  error: string | null

  // Actions
  fetchOrders: (shopId?: string) => Promise<void>
  createOrder: (data: {
    shopId: string
    supplierName: string
    supplierUrl?: string
    items: PurchaseItem[]
    notes?: string
  }) => Promise<PurchaseOrder | null>
  smartGenerate: (shopId: string, orderIds: string[]) => Promise<PurchaseOrder[]>
  updateOrderStatus: (
    id: string,
    status: PurchaseStatus,
    trackingInfo?: { trackingNumber?: string; trackingCarrier?: string }
  ) => Promise<void>
  updateLogistics: (id: string, logistics: LogisticsData) => Promise<void>
  deleteOrder: (id: string) => Promise<void>
  setCurrentOrder: (order: PurchaseOrder | null) => void
  fetchTracking: (id: string) => Promise<LogisticsData | null>
}

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'

export const usePurchaseStore = create<PurchaseState>()(
  persist(
    (set, get) => ({
      orders: [],
      currentOrder: null,
      isLoading: false,
      error: null,

      fetchOrders: async (shopId) => {
        set({ isLoading: true, error: null })
        try {
          const token = localStorage.getItem('token')
          const url = new URL(`${API_BASE_URL}/api/purchase`)
          if (shopId) url.searchParams.append('shopId', shopId)

          const res = await fetch(url.toString(), {
            headers: { Authorization: `Bearer ${token}` },
          })
          const data = await res.json()
          if (data.success) {
            set({ orders: data.data })
          } else {
            set({ error: data.error })
          }
        } catch (err: any) {
          set({ error: err.message })
        } finally {
          set({ isLoading: false })
        }
      },

      createOrder: async (formData) => {
        set({ isLoading: true, error: null })
        try {
          const token = localStorage.getItem('token')
          const res = await fetch(`${API_BASE_URL}/api/purchase`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(formData),
          })
          const data = await res.json()
          if (data.success) {
            set((state) => ({
              orders: [data.data, ...state.orders],
              currentOrder: data.data,
            }))
            return data.data
          } else {
            set({ error: data.error })
            return null
          }
        } catch (err: any) {
          set({ error: err.message })
          return null
        } finally {
          set({ isLoading: false })
        }
      },

      smartGenerate: async (shopId, orderIds) => {
        set({ isLoading: true, error: null })
        try {
          const token = localStorage.getItem('token')
          const res = await fetch(`${API_BASE_URL}/api/purchase/smart-generate`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ shopId, orderIds }),
          })
          const data = await res.json()
          if (data.success) {
            set((state) => ({
              orders: [...data.data, ...state.orders],
            }))
            return data.data
          } else {
            set({ error: data.error })
            return []
          }
        } catch (err: any) {
          set({ error: err.message })
          return []
        } finally {
          set({ isLoading: false })
        }
      },

      updateOrderStatus: async (id, status, trackingInfo) => {
        try {
          const token = localStorage.getItem('token')
          const body: any = { status }
          if (trackingInfo) {
            Object.assign(body, trackingInfo)
          }

          const res = await fetch(`${API_BASE_URL}/api/purchase/${id}/status`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(body),
          })
          const data = await res.json()
          if (data.success) {
            set((state) => ({
              orders: state.orders.map((o) => (o.id === id ? data.data : o)),
              currentOrder:
                state.currentOrder?.id === id ? data.data : state.currentOrder,
            }))
          }
        } catch (err: any) {
          set({ error: err.message })
        }
      },

      updateLogistics: async (id, logistics) => {
        try {
          const token = localStorage.getItem('token')
          const res = await fetch(`${API_BASE_URL}/api/purchase/${id}/logistics`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              trackingNumber: logistics.trackingNumber,
              trackingCarrier: logistics.carrier,
              logisticsData: logistics,
            }),
          })
          const data = await res.json()
          if (data.success) {
            set((state) => ({
              orders: state.orders.map((o) => (o.id === id ? data.data : o)),
              currentOrder:
                state.currentOrder?.id === id ? data.data : state.currentOrder,
            }))
          }
        } catch (err: any) {
          set({ error: err.message })
        }
      },

      deleteOrder: async (id) => {
        try {
          const token = localStorage.getItem('token')
          await fetch(`${API_BASE_URL}/api/purchase/${id}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` },
          })
          set((state) => ({
            orders: state.orders.filter((o) => o.id !== id),
            currentOrder: state.currentOrder?.id === id ? null : state.currentOrder,
          }))
        } catch (err: any) {
          set({ error: err.message })
        }
      },

      setCurrentOrder: (order) => {
        set({ currentOrder: order })
      },

      fetchTracking: async (id) => {
        try {
          const token = localStorage.getItem('token')
          const res = await fetch(`${API_BASE_URL}/api/purchase/${id}/tracking`, {
            headers: { Authorization: `Bearer ${token}` },
          })
          const data = await res.json()
          if (data.success && data.data) {
            set((state) => ({
              orders: state.orders.map((o) =>
                o.id === id ? { ...o, logisticsData: data.data } : o
              ),
              currentOrder:
                state.currentOrder?.id === id
                  ? { ...state.currentOrder, logisticsData: data.data }
                  : state.currentOrder,
            }))
            return data.data
          }
          return null
        } catch (err: any) {
          set({ error: err.message })
          return null
        }
      },
    }),
    {
      name: 'purchase-storage',
      partialize: (state) => ({
        orders: state.orders,
        currentOrder: state.currentOrder,
      }),
    }
  )
)
