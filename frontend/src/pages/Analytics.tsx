import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Badge } from '@/components/ui/badge'
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Package,
  ShoppingCart,
  Calendar,
  Target
} from 'lucide-react'

// Mock 数据
const mockData = {
  summary: {
    totalRevenue: 12580.50,
    totalProfit: 3256.80,
    totalOrders: 156,
    totalProducts: 42,
    avgOrderValue: 80.64,
    profitMargin: 25.9,
  },
  dailyStats: [
    { date: '2024-01-15', orders: 12, revenue: 956.00, profit: 245.20 },
    { date: '2024-01-14', orders: 15, revenue: 1180.50, profit: 312.80 },
    { date: '2024-01-13', orders: 8, revenue: 645.00, profit: 158.40 },
    { date: '2024-01-12', orders: 18, revenue: 1456.00, profit: 398.60 },
    { date: '2024-01-11', orders: 14, revenue: 1120.00, profit: 286.40 },
    { date: '2024-01-10', orders: 20, revenue: 1680.00, profit: 425.60 },
    { date: '2024-01-09', orders: 10, revenue: 890.00, profit: 234.80 },
  ],
  topProducts: [
    { name: '无线蓝牙耳机 Pro', orders: 45, revenue: 2245.50, profit: 678.90 },
    { name: '手机支架 360°', orders: 38, revenue: 608.00, profit: 228.00 },
    { name: 'Type-C 快充线', orders: 32, revenue: 287.68, profit: 112.32 },
    { name: '蓝牙音箱 Mini', orders: 28, revenue: 839.72, profit: 268.80 },
    { name: '智能手表带', orders: 24, revenue: 359.76, profit: 144.00 },
  ],
}

export function Analytics() {
  const [period, setPeriod] = useState('7d')

  // 计算变化趋势
  const trendUp = mockData.summary.profitMargin > 20

  return (
    <div className="space-y-8">
      {/* 页面标题 */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-['Bebas_Neue'] text-4xl text-[#1C1917] tracking-wide">
            ANALYTICS
          </h2>
          <p className="font-mono text-xs uppercase tracking-wider text-[#78716C] mt-1">
            数据统计与业务分析
          </p>
        </div>
        <div className="flex gap-2">
          {['24h', '7d', '30d', '90d'].map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-4 py-2 font-mono text-xs uppercase tracking-wider rounded-lg transition-all ${
                period === p
                  ? 'bg-[#FF6B35] text-white'
                  : 'bg-[#F5F5F4] text-[#57534E] hover:bg-[#E7E5E4]'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* 概览卡片 */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="border-l-4 border-l-[#FF6B35]">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-mono text-xs uppercase tracking-wider text-[#78716C]">总销售额</p>
                <p className="font-['Bebas_Neue'] text-3xl text-[#1C1917] mt-1">
                  ${mockData.summary.totalRevenue.toLocaleString()}
                </p>
              </div>
              <div className="w-10 h-10 bg-[#FF6B35]/10 rounded-lg flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-[#FF6B35]" />
              </div>
            </div>
            <div className="flex items-center gap-1 mt-2">
              <TrendingUp className="w-3 h-3 text-[#22C55E]" />
              <span className="font-mono text-xs text-[#22C55E]">+12.5%</span>
              <span className="font-sans text-xs text-[#A8A29E]">vs 上期</span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-[#22C55E]">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-mono text-xs uppercase tracking-wider text-[#78716C]">总利润</p>
                <p className="font-['Bebas_Neue'] text-3xl text-[#22C55E] mt-1">
                  ${mockData.summary.totalProfit.toLocaleString()}
                </p>
              </div>
              <div className="w-10 h-10 bg-[#22C55E]/10 rounded-lg flex items-center justify-center">
                <Target className="w-5 h-5 text-[#22C55E]" />
              </div>
            </div>
            <div className="flex items-center gap-1 mt-2">
              <TrendingUp className="w-3 h-3 text-[#22C55E]" />
              <span className="font-mono text-xs text-[#22C55E]">+8.3%</span>
              <span className="font-sans text-xs text-[#A8A29E]">vs 上期</span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-[#3B82F6]">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-mono text-xs uppercase tracking-wider text-[#78716C]">订单数</p>
                <p className="font-['Bebas_Neue'] text-3xl text-[#1C1917] mt-1">
                  {mockData.summary.totalOrders}
                </p>
              </div>
              <div className="w-10 h-10 bg-[#3B82F6]/10 rounded-lg flex items-center justify-center">
                <ShoppingCart className="w-5 h-5 text-[#3B82F6]" />
              </div>
            </div>
            <div className="flex items-center gap-1 mt-2">
              <TrendingUp className="w-3 h-3 text-[#22C55E]" />
              <span className="font-mono text-xs text-[#22C55E]">+5.2%</span>
              <span className="font-sans text-xs text-[#A8A29E]">vs 上期</span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-[#A855F7]">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-mono text-xs uppercase tracking-wider text-[#78716C]">利润率</p>
                <p className="font-['Bebas_Neue'] text-3xl text-[#1C1917] mt-1">
                  {mockData.summary.profitMargin}%
                </p>
              </div>
              <div className="w-10 h-10 bg-[#A855F7]/10 rounded-lg flex items-center justify-center">
                <BarChart3 className="w-5 h-5 text-[#A855F7]" />
              </div>
            </div>
            <div className="flex items-center gap-1 mt-2">
              {trendUp ? (
                <TrendingUp className="w-3 h-3 text-[#22C55E]" />
              ) : (
                <TrendingDown className="w-3 h-3 text-[#EF4444]" />
              )}
              <span className={`font-mono text-xs ${trendUp ? 'text-[#22C55E]' : 'text-[#EF4444]'}`}>
                {trendUp ? '+2.1%' : '-1.5%'}
              </span>
              <span className="font-sans text-xs text-[#A8A29E]">vs 上期</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="trend" className="space-y-6">
        <TabsList className="bg-[#F5F5F4] border-2 border-[#E7E5E4] p-1">
          <TabsTrigger value="trend" className="font-mono text-xs uppercase tracking-wider data-[state=active]:bg-[#FF6B35] data-[state=active]:text-white rounded-md px-6">
            趋势分析
          </TabsTrigger>
          <TabsTrigger value="products" className="font-mono text-xs uppercase tracking-wider data-[state=active]:bg-[#FF6B35] data-[state=active]:text-white rounded-md px-6">
            热销商品
          </TabsTrigger>
          <TabsTrigger value="breakdown" className="font-mono text-xs uppercase tracking-wider data-[state=active]:bg-[#FF6B35] data-[state=active]:text-white rounded-md px-6">
            成本分析
          </TabsTrigger>
        </TabsList>

        <TabsContent value="trend">
          <Card dataLabel="7日趋势" className="border-2 border-[#E7E5E4]">
            <CardHeader>
              <CardTitle>每日业绩</CardTitle>
              <CardDescription>过去7天的销售趋势</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {mockData.dailyStats.map((day, idx) => (
                  <div key={idx} className="flex items-center gap-4 p-3 bg-[#F5F5F4] rounded-lg">
                    <div className="w-24 font-mono text-xs text-[#78716C]">
                      {day.date}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-4">
                        <div className="flex-1">
                          <div className="flex justify-between text-sm mb-1">
                            <span className="text-[#57534E]">{day.orders} 单</span>
                            <span className="font-mono font-semibold text-[#1C1917]">${day.revenue}</span>
                          </div>
                          <div className="h-2 bg-[#E7E5E4] rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#FF6B35] rounded-full transition-all"
                              style={{ width: `${(day.revenue / 1700) * 100}%` }}
                            />
                          </div>
                        </div>
                        <div className="text-right w-24">
                          <p className="font-mono text-sm font-semibold text-[#22C55E]">+${day.profit}</p>
                          <p className="font-sans text-xs text-[#A8A29E]">利润</p>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="products">
          <Card dataLabel="TOP 5" className="border-2 border-[#E7E5E4]">
            <CardHeader>
              <CardTitle>热销商品排行</CardTitle>
              <CardDescription>按利润排序的前5名商品</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {mockData.topProducts.map((product, idx) => (
                  <div key={idx} className="flex items-center gap-4 p-4 bg-[#F5F5F4] rounded-lg border-l-4 border-l-[#FF6B35]">
                    <div className="w-8 h-8 bg-[#0D1117] rounded-lg flex items-center justify-center">
                      <span className="font-mono text-sm font-bold text-[#FF6B35]">{idx + 1}</span>
                    </div>
                    <div className="flex-1">
                      <h4 className="font-mono text-sm font-semibold text-[#1C1917]">{product.name}</h4>
                      <div className="flex gap-4 mt-1">
                        <span className="font-sans text-xs text-[#78716C]">{product.orders} 单</span>
                        <span className="font-sans text-xs text-[#78716C]">${product.revenue} 销售额</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-mono text-lg font-semibold text-[#22C55E]">+${product.profit}</p>
                      <p className="font-sans text-xs text-[#A8A29E]">利润</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="breakdown">
          <Card dataLabel="成本结构" className="border-2 border-[#E7E5E4]">
            <CardHeader>
              <CardTitle>成本分析</CardTitle>
              <CardDescription>销售额构成分析</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  {[
                    { label: '商品成本', value: 45, color: '#FF6B35' },
                    { label: '物流费用', value: 15, color: '#3B82F6' },
                    { label: '平台费用', value: 12, color: '#A855F7' },
                    { label: '净利润', value: 28, color: '#22C55E' },
                  ].map((item) => (
                    <div key={item.label}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-[#57534E]">{item.label}</span>
                        <span className="font-mono font-semibold">{item.value}%</span>
                      </div>
                      <div className="h-3 bg-[#E7E5E4] rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{ width: `${item.value}%`, backgroundColor: item.color }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="p-4 bg-[#F5F5F4] rounded-lg">
                  <h4 className="font-mono text-sm font-semibold text-[#1C1917] mb-4">关键指标</h4>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-sm text-[#78716C]">平均客单价</span>
                      <span className="font-mono font-semibold">${mockData.summary.avgOrderValue}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-[#78716C]">订单转化率</span>
                      <span className="font-mono font-semibold">3.2%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-[#78716C]">退货率</span>
                      <span className="font-mono font-semibold">2.1%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-[#78716C]">活跃商品</span>
                      <span className="font-mono font-semibold">{mockData.summary.totalProducts}</span>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* 底部条码装饰 */}
      <div className="barcode-stripe h-6 opacity-30" />
    </div>
  )
}
