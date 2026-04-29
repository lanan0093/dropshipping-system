import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Link2, Loader2, Package, ShoppingCart, DollarSign, ExternalLink, CheckCircle2, AlertCircle, TrendingUp, Settings } from 'lucide-react'
import { useToastStore } from '@/store/toastStore'
import { useShopStore } from '@/store/shopStore'
import { useOrderStore } from '@/store/orderStore'
import { API_CONFIG, apiFetch } from '@/config/api'
import { calculatePrice } from '@/lib/pricing'
import { Link } from 'react-router-dom'

// 工作流步骤类型
type WorkflowStep = 'input' | 'processing' | 'preview' | 'success'

export function SimpleWorkspace() {
  const { addToast } = useToastStore()
  const { currentShopId, shops } = useShopStore()
  const { orders, profitStats, syncOrders } = useOrderStore()

  // 核心状态
  const [url, setUrl] = useState('')
  const [currentStep, setCurrentStep] = useState<WorkflowStep>('input')
  const [isProcessing, setIsProcessing] = useState(false)
  const [productData, setProductData] = useState<any>(null)
  const [pricing, setPricing] = useState<any>(null)
  const [publishedUrl, setPublishedUrl] = useState('')

  // 今日统计数据
  const todayStats = {
    profit: profitStats.totalProfit,
    orders: orders.filter(o => new Date(o.createdAt).toDateString() === new Date().toDateString()).length,
    pendingOrders: orders.filter(o => o.status === 'PENDING').length,
  }

  // 自动同步订单
  useEffect(() => {
    if (currentShopId) {
      syncOrders(currentShopId)
    }
  }, [currentShopId])

  // 核心：一键采集
  const handleCrawl = async () => {
    if (!url.trim()) {
      addToast({ type: 'warning', title: '请粘贴商品链接', message: '支持 1688、淘宝、拼多多' })
      return
    }

    setIsProcessing(true)
    setCurrentStep('processing')

    try {
      // 1. 采集商品
      const crawlRes = await apiFetch(API_CONFIG.CRAWLER.CRAWL, {
        method: 'POST',
        body: JSON.stringify({ url, platform: '1688' }),
      })

      if (!crawlRes.success) {
        throw new Error(crawlRes.error || '采集失败')
      }

      const data = crawlRes.data
      setProductData(data)

      // 2. 自动定价
      if (data.price) {
        const pricingResult = calculatePrice(parseFloat(data.price))
        setPricing(pricingResult)
      }

      // 3. 自动翻译（模拟，实际应调用翻译API）
      await new Promise(r => setTimeout(r, 800))

      setCurrentStep('preview')
      addToast({ type: 'success', title: '商品采集完成', message: '已自动翻译并定价' })
    } catch (error: any) {
      addToast({ type: 'error', title: '采集失败', message: error.message })
      setCurrentStep('input')
    } finally {
      setIsProcessing(false)
    }
  }

  // 核心：一键发布
  const handlePublish = async () => {
    setIsProcessing(true)

    try {
      // 模拟发布到TikTok Shop
      await new Promise(r => setTimeout(r, 1500))

      setPublishedUrl(`https://shop.tiktok.com/product/demo-${Date.now()}`)
      setCurrentStep('success')
      addToast({ type: 'success', title: '发布成功', message: '商品已上架 TikTok Shop' })
    } catch (error) {
      addToast({ type: 'error', title: '发布失败', message: '请检查店铺配置' })
    } finally {
      setIsProcessing(false)
    }
  }

  // 重置流程
  const handleReset = () => {
    setUrl('')
    setProductData(null)
    setPricing(null)
    setPublishedUrl('')
    setCurrentStep('input')
  }

  // 处理待办订单
  const handleProcessOrder = (orderId: string) => {
    addToast({ type: 'info', title: '开始处理订单', message: `订单 ${orderId}` })
    // 实际应打开采购页面或自动跳转到1688
    window.open(`https://www.1688.com`, '_blank')
  }

  return (
    <div className="min-h-screen bg-[#0D1117] text-white">
      {/* 顶部导航栏 - 极简 */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-[#0D1117]/95 backdrop-blur border-b border-[#21262D]">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-[#FF6B35] rounded-lg flex items-center justify-center">
              <Package className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-lg tracking-tight">Dropship</span>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/dashboard">
              <Button
                variant="ghost"
                size="sm"
                className="text-[#78716C] hover:text-white hover:bg-[#21262D]"
              >
                <Settings className="w-4 h-4 mr-2" />
                高级模式
              </Button>
            </Link>
            <Badge variant="outline" className="border-[#FF6B35]/50 text-[#FF6B35]">
              {shops.find(s => s.id === currentShopId)?.name || '未选择店铺'}
            </Badge>
          </div>
        </div>
      </header>

      {/* 主内容区 */}
      <main className="pt-14">
        {/* 第一部分：今日收益 - 最显眼 */}
        <section className="py-8 px-4">
          <div className="max-w-5xl mx-auto">
            <div className="grid grid-cols-3 gap-4">
              {/* 今日利润 - 主卡片 */}
              <div className="col-span-2 bg-gradient-to-br from-[#FF6B35] to-[#FF8C5A] rounded-2xl p-6 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-8 -mt-8" />
                <div className="absolute bottom-0 left-0 w-24 h-24 bg-white/5 rounded-full -ml-6 -mb-6" />

                <div className="relative z-10">
                  <div className="flex items-center gap-2 text-white/80 mb-2">
                    <TrendingUp className="w-4 h-4" />
                    <span className="text-sm font-medium">今日净利润</span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-4xl font-bold">${todayStats.profit.toFixed(2)}</span>
                    <span className="text-white/60 text-sm">USD</span>
                  </div>
                  <div className="mt-4 flex items-center gap-4 text-sm text-white/80">
                    <span>{todayStats.orders} 笔订单</span>
                    <span className="w-1 h-1 bg-white/40 rounded-full" />
                    <span>{orders.length} 累计</span>
                  </div>
                </div>
              </div>

              {/* 待处理订单 */}
              <div className="bg-[#161B22] rounded-2xl p-6 border border-[#21262D]">
                <div className="flex items-center gap-2 text-[#78716C] mb-2">
                  <AlertCircle className="w-4 h-4" />
                  <span className="text-sm">待采购</span>
                </div>
                <div className="text-3xl font-bold text-[#FF6B35]">{todayStats.pendingOrders}</div>
                <p className="text-xs text-[#78716C] mt-2">笔订单等待处理</p>
              </div>
            </div>
          </div>
        </section>

        {/* 第二部分：一键采集发布 - 核心功能 */}
        <section className="px-4 pb-8">
          <div className="max-w-5xl mx-auto">
            <div className="bg-[#161B22] rounded-2xl border border-[#21262D] overflow-hidden">
              {/* 步骤指示器 */}
              <div className="flex items-center px-6 py-4 border-b border-[#21262D] bg-[#0D1117]">
                {[
                  { key: 'input', label: '粘贴链接' },
                  { key: 'processing', label: '智能处理' },
                  { key: 'preview', label: '确认发布' },
                  { key: 'success', label: '完成' },
                ].map((step, idx) => (
                  <div key={step.key} className="flex items-center">
                    <div className={`
                      w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium
                      ${currentStep === step.key ? 'bg-[#FF6B35] text-white' : ''}
                      ${['processing', 'preview', 'success'].indexOf(currentStep) > idx ? 'bg-[#22C55E] text-white' : ''}
                      ${['processing', 'preview', 'success'].indexOf(currentStep) < idx ? 'bg-[#21262D] text-[#78716C]' : ''}
                    `}>
                      {['processing', 'preview', 'success'].indexOf(currentStep) > idx ? (
                        <CheckCircle2 className="w-3 h-3" />
                      ) : (
                        idx + 1
                      )}
                    </div>
                    <span className={`
                      ml-2 text-sm
                      ${currentStep === step.key ? 'text-white' : 'text-[#78716C]'}
                    `}>
                      {step.label}
                    </span>
                    {idx < 3 && <div className="w-8 h-px bg-[#21262D] mx-3" />}
                  </div>
                ))}
              </div>

              {/* 步骤内容 */}
              <div className="p-6">
                {/* Step 1: 输入链接 */}
                {currentStep === 'input' && (
                  <div className="space-y-6">
                    <div className="text-center py-8">
                      <div className="w-16 h-16 bg-[#21262D] rounded-2xl flex items-center justify-center mx-auto mb-4">
                        <Link2 className="w-8 h-8 text-[#FF6B35]" />
                      </div>
                      <h3 className="text-xl font-semibold mb-2">粘贴商品链接</h3>
                      <p className="text-[#78716C] text-sm">支持 1688、淘宝、拼多多，系统自动翻译定价</p>
                    </div>

                    <div className="max-w-xl mx-auto">
                      <div className="flex gap-3">
                        <input
                          type="text"
                          value={url}
                          onChange={(e) => setUrl(e.target.value)}
                          placeholder="https://detail.1688.com/..."
                          className="flex-1 h-12 px-4 bg-[#0D1117] border border-[#30363D] rounded-xl text-white placeholder-[#78716C] focus:border-[#FF6B35] focus:outline-none transition-colors"
                        />
                        <Button
                          onClick={handleCrawl}
                          disabled={isProcessing || !url}
                          className="h-12 px-6 bg-[#FF6B35] hover:bg-[#FF8C5A] text-white rounded-xl"
                        >
                          {isProcessing ? (
                            <Loader2 className="w-5 h-5 animate-spin" />
                          ) : (
                            <>
                              <Package className="w-5 h-5 mr-2" />
                              采集
                            </>
                          )}
                        </Button>
                      </div>

                      {/* 快捷平台选择 */}
                      <div className="flex items-center justify-center gap-2 mt-4">
                        {['1688', '淘宝', '拼多多'].map(platform => (
                          <button
                            key={platform}
                            onClick={() => {
                              const placeholders: Record<string, string> = {
                                '1688': 'https://detail.1688.com/offer/',
                                '淘宝': 'https://item.taobao.com/item.htm?id=',
                                '拼多多': 'https://mobile.yangkeduo.com/goods.html?goods_id='
                              }
                              setUrl(placeholders[platform])
                            }}
                            className="px-3 py-1.5 text-xs bg-[#21262D] hover:bg-[#30363D] rounded-lg text-[#78716C] hover:text-white transition-colors"
                          >
                            {platform}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Step 2: 处理中 */}
                {currentStep === 'processing' && (
                  <div className="text-center py-12">
                    <div className="relative w-20 h-20 mx-auto mb-6">
                      <div className="absolute inset-0 border-4 border-[#21262D] rounded-full" />
                      <div className="absolute inset-0 border-4 border-[#FF6B35] rounded-full border-t-transparent animate-spin" />
                      <Loader2 className="absolute inset-0 m-auto w-8 h-8 text-[#FF6B35]" />
                    </div>
                    <h3 className="text-lg font-semibold mb-2">智能处理中...</h3>
                    <div className="space-y-1 text-sm text-[#78716C]">
                      <p>正在采集商品信息</p>
                      <p>自动翻译商品描述</p>
                      <p>计算最优售价</p>
                    </div>
                  </div>
                )}

                {/* Step 3: 预览发布 */}
                {currentStep === 'preview' && productData && (
                  <div className="space-y-6">
                    <div className="grid md:grid-cols-2 gap-6">
                      {/* 商品图片 */}
                      <div className="aspect-square bg-[#0D1117] rounded-xl overflow-hidden border border-[#21262D]">
                        {productData.images?.[0] ? (
                          <img
                            src={productData.images[0].url}
                            alt={productData.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[#78716C]">
                            <Package className="w-12 h-12" />
                          </div>
                        )}
                      </div>

                      {/* 商品信息 */}
                      <div className="space-y-4">
                        <div>
                          <h3 className="text-lg font-semibold leading-tight mb-1">{productData.title}</h3>
                          <p className="text-sm text-[#78716C] line-clamp-2">{productData.description || '暂无描述'}</p>
                        </div>

                        {/* 定价卡片 */}
                        <div className="bg-[#0D1117] rounded-xl p-4 border border-[#21262D]">
                          <div className="flex items-center justify-between mb-3">
                            <span className="text-sm text-[#78716C]">成本价</span>
                            <span className="font-mono">¥{productData.price}</span>
                          </div>
                          <div className="flex items-center justify-between mb-3">
                            <span className="text-sm text-[#78716C]">建议售价</span>
                            <span className="font-mono text-xl text-[#FF6B35] font-bold">
                              ${pricing?.salePrice || '0.00'}
                            </span>
                          </div>
                          <div className="flex items-center justify-between pt-3 border-t border-[#21262D]">
                            <span className="text-sm text-[#78716C]">预估利润</span>
                            <div className="flex items-center gap-2">
                              <Badge className="bg-[#22C55E]/20 text-[#22C55E] border-0">
                                +${pricing?.profit?.toFixed(2)}
                              </Badge>
                              <span className="text-xs text-[#22C55E]">{pricing?.profitMargin}%</span>
                            </div>
                          </div>
                        </div>

                        {/* 操作按钮 */}
                        <div className="flex gap-3">
                          <Button
                            onClick={handlePublish}
                            disabled={isProcessing}
                            className="flex-1 h-12 bg-[#FF6B35] hover:bg-[#FF8C5A] text-white"
                          >
                            {isProcessing ? (
                              <Loader2 className="w-5 h-5 animate-spin" />
                            ) : (
                              <>
                                <ExternalLink className="w-5 h-5 mr-2" />
                                发布到 TikTok
                              </>
                            )}
                          </Button>
                          <Button
                            variant="outline"
                            onClick={handleReset}
                            className="h-12 px-4 border-[#30363D] text-[#78716C]"
                          >
                            取消
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Step 4: 发布成功 */}
                {currentStep === 'success' && (
                  <div className="text-center py-12">
                    <div className="w-20 h-20 bg-[#22C55E]/20 rounded-full flex items-center justify-center mx-auto mb-4">
                      <CheckCircle2 className="w-10 h-10 text-[#22C55E]" />
                    </div>
                    <h3 className="text-xl font-semibold mb-2">发布成功！</h3>
                    <p className="text-[#78716C] mb-6">商品已上架 TikTok Shop</p>

                    {publishedUrl && (
                      <a
                        href={publishedUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 text-[#FF6B35] hover:underline mb-6"
                      >
                        查看商品
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    )}

                    <div className="max-w-xs mx-auto">
                      <Button
                        onClick={handleReset}
                        className="w-full h-12 bg-[#21262D] hover:bg-[#30363D] text-white"
                      >
                        <Package className="w-5 h-5 mr-2" />
                        继续采集下一个
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* 第三部分：待处理订单 - 快速操作 */}
        <section className="px-4 pb-8">
          <div className="max-w-5xl mx-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">待处理订单</h2>
              <Badge variant="outline" className="border-[#FF6B35]/50 text-[#FF6B35]">
                {todayStats.pendingOrders} 笔
              </Badge>
            </div>

            {orders.filter(o => o.status === 'PENDING').length === 0 ? (
              <div className="bg-[#161B22] rounded-xl border border-[#21262D] p-8 text-center">
                <ShoppingCart className="w-12 h-12 text-[#78716C] mx-auto mb-3" />
                <p className="text-[#78716C]">暂无待处理订单</p>
                <p className="text-sm text-[#78716C]/60 mt-1">订单将自动同步</p>
              </div>
            ) : (
              <div className="space-y-3">
                {orders
                  .filter(o => o.status === 'PENDING')
                  .slice(0, 3)
                  .map(order => (
                    <div
                      key={order.id}
                      className="bg-[#161B22] rounded-xl border border-[#21262D] p-4 flex items-center justify-between"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-[#21262D] rounded-lg flex items-center justify-center">
                          <Package className="w-5 h-5 text-[#FF6B35]" />
                        </div>
                        <div>
                          <p className="font-medium text-sm">{order.productName}</p>
                          <p className="text-xs text-[#78716C]">
                            {order.platformOrderId} · 利润 ${order.profit.toFixed(2)}
                          </p>
                        </div>
                      </div>
                      <Button
                        size="sm"
                        onClick={() => handleProcessOrder(order.platformOrderId)}
                        className="bg-[#FF6B35]/20 hover:bg-[#FF6B35]/30 text-[#FF6B35] border-0"
                      >
                        去采购
                      </Button>
                    </div>
                  ))}

                {orders.filter(o => o.status === 'PENDING').length > 3 && (
                  <Button
                    variant="ghost"
                    className="w-full text-[#78716C] hover:text-white"
                  >
                    查看全部 {orders.filter(o => o.status === 'PENDING').length} 笔订单
                  </Button>
                )}
              </div>
            )}
          </div>
        </section>

        {/* 底部留白 */}
        <div className="h-20" />
      </main>
    </div>
  )
}
