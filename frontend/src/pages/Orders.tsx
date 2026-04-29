import { useState, useEffect } from 'react'
import { useOrderStore } from '@/store/orderStore'
import { useShopStore } from '@/store/shopStore'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DataTable, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ShoppingCart, ExternalLink, Package, DollarSign, TrendingUp, AlertCircle, RefreshCw, Loader2 } from 'lucide-react'
import { useToastStore } from '@/store/toastStore'

const orderStatuses = {
  PENDING: { label: '待处理', color: 'bg-[#FF6B35]/10 text-[#FF6B35] border-[#FF6B35]/20' },
  CONFIRMED: { label: '已确认', color: 'bg-[#3B82F6]/10 text-[#3B82F6] border-[#3B82F6]/20' },
  PURCHASED: { label: '已采购', color: 'bg-[#A855F7]/10 text-[#A855F7] border-[#A855F7]/20' },
  SHIPPED: { label: '已发货', color: 'bg-[#22C55E]/10 text-[#22C55E] border-[#22C55E]/20' },
  DELIVERED: { label: '已完成', color: 'bg-[#78716C]/10 text-[#78716C] border-[#78716C]/20' },
  CANCELLED: { label: '已取消', color: 'bg-[#EF4444]/10 text-[#EF4444] border-[#EF4444]/20' },
}

export function Orders() {
  const { addToast } = useToastStore()
  const { currentShop } = useShopStore()
  const {
    orders,
    isSyncing,
    lastSyncAt,
    profitStats,
    syncOrders,
    startAutoSync,
    stopAutoSync,
    getOrdersByStatus,
    getTotalProfit,
  } = useOrderStore()

  const [activeTab, setActiveTab] = useState('all')

  // 启动自动同步
  useEffect(() => {
    startAutoSync()
    return () => stopAutoSync()
  }, [startAutoSync, stopAutoSync])

  // 同步当前店铺订单
  const handleSync = async () => {
    if (!currentShop) {
      addToast({ type: 'warning', title: '未选择店铺', message: '请先选择一个店铺' })
      return
    }

    addToast({ type: 'info', title: '同步中', message: '正在同步订单数据...' })

    try {
      await syncOrders(currentShop.id)
      addToast({ type: 'success', title: '同步完成', message: '订单数据已更新' })
    } catch (error) {
      addToast({ type: 'error', title: '同步失败', message: '请稍后重试' })
    }
  }

  const handlePurchase = (order: any) => {
    if (order.sourceUrl) {
      window.open(order.sourceUrl, '_blank')
    } else {
      addToast({ type: 'warning', title: '无采购链接', message: '该订单没有关联采购链接' })
    }
  }

  // 获取显示订单
  const getDisplayOrders = () => {
    if (activeTab === 'all') return orders
    if (activeTab === 'pending') return getOrdersByStatus('PENDING')
    if (activeTab === 'processing') {
      return orders.filter((o) => ['CONFIRMED', 'PURCHASED'].includes(o.status))
    }
    if (activeTab === 'completed') {
      return orders.filter((o) => ['SHIPPED', 'DELIVERED'].includes(o.status))
    }
    return orders
  }

  // 获取统计
  const stats = {
    pending: getOrdersByStatus('PENDING').length,
    confirmed: getOrdersByStatus('CONFIRMED').length,
    purchased: getOrdersByStatus('PURCHASED').length,
    completed: orders.filter((o) => ['SHIPPED', 'DELIVERED'].includes(o.status)).length,
    totalProfit: getTotalProfit(),
  }

  const displayOrders = getDisplayOrders()

  return (
    <div className="space-y-8">
      {/* 页面标题 */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-['Bebas_Neue'] text-4xl text-[#1C1917] tracking-wide">
            ORDERS
          </h2>
          <p className="font-mono text-xs uppercase tracking-wider text-[#78716C] mt-1">
            订单处理与物流管理
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="font-mono text-xs uppercase tracking-wider text-[#78716C]">预估总利润</p>
            <p className="font-['Bebas_Neue'] text-3xl text-[#22C55E] tracking-wide">
              ${stats.totalProfit.toFixed(2)}
            </p>
          </div>
          <Button
            variant="secondary"
            onClick={handleSync}
            disabled={isSyncing}
            className="h-11"
          >
            {isSyncing ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4 mr-2" />
            )}
            同步
          </Button>
        </div>
      </div>

      {/* 统计卡片 */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="border-l-4 border-l-[#FF6B35]">
          <CardContent className="p-4">
            <p className="font-mono text-xs uppercase tracking-wider text-[#78716C]">待处理</p>
            <p className="font-['Bebas_Neue'] text-3xl text-[#1C1917] mt-1">{stats.pending}</p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-[#3B82F6]">
          <CardContent className="p-4">
            <p className="font-mono text-xs uppercase tracking-wider text-[#78716C]">已确认</p>
            <p className="font-['Bebas_Neue'] text-3xl text-[#1C1917] mt-1">{stats.confirmed}</p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-[#A855F7]">
          <CardContent className="p-4">
            <p className="font-mono text-xs uppercase tracking-wider text-[#78716C]">已采购</p>
            <p className="font-['Bebas_Neue'] text-3xl text-[#1C1917] mt-1">{stats.purchased}</p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-[#22C55E]">
          <CardContent className="p-4">
            <p className="font-mono text-xs uppercase tracking-wider text-[#78716C]">已完成</p>
            <p className="font-['Bebas_Neue'] text-3xl text-[#1C1917] mt-1">{stats.completed}</p>
          </CardContent>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="bg-[#F5F5F4] border-2 border-[#E7E5E4] p-1">
          <TabsTrigger
            value="all"
            className="font-mono text-xs uppercase tracking-wider data-[state=active]:bg-[#FF6B35] data-[state=active]:text-white data-[state=active]:shadow-none rounded-md px-6"
          >
            全部订单
          </TabsTrigger>
          <TabsTrigger
            value="pending"
            className="font-mono text-xs uppercase tracking-wider data-[state=active]:bg-[#FF6B35] data-[state=active]:text-white data-[state=active]:shadow-none rounded-md px-6"
          >
            待处理
          </TabsTrigger>
          <TabsTrigger
            value="processing"
            className="font-mono text-xs uppercase tracking-wider data-[state=active]:bg-[#FF6B35] data-[state=active]:text-white data-[state=active]:shadow-none rounded-md px-6"
          >
            处理中
          </TabsTrigger>
          <TabsTrigger
            value="completed"
            className="font-mono text-xs uppercase tracking-wider data-[state=active]:bg-[#FF6B35] data-[state=active]:text-white data-[state=active]:shadow-none rounded-md px-6"
          >
            已完成
          </TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab}>
          <Card dataLabel="订单数据" className="border-2 border-[#E7E5E4]">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>订单列表</CardTitle>
                  <CardDescription>
                    查看和管理所有订单
                    {lastSyncAt && (
                      <span className="ml-2 font-mono text-xs text-[#A8A29E]">
                        (上次同步: {new Date(lastSyncAt).toLocaleTimeString()})
                      </span>
                    )}
                  </CardDescription>
                </div>
                <Button variant="ghost" size="sm">
                  导出数据
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {displayOrders.length === 0 ? (
                <div className="text-center py-12">
                  <ShoppingCart className="w-16 h-16 mx-auto text-[#E7E5E4] mb-4" />
                  <p className="font-mono text-sm text-[#78716C] uppercase tracking-wider">
                    暂无订单数据
                  </p>
                  <p className="font-sans text-sm text-[#A8A29E] mt-1">
                    点击右上角同步按钮获取最新订单
                  </p>
                </div>
              ) : (
                <DataTable striped>
                  <TableHeader>
                    <TableRow>
                      <TableHead>订单号</TableHead>
                      <TableHead>商品</TableHead>
                      <TableHead>金额</TableHead>
                      <TableHead>利润</TableHead>
                      <TableHead>利润率</TableHead>
                      <TableHead>状态</TableHead>
                      <TableHead>时间</TableHead>
                      <TableHead className="text-right">操作</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {displayOrders.map((order) => (
                      <TableRow key={order.id} status={
                        order.status === 'PENDING' ? 'pending' :
                        order.status === 'SHIPPED' ? 'success' :
                        order.status === 'PURCHASED' ? 'warning' : undefined
                      }>
                        <TableCell>
                          <div>
                            <p className="font-mono text-sm font-semibold text-[#1C1917]">
                              {order.platformOrderId}
                            </p>
                            <p className="font-sans text-xs text-[#A8A29E]">
                              {order.customerName}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Package className="w-4 h-4 text-[#78716C]" />
                            <span className="font-sans text-sm text-[#1C1917]">
                              {order.productName}
                            </span>
                            <span className="font-mono text-xs text-[#A8A29E]">
                              x{order.quantity}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="font-mono text-sm font-semibold text-[#1C1917]">
                            ${order.salePrice?.toFixed(2)}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span className={`font-mono text-sm font-semibold ${order.profit >= 0 ? 'text-[#22C55E]' : 'text-[#EF4444]'}`}>
                            {order.profit >= 0 ? '+' : ''}${order.profit?.toFixed(2)}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span className={`font-mono text-sm ${order.profitMargin >= 20 ? 'text-[#22C55E]' : 'text-[#FF6B35]'}`}>
                            {order.profitMargin?.toFixed(1)}%
                          </span>
                        </TableCell>
                        <TableCell>
                          <Badge variant="default" className={orderStatuses[order.status as keyof typeof orderStatuses]?.color}>
                            {orderStatuses[order.status as keyof typeof orderStatuses]?.label || order.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <span className="font-mono text-xs text-[#78716C]">
                            {new Date(order.createdAt).toLocaleString('zh-CN', {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            size="sm"
                            variant={order.status === 'PENDING' ? 'primary' : 'ghost'}
                            onClick={() => handlePurchase(order)}
                            disabled={order.status !== 'PENDING'}
                          >
                            {order.status === 'PENDING' ? (
                              <>
                                <ExternalLink className="w-4 h-4 mr-1" />
                                去采购
                              </>
                            ) : (
                              '查看详情'
                            )}
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </DataTable>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* 底部条码装饰 */}
      <div className="barcode-stripe h-6 opacity-30" />
    </div>
  )
}
