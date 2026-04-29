import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { useToastStore } from '@/store/toastStore'
import { usePurchaseStore, PurchaseOrder, PurchaseStatus } from '@/store/purchaseStore'
import { useShopStore } from '@/store/shopStore'
import {
  Truck,
  Package,
  CheckCircle,
  Clock,
  AlertCircle,
  ChevronRight,
  Plus,
  Search,
  ExternalLink,
  Trash2,
  RefreshCw,
} from 'lucide-react'

const statusConfig: Record<PurchaseStatus, { label: string; color: string; icon: any }> = {
  DRAFT: { label: '待采购', color: 'bg-gray-100 text-gray-600', icon: Clock },
  PURCHASING: { label: '采购中', color: 'bg-yellow-100 text-yellow-600', icon: Package },
  PURCHASED: { label: '已采购', color: 'bg-blue-100 text-blue-600', icon: CheckCircle },
  SHIPPED: { label: '已发货', color: 'bg-purple-100 text-purple-600', icon: Truck },
  DELIVERED: { label: '已送达', color: 'bg-green-100 text-green-600', icon: CheckCircle },
  CANCELLED: { label: '已取消', color: 'bg-red-100 text-red-600', icon: AlertCircle },
}

export function PurchaseOrders() {
  const { addToast } = useToastStore()
  const { currentShopId } = useShopStore()
  const {
    orders,
    currentOrder,
    isLoading,
    fetchOrders,
    smartGenerate,
    updateOrderStatus,
    deleteOrder,
    fetchTracking,
    setCurrentOrder,
  } = usePurchaseStore()

  const [filter, setFilter] = useState<PurchaseStatus | 'all'>('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [showTrackingModal, setShowTrackingModal] = useState(false)
  const [trackingForm, setTrackingForm] = useState({
    trackingNumber: '',
    trackingCarrier: '',
  })

  useEffect(() => {
    fetchOrders(currentShopId || undefined)
  }, [currentShopId])

  const filteredOrders = orders.filter((order) => {
    if (filter !== 'all' && order.status !== filter) return false
    if (searchTerm) {
      const term = searchTerm.toLowerCase()
      return (
        order.supplierName.toLowerCase().includes(term) ||
        order.items.some((item) => item.title.toLowerCase().includes(term))
      )
    }
    return true
  })

  const handleSmartGenerate = async () => {
    if (!currentShopId) {
      addToast({ type: 'warning', title: '请先选择店铺', message: '' })
      return
    }

    // 这里应该获取待采购的订单ID列表
    // 简化处理：模拟生成
    addToast({ type: 'info', title: '智能生成中...', message: '正在合并同供应商订单' })

    // 实际应该调用API获取待采购订单
    // await smartGenerate(currentShopId, pendingOrderIds)
  }

  const handleUpdateTracking = async (orderId: string) => {
    if (!trackingForm.trackingNumber) {
      addToast({ type: 'warning', title: '请输入运单号', message: '' })
      return
    }

    await updateOrderStatus(orderId, 'SHIPPED', {
      trackingNumber: trackingForm.trackingNumber,
      trackingCarrier: trackingForm.trackingCarrier,
    })

    setShowTrackingModal(false)
    setTrackingForm({ trackingNumber: '', trackingCarrier: '' })
    addToast({ type: 'success', title: '物流信息已更新', message: '' })
  }

  const handleFetchTracking = async (order: PurchaseOrder) => {
    if (!order.trackingNumber) {
      addToast({ type: 'warning', title: '暂无运单号', message: '' })
      return
    }

    addToast({ type: 'info', title: '查询中...', message: '' })
    await fetchTracking(order.id)
  }

  const getStatusBadge = (status: PurchaseStatus) => {
    const config = statusConfig[status]
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${config.color}`}>
        {config.label}
      </span>
    )
  }

  return (
    <div className="space-y-6">
      {/* 页面标题 */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-['Bebas_Neue'] text-4xl text-[#1C1917] tracking-wide">
            PURCHASE ORDERS
          </h2>
          <p className="font-mono text-xs uppercase tracking-wider text-[#78716C] mt-1">
            智能采购单管理
          </p>
        </div>
        <Button
          onClick={handleSmartGenerate}
          className="bg-[#FF6B35] hover:bg-[#FF8C5A] text-white"
        >
          <Plus className="w-4 h-4 mr-2" />
          智能生成采购单
        </Button>
      </div>

      {/* 统计卡片 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {['DRAFT', 'PURCHASING', 'SHIPPED', 'DELIVERED'].map((status) => {
          const count = orders.filter((o) => o.status === status).length
          const config = statusConfig[status as PurchaseStatus]
          const Icon = config.icon
          return (
            <Card
              key={status}
              className={`cursor-pointer transition-all ${filter === status ? 'ring-2 ring-[#FF6B35]' : ''}`}
              onClick={() => setFilter(filter === status ? 'all' : (status as PurchaseStatus))}
            >
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">{config.label}</p>
                    <p className="text-2xl font-bold">{count}</p>
                  </div>
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${config.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* 搜索和筛选 */}
      <div className="flex gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="搜索供应商或商品..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full h-12 pl-10 pr-4 rounded-lg border-2 border-gray-200 focus:border-[#FF6B35] focus:outline-none"
          />
        </div>
      </div>

      {/* 采购单列表 */}
      <div className="space-y-4">
        {isLoading ? (
          <div className="text-center py-12">
            <RefreshCw className="w-8 h-8 animate-spin mx-auto text-[#FF6B35]" />
            <p className="text-gray-500 mt-2">加载中...</p>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="text-center py-12">
            <Package className="w-16 h-16 text-gray-200 mx-auto mb-4" />
            <p className="text-gray-500">暂无采购订单</p>
            <p className="text-sm text-gray-400 mt-1">点击右上角智能生成采购单</p>
          </div>
        ) : (
          filteredOrders.map((order) => (
            <Card key={order.id} className="overflow-hidden">
              <CardHeader className="bg-gray-50 p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-[#FF6B35]/10 rounded-lg flex items-center justify-center">
                      <Package className="w-5 h-5 text-[#FF6B35]" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{order.supplierName}</span>
                        {getStatusBadge(order.status)}
                      </div>
                      <div className="text-sm text-gray-500">
                        订单号: {order.id.slice(0, 8)} · 共{order.items.length}件商品
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-lg">
                      ¥{order.totalCost.toFixed(2)}
                    </div>
                    <div className="text-xs text-gray-500">
                      {new Date(order.createdAt).toLocaleDateString('zh-CN')}
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-4">
                {/* 商品列表 */}
                <div className="space-y-3 mb-4">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-4 p-3 bg-gray-50 rounded-lg">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.title}
                          className="w-12 h-12 object-cover rounded"
                        />
                      ) : (
                        <div className="w-12 h-12 bg-gray-200 rounded flex items-center justify-center">
                          <Package className="w-6 h-6 text-gray-400" />
                        </div>
                      )}
                      <div className="flex-1">
                        <p className="font-medium text-sm line-clamp-1">{item.title}</p>
                        <p className="text-xs text-gray-500">
                          数量: {item.quantity} · 单价: ¥{item.costPrice.toFixed(2)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* 物流信息 */}
                {order.trackingNumber && (
                  <div className="bg-blue-50 rounded-lg p-3 mb-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Truck className="w-4 h-4 text-blue-500" />
                        <span className="text-sm">
                          {order.trackingCarrier}: {order.trackingNumber}
                        </span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleFetchTracking(order)}
                      >
                        <RefreshCw className="w-4 h-4 mr-1" />
                        查询
                      </Button>
                    </div>
                    {order.logisticsData && (
                      <div className="mt-2 space-y-1">
                        {order.logisticsData.updates?.slice(0, 2).map((update, idx) => (
                          <div key={idx} className="text-xs text-gray-600 flex items-center gap-2">
                            <span className="text-gray-400">
                              {new Date(update.time).toLocaleString('zh-CN')}
                            </span>
                            <span>{update.status}</span>
                            <span className="text-gray-400">{update.location}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* 操作按钮 */}
                <div className="flex items-center justify-between">
                  <div className="flex gap-2">
                    {order.status === 'DRAFT' && (
                      <Button
                        size="sm"
                        onClick={() => {
                          setCurrentOrder(order)
                          setShowTrackingModal(true)
                        }}
                      >
                        标记已采购
                      </Button>
                    )}
                    {order.status === 'PURCHASED' && (
                      <Button
                        size="sm"
                        onClick={() => {
                          setCurrentOrder(order)
                          setShowTrackingModal(true)
                        }}
                      >
                        录入运单号
                      </Button>
                    )}
                    {order.platformOrderUrl && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => window.open(order.platformOrderUrl, '_blank')}
                      >
                        <ExternalLink className="w-4 h-4 mr-1" />
                        查看平台订单
                      </Button>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-500 hover:text-red-600 hover:bg-red-50"
                    onClick={() => deleteOrder(order.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* 运单号录入弹窗 */}
      {showTrackingModal && currentOrder && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <Card className="w-full max-w-md mx-4">
            <CardHeader>
              <CardTitle>录入物流信息</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">运单号</label>
                <input
                  type="text"
                  value={trackingForm.trackingNumber}
                  onChange={(e) =>
                    setTrackingForm({ ...trackingForm, trackingNumber: e.target.value })
                  }
                  className="w-full h-12 px-4 rounded-lg border-2 border-gray-200 focus:border-[#FF6B35] focus:outline-none"
                  placeholder="请输入运单号"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">物流公司</label>
                <select
                  value={trackingForm.trackingCarrier}
                  onChange={(e) =>
                    setTrackingForm({ ...trackingForm, trackingCarrier: e.target.value })
                  }
                  className="w-full h-12 px-4 rounded-lg border-2 border-gray-200 focus:border-[#FF6B35] focus:outline-none"
                >
                  <option value="">请选择</option>
                  <option value="顺丰">顺丰</option>
                  <option value="中通">中通</option>
                  <option value="圆通">圆通</option>
                  <option value="申通">申通</option>
                  <option value="韵达">韵达</option>
                  <option value="EMS">EMS</option>
                </select>
              </div>
              <div className="flex gap-3 pt-4">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setShowTrackingModal(false)}
                >
                  取消
                </Button>
                <Button
                  className="flex-1 bg-[#FF6B35] hover:bg-[#FF8C5A] text-white"
                  onClick={() => handleUpdateTracking(currentOrder.id)}
                >
                  确认
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
