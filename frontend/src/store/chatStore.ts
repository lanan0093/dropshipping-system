import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type ConvStatus = 'ACTIVE' | 'CLOSED' | 'PENDING' | 'SPAM'
export type SenderType = 'BUYER' | 'SELLER' | 'AI' | 'SYSTEM'

export interface Message {
  id: string
  conversationId: string
  content: string
  senderType: SenderType
  aiGenerated: boolean
  aiConfidence?: number
  attachments?: any[]
  createdAt: string
}

export interface Conversation {
  id: string
  shopId: string
  platform: string
  platformConvId: string
  buyerId: string
  buyerName: string
  buyerAvatar?: string
  orderId?: string
  status: ConvStatus
  unreadCount: number
  lastMessageAt?: string
  createdAt: string
  updatedAt: string
  shop?: {
    name: string
    platform: string
  }
  messages?: Message[]
}

export interface QuickReply {
  id: string
  shopId: string
  title: string
  content: string
  category: string
  shortcut?: string
  usageCount: number
  createdAt: string
  updatedAt: string
}

interface ChatState {
  conversations: Conversation[]
  currentConversation: Conversation | null
  messages: Message[]
  quickReplies: QuickReply[]
  isLoading: boolean
  error: string | null

  // Actions
  fetchConversations: (shopId?: string) => Promise<void>
  fetchMessages: (conversationId: string) => Promise<void>
  sendMessage: (conversationId: string, content: string, attachments?: any[]) => Promise<void>
  sendQuickReply: (conversationId: string, quickReplyId: string) => Promise<void>
  closeConversation: (conversationId: string) => Promise<void>
  markAsRead: (conversationId: string) => void
  setCurrentConversation: (conversation: Conversation | null) => void

  // Quick replies
  fetchQuickReplies: (shopId?: string) => Promise<void>
  createQuickReply: (data: {
    shopId: string
    title: string
    content: string
    category: string
    shortcut?: string
  }) => Promise<QuickReply | null>
  updateQuickReply: (id: string, data: Partial<QuickReply>) => Promise<void>
  deleteQuickReply: (id: string) => Promise<void>

  // Simulate receiving message (for testing)
  simulateReceiveMessage: (shopId: string, data: {
    buyerId: string
    buyerName: string
    content: string
    orderId?: string
  }) => Promise<void>
}

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'

export const useChatStore = create<ChatState>()(
  persist(
    (set, get) => ({
      conversations: [],
      currentConversation: null,
      messages: [],
      quickReplies: [],
      isLoading: false,
      error: null,

      fetchConversations: async (shopId) => {
        set({ isLoading: true, error: null })
        try {
          const token = localStorage.getItem('token')
          const url = new URL(`${API_BASE_URL}/api/chat/conversations`)
          if (shopId) url.searchParams.append('shopId', shopId)

          const res = await fetch(url.toString(), {
            headers: { Authorization: `Bearer ${token}` },
          })
          const data = await res.json()
          if (data.success) {
            set({ conversations: data.data })
          } else {
            set({ error: data.error })
          }
        } catch (err: any) {
          set({ error: err.message })
        } finally {
          set({ isLoading: false })
        }
      },

      fetchMessages: async (conversationId) => {
        set({ isLoading: true, error: null })
        try {
          const token = localStorage.getItem('token')
          const res = await fetch(
            `${API_BASE_URL}/api/chat/conversations/${conversationId}`,
            {
              headers: { Authorization: `Bearer ${token}` },
            }
          )
          const data = await res.json()
          if (data.success) {
            set({
              messages: data.data.messages || [],
              currentConversation: data.data,
            })
            // Update unread count in conversations list
            set((state) => ({
              conversations: state.conversations.map((c) =>
                c.id === conversationId ? { ...c, unreadCount: 0 } : c
              ),
            }))
          } else {
            set({ error: data.error })
          }
        } catch (err: any) {
          set({ error: err.message })
        } finally {
          set({ isLoading: false })
        }
      },

      sendMessage: async (conversationId, content, attachments) => {
        try {
          const token = localStorage.getItem('token')
          const res = await fetch(
            `${API_BASE_URL}/api/chat/conversations/${conversationId}/messages`,
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({ content, attachments }),
            }
          )
          const data = await res.json()
          if (data.success) {
            set((state) => ({
              messages: [...state.messages, data.data],
            }))
            // Update lastMessageAt
            set((state) => ({
              conversations: state.conversations.map((c) =>
                c.id === conversationId
                  ? { ...c, lastMessageAt: new Date().toISOString() }
                  : c
              ),
            }))
          }
        } catch (err: any) {
          set({ error: err.message })
        }
      },

      sendQuickReply: async (conversationId, quickReplyId) => {
        const quickReply = get().quickReplies.find((qr) => qr.id === quickReplyId)
        if (!quickReply) return

        await get().sendMessage(conversationId, quickReply.content)

        // Update usage count
        try {
          const token = localStorage.getItem('token')
          await fetch(`${API_BASE_URL}/api/chat/quick-replies/${quickReplyId}/use`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` },
          })
        } catch {
          // Ignore error
        }
      },

      closeConversation: async (conversationId) => {
        try {
          const token = localStorage.getItem('token')
          await fetch(
            `${API_BASE_URL}/api/chat/conversations/${conversationId}/close`,
            {
              method: 'PATCH',
              headers: { Authorization: `Bearer ${token}` },
            }
          )
          set((state) => ({
            conversations: state.conversations.map((c) =>
              c.id === conversationId ? { ...c, status: 'CLOSED' } : c
            ),
            currentConversation:
              state.currentConversation?.id === conversationId
                ? { ...state.currentConversation, status: 'CLOSED' }
                : state.currentConversation,
          }))
        } catch (err: any) {
          set({ error: err.message })
        }
      },

      markAsRead: (conversationId) => {
        set((state) => ({
          conversations: state.conversations.map((c) =>
            c.id === conversationId ? { ...c, unreadCount: 0 } : c
          ),
        }))
      },

      setCurrentConversation: (conversation) => {
        set({ currentConversation: conversation, messages: [] })
      },

      fetchQuickReplies: async (shopId) => {
        try {
          const token = localStorage.getItem('token')
          const url = new URL(`${API_BASE_URL}/api/chat/quick-replies`)
          if (shopId) url.searchParams.append('shopId', shopId)

          const res = await fetch(url.toString(), {
            headers: { Authorization: `Bearer ${token}` },
          })
          const data = await res.json()
          if (data.success) {
            set({ quickReplies: data.data })
          }
        } catch (err: any) {
          set({ error: err.message })
        }
      },

      createQuickReply: async (formData) => {
        try {
          const token = localStorage.getItem('token')
          const res = await fetch(`${API_BASE_URL}/api/chat/quick-replies`, {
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
              quickReplies: [data.data, ...state.quickReplies],
            }))
            return data.data
          }
          return null
        } catch (err: any) {
          set({ error: err.message })
          return null
        }
      },

      updateQuickReply: async (id, data) => {
        try {
          const token = localStorage.getItem('token')
          const res = await fetch(`${API_BASE_URL}/api/chat/quick-replies/${id}`, {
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
              quickReplies: state.quickReplies.map((qr) =>
                qr.id === id ? result.data : qr
              ),
            }))
          }
        } catch (err: any) {
          set({ error: err.message })
        }
      },

      deleteQuickReply: async (id) => {
        try {
          const token = localStorage.getItem('token')
          await fetch(`${API_BASE_URL}/api/chat/quick-replies/${id}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` },
          })
          set((state) => ({
            quickReplies: state.quickReplies.filter((qr) => qr.id !== id),
          }))
        } catch (err: any) {
          set({ error: err.message })
        }
      },

      simulateReceiveMessage: async (shopId, { buyerId, buyerName, content, orderId }) => {
        try {
          const token = localStorage.getItem('token')
          const res = await fetch(`${API_BASE_URL}/api/chat/webhook/simulate`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              shopId,
              buyerId,
              buyerName,
              content,
              orderId,
            }),
          })
          const data = await res.json()
          if (data.success) {
            // Add to conversations list if new
            const exists = get().conversations.find(
              (c) => c.id === data.data.conversation.id
            )
            if (!exists) {
              set((state) => ({
                conversations: [data.data.conversation, ...state.conversations],
              }))
            } else {
              set((state) => ({
                conversations: state.conversations.map((c) =>
                  c.id === data.data.conversation.id
                    ? {
                        ...c,
                        unreadCount: c.unreadCount + 1,
                        lastMessageAt: new Date().toISOString(),
                      }
                    : c
                ),
              }))
            }
          }
        } catch (err: any) {
          set({ error: err.message })
        }
      },
    }),
    {
      name: 'chat-storage',
      partialize: (state) => ({
        quickReplies: state.quickReplies,
      }),
    }
  )
)
