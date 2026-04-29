import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { Order, orderService } from '@/lib/orderService'

interface OrderState {
  orders: Order[]
  isLoading: boolean
  isSyncing: boolean
  error: string | null
  lastSyncAt: string | null
  totalCount: number
  profitStats: {
    totalRevenue: number
    totalProfit: number
    totalOrders: number
    averageProfitMargin: number
  }

  // Actions
  setOrders: (orders: Order[]) => void
  addOrder: (order: Order) => void
  updateOrder: (orderId: string, updates: Partial<Order>) => void
  removeOrder: (orderId: string) => void
  syncOrders: (shopId?: string) => Promise<void>
  syncAll: () => Promise<void>
  startAutoSync: () => void
  stopAutoSync: () => void
  fetchProfitStats: (shopId?: string) => Promise<void>
  getOrdersByStatus: (status: Order['status']) => Order[]
  getOrdersByShop: (shopId: string) => Order[]
  getPendingOrders: () => Order[]
  getTotalProfit: () => number
  getTodayProfit: () => number
}

export const useOrderStore = create<OrderState>()(
  persist(
    (set, get) => ({
      orders: [],
      isLoading: false,
      isSyncing: false,
      error: null,
      lastSyncAt: null,
      totalCount: 0,
      profitStats: {
        totalRevenue: 0,
        totalProfit: 0,
        totalOrders: 0,
        averageProfitMargin: 0,
      },

      setOrders: (orders) => set({ orders }),

      addOrder: (order) =>
        set((state) => ({
          orders: [order, ...state.orders],
          totalCount: state.totalCount + 1,
        })),

      updateOrder: (orderId, updates) =>
        set((state) => ({
          orders: state.orders.map((order) =>
            order.id === orderId ? { ...order, ...updates } : order
          ),
        })),

      removeOrder: (orderId) =>
        set((state) => ({
          orders: state.orders.filter((order) => order.id !== orderId),
          totalCount: state.totalCount - 1,
        })),

      syncOrders: async (shopId) => {
        set({ isSyncing: true, error: null })
        try {
          const result = await orderService.syncOrders(shopId || '')

          if (result.errors.length > 0) {
            set({ error: result.errors[0] })
          }

          set((state) => {
            const newOrders = result.newOrders.filter(
              (newOrder) => !state.orders.find((o) => o.id === newOrder.id)
            )

            const updatedOrders = state.orders.map((order) => {
              const updated = result.updatedOrders.find((u) => u.id === order.id)
              return updated ? { ...order, ...updated } : order
            })

            return {
              orders: [...newOrders, ...updatedOrders],
              lastSyncAt: new Date().toISOString(),
            }
          })
        } catch (error) {
          set({
            error: error instanceof Error ? error.message : 'Sync failed',
          })
        } finally {
          set({ isSyncing: false })
        }
      },

      syncAll: async () => {
        set({ isSyncing: true, error: null })
        try {
          const results = await orderService.syncAllShops()

          const allNewOrders: Order[] = []
          const allUpdatedOrders: Order[] = []
          const errors: string[] = []

          Object.values(results).forEach((result) => {
            allNewOrders.push(...result.newOrders)
            allUpdatedOrders.push(...result.updatedOrders)
            errors.push(...result.errors)
          })

          if (errors.length > 0) {
            set({ error: `${errors.length} shops failed to sync` })
          }

          set((state) => {
            const uniqueNewOrders = allNewOrders.filter(
              (newOrder) => !state.orders.find((o) => o.id === newOrder.id)
            )

            const orderMap = new Map(state.orders.map((o) => [o.id, o]))
            allUpdatedOrders.forEach((updated) => {
              const existing = orderMap.get(updated.id)
              if (existing) {
                orderMap.set(updated.id, { ...existing, ...updated })
              }
            })

            return {
              orders: [...uniqueNewOrders, ...Array.from(orderMap.values())],
              lastSyncAt: new Date().toISOString(),
            }
          })
        } catch (error) {
          set({
            error: error instanceof Error ? error.message : 'Sync failed',
          })
        } finally {
          set({ isSyncing: false })
        }
      },

      startAutoSync: () => {
        orderService.startAutoSync((results) => {
          const allNewOrders: Order[] = []
          const allUpdatedOrders: Order[] = []

          Object.values(results).forEach((result) => {
            allNewOrders.push(...result.newOrders)
            allUpdatedOrders.push(...result.updatedOrders)
          })

          set((state) => {
            const uniqueNewOrders = allNewOrders.filter(
              (newOrder) => !state.orders.find((o) => o.id === newOrder.id)
            )

            const orderMap = new Map(state.orders.map((o) => [o.id, o]))
            allUpdatedOrders.forEach((updated) => {
              const existing = orderMap.get(updated.id)
              if (existing) {
                orderMap.set(updated.id, { ...existing, ...updated })
              }
            })

            return {
              orders: [...uniqueNewOrders, ...Array.from(orderMap.values())],
              lastSyncAt: new Date().toISOString(),
            }
          })
        })
      },

      stopAutoSync: () => {
        orderService.stopAutoSync()
      },

      fetchProfitStats: async (shopId) => {
        try {
          const stats = await orderService.getProfitStats(shopId)
          set({ profitStats: stats })
        } catch (error) {
          console.error('Failed to fetch profit stats:', error)
        }
      },

      getOrdersByStatus: (status) => {
        return get().orders.filter((order) => order.status === status)
      },

      getOrdersByShop: (shopId) => {
        return get().orders.filter((order) => order.shopId === shopId)
      },

      getPendingOrders: () => {
        return get().orders.filter((order) => order.status === 'PENDING')
      },

      getTotalProfit: () => {
        return get().orders.reduce((sum, order) => sum + order.profit, 0)
      },

      getTodayProfit: () => {
        const today = new Date().toDateString()
        return get()
          .orders.filter((order) => new Date(order.createdAt).toDateString() === today)
          .reduce((sum, order) => sum + order.profit, 0)
      },
    }),
    {
      name: 'order-storage',
    }
  )
)
