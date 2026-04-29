import { useState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { useToastStore } from '@/store/toastStore'
import { useChatStore, Conversation, Message, QuickReply } from '@/store/chatStore'
import { useShopStore } from '@/store/shopStore'
import {
  MessageCircle,
  Send,
  Search,
  Clock,
  ChevronRight,
  X,
  Smile,
  Paperclip,
  MoreVertical,
  Bot,
  User,
  Plus,
  Trash2,
  Edit2,
  Check,
} from 'lucide-react'

export function CustomerService() {
  const { addToast } = useToastStore()
  const { currentShopId } = useShopStore()
  const {
    conversations,
    currentConversation,
    messages,
    quickReplies,
    isLoading,
    fetchConversations,
    fetchMessages,
    sendMessage,
    sendQuickReply,
    closeConversation,
    setCurrentConversation,
    fetchQuickReplies,
    createQuickReply,
    deleteQuickReply,
    simulateReceiveMessage,
  } = useChatStore()

  const [searchTerm, setSearchTerm] = useState('')
  const [newMessage, setNewMessage] = useState('')
  const [showQuickReplies, setShowQuickReplies] = useState(false)
  const [showNewReplyForm, setShowNewReplyForm] = useState(false)
  const [newReplyForm, setNewReplyForm] = useState({
    title: '',
    content: '',
    category: '通用',
    shortcut: '',
  })
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    fetchConversations(currentShopId || undefined)
    fetchQuickReplies(currentShopId || undefined)
  }, [currentShopId])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const filteredConversations = conversations.filter((conv) => {
    if (!searchTerm) return true
    const term = searchTerm.toLowerCase()
    return (
      conv.buyerName.toLowerCase().includes(term) ||
      conv.messages?.[0]?.content.toLowerCase().includes(term)
    )
  })

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !currentConversation) return

    await sendMessage(currentConversation.id, newMessage)
    setNewMessage('')
  }

  const handleQuickReply = async (reply: QuickReply) => {
    if (!currentConversation) return

    await sendQuickReply(currentConversation.id, reply.id)
    setShowQuickReplies(false)
    addToast({ type: 'success', title: '快捷回复已发送', message: '' })
  }

  const handleCreateQuickReply = async () => {
    if (!newReplyForm.title || !newReplyForm.content) {
      addToast({ type: 'warning', title: '请填写完整信息', message: '' })
      return
    }

    if (!currentShopId) {
      addToast({ type: 'warning', title: '请先选择店铺', message: '' })
      return
    }

    await createQuickReply({
      shopId: currentShopId,
      ...newReplyForm,
    })

    setNewReplyForm({ title: '', content: '', category: '通用', shortcut: '' })
    setShowNewReplyForm(false)
    addToast({ type: 'success', title: '快捷回复已创建', message: '' })
  }

  const handleSelectConversation = async (conv: Conversation) => {
    setCurrentConversation(conv)
    await fetchMessages(conv.id)
  }

  const getMessageIcon = (senderType: string) => {
    switch (senderType) {
      case 'BUYER':
        return <User className="w-4 h-4" />
      case 'AI':
        return <Bot className="w-4 h-4" />
      case 'SYSTEM':
        return <Clock className="w-4 h-4" />
      default:
        return <User className="w-4 h-4" />
    }
  }

  const getMessageStyle = (senderType: string) => {
    switch (senderType) {
      case 'BUYER':
        return 'bg-gray-100 text-gray-800'
      case 'AI':
        return 'bg-purple-100 text-purple-800'
      case 'SYSTEM':
        return 'bg-gray-200 text-gray-600 text-sm'
      default:
        return 'bg-[#FF6B35] text-white'
    }
  }

  return (
    <div className="space-y-6">
      {/* 页面标题 */}
      <div>
        <h2 className="font-['Bebas_Neue'] text-4xl text-[#1C1917] tracking-wide">
          CUSTOMER SERVICE
        </h2>
        <p className="font-mono text-xs uppercase tracking-wider text-[#78716C] mt-1">
          智能客服工作台
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[calc(100vh-200px)]">
        {/* 会话列表 */}
        <Card className="overflow-hidden">
          <CardHeader className="p-4 border-b">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold">会话列表</h3>
              <Badge className="bg-[#FF6B35]/10 text-[#FF6B35]">
                {conversations.filter((c) => c.unreadCount > 0).length} 未读
              </Badge>
            </div>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="搜索买家..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full h-10 pl-9 pr-4 rounded-lg border border-gray-200 focus:border-[#FF6B35] focus:outline-none"
              />
            </div>
          </CardHeader>
          <CardContent className="p-0 overflow-y-auto h-[calc(100%-120px)]">
            {isLoading ? (
              <div className="p-4 text-center text-gray-500">加载中...</div>
            ) : filteredConversations.length === 0 ? (
              <div className="p-8 text-center">
                <MessageCircle className="w-12 h-12 text-gray-200 mx-auto mb-2" />
                <p className="text-gray-500">暂无会话</p>
              </div>
            ) : (
              <div className="divide-y">
                {filteredConversations.map((conv) => (
                  <div
                    key={conv.id}
                    onClick={() => handleSelectConversation(conv)}
                    className={`
                      p-4 cursor-pointer transition-colors
                      ${currentConversation?.id === conv.id ? 'bg-[#FF6B35]/5' : 'hover:bg-gray-50'}
                    `}
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center flex-shrink-0">
                        {conv.buyerAvatar ? (
                          <img
                            src={conv.buyerAvatar}
                            alt={conv.buyerName}
                            className="w-10 h-10 rounded-full"
                          />
                        ) : (
                          <User className="w-5 h-5 text-gray-400" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="font-medium truncate">{conv.buyerName}</span>
                          {conv.unreadCount > 0 && (
                            <Badge className="bg-red-500 text-white">{conv.unreadCount}</Badge>
                          )}
                        </div>
                        <p className="text-sm text-gray-500 truncate mt-1">
                          {conv.messages?.[0]?.content || '暂无消息'}
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                          {conv.lastMessageAt
                            ? new Date(conv.lastMessageAt).toLocaleString('zh-CN')
                            : ''}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* 聊天窗口 */}
        <Card className="lg:col-span-2 overflow-hidden">
          {currentConversation ? (
            <>
              {/* 头部 */}
              <CardHeader className="p-4 border-b flex flex-row items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                    {currentConversation.buyerAvatar ? (
                      <img
                        src={currentConversation.buyerAvatar}
                        alt={currentConversation.buyerName}
                        className="w-10 h-10 rounded-full"
                      />
                    ) : (
                      <User className="w-5 h-5 text-gray-400" />
                    )}
                  </div>
                  <div>
                    <h3 className="font-semibold">{currentConversation.buyerName}</h3>
                    <p className="text-xs text-gray-500">
                      {currentConversation.platform} · {currentConversation.status}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowQuickReplies(true)}
                  >
                    快捷回复
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      if (confirm('确定要关闭此会话吗？')) {
                        closeConversation(currentConversation.id)
                        setCurrentConversation(null)
                      }
                    }}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </CardHeader>

              {/* 消息列表 */}
              <CardContent className="p-4 h-[calc(100%-180px)] overflow-y-auto">
                <div className="space-y-4">
                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex ${
                        msg.senderType === 'BUYER' ? 'justify-start' : 'justify-end'
                      }`}
                    >
                      <div
                        className={`
                          max-w-[70%] rounded-2xl px-4 py-2
                          ${getMessageStyle(msg.senderType)}
                          ${msg.senderType === 'BUYER' ? 'rounded-tl-sm' : 'rounded-tr-sm'}
                        `}
                      >
                        <div className="flex items-center gap-1 mb-1">
                          {getMessageIcon(msg.senderType)}
                          <span className="text-xs opacity-70">
                            {new Date(msg.createdAt).toLocaleTimeString('zh-CN')}
                          </span>
                          {msg.aiGenerated && (
                            <Badge className="text-xs bg-purple-200 text-purple-700">
                              AI
                            </Badge>
                          )}
                        </div>
                        <p>{msg.content}</p>
                      </div>
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
                </div>
              </CardContent>

              {/* 输入区 */}
              <div className="p-4 border-t">
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setShowQuickReplies(true)}
                  >
                    <Smile className="w-5 h-5" />
                  </Button>
                  <Button variant="ghost" size="icon">
                    <Paperclip className="w-5 h-5" />
                  </Button>
                  <input
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                    placeholder="输入消息..."
                    className="flex-1 h-10 px-4 rounded-lg border border-gray-200 focus:border-[#FF6B35] focus:outline-none"
                  />
                  <Button
                    onClick={handleSendMessage}
                    disabled={!newMessage.trim()}
                    className="bg-[#FF6B35] hover:bg-[#FF8C5A] text-white"
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <div className="h-full flex items-center justify-center">
              <div className="text-center">
                <MessageCircle className="w-16 h-16 text-gray-200 mx-auto mb-4" />
                <p className="text-gray-500">选择一个会话开始聊天</p>
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* 快捷回复弹窗 */}
      {showQuickReplies && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <Card className="w-full max-w-2xl mx-4 max-h-[80vh] overflow-hidden">
            <CardHeader className="p-4 border-b flex items-center justify-between">
              <h3 className="font-semibold">快捷回复模板</h3>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  onClick={() => setShowNewReplyForm(true)}
                >
                  <Plus className="w-4 h-4 mr-1" />
                  新建
                </Button>
                <Button variant="ghost" size="icon" onClick={() => setShowQuickReplies(false)}>
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-4 overflow-y-auto max-h-[60vh]">
              {showNewReplyForm ? (
                <div className="space-y-4 mb-6">
                  <div>
                    <label className="block text-sm font-medium mb-1">标题</label>
                    <input
                      type="text"
                      value={newReplyForm.title}
                      onChange={(e) => setNewReplyForm({ ...newReplyForm, title: e.target.value })}
                      className="w-full h-10 px-3 rounded-lg border border-gray-200 focus:border-[#FF6B35] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">内容</label>
                    <textarea
                      value={newReplyForm.content}
                      onChange={(e) => setNewReplyForm({ ...newReplyForm, content: e.target.value })}
                      className="w-full h-24 px-3 py-2 rounded-lg border border-gray-200 focus:border-[#FF6B35] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">分类</label>
                    <select
                      value={newReplyForm.category}
                      onChange={(e) => setNewReplyForm({ ...newReplyForm, category: e.target.value })}
                      className="w-full h-10 px-3 rounded-lg border border-gray-200 focus:border-[#FF6B35] focus:outline-none"
                    >
                      <option value="通用">通用</option>
                      <option value="尺码">尺码</option>
                      <option value="物流">物流</option>
                      <option value="售后">售后</option>
                      <option value="议价">议价</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">快捷指令 (可选)</label>
                    <input
                      type="text"
                      value={newReplyForm.shortcut}
                      onChange={(e) => setNewReplyForm({ ...newReplyForm, shortcut: e.target.value })}
                      placeholder="如: /size"
                      className="w-full h-10 px-3 rounded-lg border border-gray-200 focus:border-[#FF6B35] focus:outline-none"
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setShowNewReplyForm(false)}>
                      取消
                    </Button>
                    <Button
                      onClick={handleCreateQuickReply}
                      className="bg-[#FF6B35] hover:bg-[#FF8C5A] text-white"
                    >
                      保存
                    </Button>
                  </div>
                </div>
              ) : null}

              <div className="grid gap-3">
                {quickReplies.map((reply) => (
                  <div
                    key={reply.id}
                    className="p-4 border rounded-lg hover:border-[#FF6B35] transition-colors cursor-pointer"
                    onClick={() => handleQuickReply(reply)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{reply.title}</span>
                          <Badge className="text-xs">{reply.category}</Badge>
                          {reply.shortcut && (
                            <code className="text-xs bg-gray-100 px-1 rounded">
                              {reply.shortcut}
                            </code>
                          )}
                        </div>
                        <p className="text-sm text-gray-600 mt-1">{reply.content}</p>
                        <p className="text-xs text-gray-400 mt-1">
                          使用 {reply.usageCount} 次
                        </p>
                      </div>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={(e) => {
                            e.stopPropagation()
                            // TODO: 编辑
                          }}
                        >
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-red-500"
                          onClick={(e) => {
                            e.stopPropagation()
                            deleteQuickReply(reply.id)
                          }}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
