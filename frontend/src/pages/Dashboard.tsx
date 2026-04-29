import { useEffect, useState } from 'react'
import { useShopStore } from '@/store/shopStore'
import { useOrderStore } from '@/store/orderStore'
import { Card, CardContent, CardDescription, CardHeader, CardTitle, StatCard } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Package, ShoppingCart, DollarSign, TrendingUp, TrendingDown, ArrowUpRight, Loader2, RefreshCw } from 'lucide-react'
import { Link } from 'react-router-dom'

export function Dashboard() {
  const { shops, currentShopId, getCurrentShop } = useShopStore()
  const { orders, profitStats, getPendingOrders, getTodayProfit, isSyncing, syncOrders } = useOrderStore()
  const currentShop = getCurrentShop()

  const [refreshing, setRefreshing] = useState(false)

  const stats = {
    totalProducts: 128, // 从商品 store 获取
    totalOrders: orders.length,
    totalRevenue: profitStats.totalRevenue,
    totalProfit: profitStats.totalProfit,
    todayProfit: getTodayProfit(),
    pendingOrders: getPendingOrders().length,
  }

  const recentOrders = orders.slice(0, 5).map((order) => ({
    id: order.platformOrderId,
    product: order.productName,
    amount: order.salePrice,
    profit: order.profit,
    status: order.status === 'PENDING' ? 'pending' as const : 'success' as const,
  }))

  const handleRefresh = async () => {
    if (!currentShop) return
    setRefreshing(true)
    await syncOrders(currentShop.id)
    setRefreshing(false)
  }

  return (
    <div className="space-y-8">
      {/* 欢迎横幅 */}
      <div className="p-6 bg-gradient-to-r from-[#0D1117] to-[#1C1917] rounded-2xl border-l-4 border-[#FF6B35]">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-['Bebas_Neue'] text-3xl text-white tracking-wide">
              WELCOME BACK
            </h3>
            <p className="font-mono text-sm text-[#A8A29E] mt-1">
              {currentShop?.name || '未选择店铺'} · {shops.length} 个店铺
            </p>
          </div>
          <Button
            variant="ghost"
            onClick={handleRefresh}
            disabled={refreshing || isSyncing}
            className="text-white hover:text-[#FF6B35] hover:bg-white/10"
          >
            {refreshing ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <RefreshCw className="w-5 h-5" />
            )}
          </Button>
        </div>
      </div>

      {/* 统计卡片区域 */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={<Package className="w-6 h-6" strokeWidth={1.5} />}
          value={stats.totalProducts.toString()}
          label="商品数量"
          trend="+12%"
          trendUp={true}
        />
        <StatCard
          icon={<ShoppingCart className="w-6 h-6" strokeWidth={1.5} />}
          value={stats.totalOrders.toString()}
          label="订单总数"
          trend="+5%"
          trendUp={true}
        />
        <StatCard
          icon={<DollarSign className="w-6 h-6" strokeWidth={1.5} />}
          value={`$${stats.totalRevenue.toFixed(2)}`}
          label="累计销售额"
          trend="+8.2%"
          trendUp={true}
        />
        <StatCard
          icon={<TrendingUp className="w-6 h-6" strokeWidth={1.5} />}
          value={`$${stats.totalProfit.toFixed(2)}`}
          label="累计利润"
          trend={stats.totalProfit > 0 ? "+15%" : "-2%"}
          trendUp={stats.totalProfit > 0}
        />
      </div>

      {/* 主要内容区域 */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* 最近订单 */}
        <Card className="lg:col-span-2" dataLabel="实时数据">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>最近订单</CardTitle>
                <CardDescription>最新订单动态</CardDescription>
              </div>
              <Link to="/orders">
                <Button variant="ghost" size="sm" className="gap-1">
                  查看全部
                  <ArrowUpRight className="w-4 h-4" />
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {recentOrders.length === 0 ? (
              <div className="text-center py-12">
                <ShoppingCart className="w-16 h-16 mx-auto text-[#E7E5E4] mb-4" />
                <p className="font-mono text-sm text-[#78716C]">暂无订单数据</p>
                <p className="font-sans text-xs text-[#A8A29E] mt-1">订单将自动同步</p>
              </div>
            ) : (
              <div className="space-y-3">
                {recentOrders.map((order) => (
                  <div
                    key={order.id}
                    className="flex items-center justify-between p-4 bg-[#FAFAF9] rounded-lg border border-[#E7E5E4] hover:border-[#FF6B35]/50 transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-[#0D1117] rounded-lg flex items-center justify-center">
                        <ShoppingCart className="w-5 h-5 text-[#FF6B35]" />
                      </div>
                      <div>
                        <p className="font-mono text-sm font-semibold text-[#1C1917]">
                          {order.id}
                        </p>
                        <p className="font-sans text-sm text-[#78716C]">
                          {order.product}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-mono text-sm font-semibold text-[#1C1917]">
                        ${order.amount.toFixed(2)}
                      </p>
                      <p className={`font-mono text-xs ${order.profit >= 0 ? 'text-[#22C55E]' : 'text-[#EF4444]'}`}>
                        {order.profit >= 0 ? '+' : ''}${order.profit.toFixed(2)}
                      </p>
                      <Badge
                        variant={order.status}
                        dot
                        className="mt-1"
                      >
                        {order.status === 'pending' ? '待处理' : '已完成'}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* 快捷操作 */}
        <Card dataLabel="快捷入口">
          <CardHeader>
            <CardTitle>快捷操作</CardTitle>
            <CardDescription>常用功能一键直达</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Link to="/products">
              <Button className="w-full justify-start gap-3 h-auto py-4">
                <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                  <Package className="w-5 h-5" />
                </div>
                <div className="text-left">
                  <p className="font-mono text-sm">采集新商品</p>
                  <p className="font-sans text-xs text-white/70">从 1688 / 淘宝 / 拼多多</p>
                </div>
              </Button>
            </Link>

            <Link to="/orders">
              <Button variant="secondary" className="w-full justify-start gap-3 h-auto py-4">
                <div className="w-10 h-10 bg-[#21262D] rounded-lg flex items-center justify-center">
                  <ShoppingCart className="w-5 h-5 text-[#FF6B35]" />
                </div>
                <div className="text-left">
                  <p className="font-mono text-sm">处理待办订单</p>
                  <p className="font-sans text-xs text-[#A8A29E]">{stats.pendingOrders} 笔订单待采购</p>
                </div>
              </Button>
            </Link>

            <Link to="/analytics">
              <Button variant="ghost" className="w-full justify-start gap-3 h-auto py-4">
                <div className="w-10 h-10 bg-[#F5F5F4] rounded-lg flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-[#22C55E]" />
                </div>
                <div className="text-left">
                  <p className="font-mono text-sm">查看数据报表</p>
                  <p className="font-sans text-xs text-[#78716C]">销售趋势与利润分析</p>
                </div>
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* 底部条码装饰 */}
      <div className="barcode-stripe h-8 opacity-30" />
    </div>
  )
}
