import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type BusinessType = 'individual' | 'enterprise'
export type BusinessStatus = 'draft' | 'preparing' | 'submitted' | 'approved' | 'rejected' | 'received'

export interface BusinessMaterials {
  items: string[]
  businessScope: string
  generatedAt: string
}

export interface BusinessProgress {
  materials: boolean
  submitted: boolean
  approved: boolean
  received: boolean
}

export interface BusinessApplication {
  id: string
  userId: string
  type: 'INDIVIDUAL' | 'ENTERPRISE'
  region: string
  category: string
  materials: BusinessMaterials | null
  status: BusinessStatus
  progress: BusinessProgress
  notes: string | null
  createdAt: string
  updatedAt: string
}

interface BusinessState {
  applications: BusinessApplication[]
  currentApplication: BusinessApplication | null
  isLoading: boolean
  error: string | null

  // Actions
  fetchApplications: () => Promise<void>
  createApplication: (data: {
    type: BusinessType
    region: string
    category: string
  }) => Promise<BusinessApplication | null>
  updateApplication: (id: string, data: { notes?: string }) => Promise<void>
  updateProgress: (id: string, step: keyof BusinessProgress) => Promise<void>
  deleteApplication: (id: string) => Promise<void>
  setCurrentApplication: (application: BusinessApplication | null) => void
}

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'

export const useBusinessStore = create<BusinessState>()(
  persist(
    (set, get) => ({
      applications: [],
      currentApplication: null,
      isLoading: false,
      error: null,

      fetchApplications: async () => {
        set({ isLoading: true, error: null })
        try {
          const token = localStorage.getItem('token')
          const res = await fetch(`${API_BASE_URL}/api/business`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          })
          const data = await res.json()
          if (data.success) {
            set({ applications: data.data })
          } else {
            set({ error: data.error })
          }
        } catch (err: any) {
          set({ error: err.message })
        } finally {
          set({ isLoading: false })
        }
      },

      createApplication: async (formData) => {
        set({ isLoading: true, error: null })
        try {
          const token = localStorage.getItem('token')
          const res = await fetch(`${API_BASE_URL}/api/business`, {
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
              applications: [data.data, ...state.applications],
              currentApplication: data.data,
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

      updateApplication: async (id, data) => {
        try {
          const token = localStorage.getItem('token')
          const res = await fetch(`${API_BASE_URL}/api/business/${id}`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(data),
          })
          const result = await res.json()
          if (result.success) {
            set((state) => ({
              applications: state.applications.map((app) =>
                app.id === id ? result.data : app
              ),
            }))
          }
        } catch (err: any) {
          set({ error: err.message })
        }
      },

      updateProgress: async (id, step) => {
        try {
          const token = localStorage.getItem('token')
          const res = await fetch(`${API_BASE_URL}/api/business/${id}/progress`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ step, value: true }),
          })
          const result = await res.json()
          if (result.success) {
            set((state) => ({
              applications: state.applications.map((app) =>
                app.id === id ? result.data : app
              ),
              currentApplication:
                state.currentApplication?.id === id
                  ? result.data
                  : state.currentApplication,
            }))
          }
        } catch (err: any) {
          set({ error: err.message })
        }
      },

      deleteApplication: async (id) => {
        try {
          const token = localStorage.getItem('token')
          await fetch(`${API_BASE_URL}/api/business/${id}`, {
            method: 'DELETE',
            headers: {
              Authorization: `Bearer ${token}`,
            },
          })
          set((state) => ({
            applications: state.applications.filter((app) => app.id !== id),
            currentApplication:
              state.currentApplication?.id === id
                ? null
                : state.currentApplication,
          }))
        } catch (err: any) {
          set({ error: err.message })
        }
      },

      setCurrentApplication: (application) => {
        set({ currentApplication: application })
      },
    }),
    {
      name: 'business-storage',
      partialize: (state) => ({
        applications: state.applications,
        currentApplication: state.currentApplication,
      }),
    }
  )
)
