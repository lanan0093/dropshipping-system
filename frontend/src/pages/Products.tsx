import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { UrlInput, NumberInput } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Link2, Loader2, ExternalLink, Package, Image as ImageIcon, DollarSign, Languages, Sparkles } from 'lucide-react'
import { useToastStore } from '@/store/toastStore'
import { calculatePrice, calculateProfit, PricingEngine } from '@/lib/pricing'
import { translateProduct } from '@/lib/translation'
import { API_CONFIG, apiFetch } from '@/config/api'

export function Products() {
  const { addToast } = useToastStore()
  const [url, setUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [translating, setTranslating] = useState(false)
  const [crawledData, setCrawledData] = useState<any>(null)
  const [translatedData, setTranslatedData] = useState<any>(null)
  const [pricing, setPricing] = useState<any>(null)
  const [customPrice, setCustomPrice] = useState('')

const handleCrawl = async () => {
    if (!url) {
      addToast({
        type: 'warning',
        title: '请输入链接',
        message: '请粘贴 1688 商品链接',
      })
      return
    }

    setLoading(true)
    setCrawledData(null)
    setTranslatedData(null)
    setPricing(null)

    try {
      // Use API proxy instead of direct crawler
      const data = await apiFetch(API_CONFIG.CRAWLER.CRAWL, {
        method: 'POST',
        body: JSON.stringify({ url, platform: '1688' }),
      })

      if (data.success) {
        setCrawledData(data.data)
        addToast({
          type: 'success',
          title: '采集成功',
          message: `已采集到 "${data.data.title.substring(0, 20)}..."`,
        })

        // Auto pricing
        if (data.data.price) {
          const pricingResult = calculatePrice(parseFloat(data.data.price))
          setPricing(pricingResult)
          setCustomPrice(pricingResult.salePrice.toString())
        }

        // Auto translate
        await handleTranslate(data.data)
      } else {
        addToast({
          type: 'error',
          title: '采集失败',
          message: data.error || '请检查链接是否正确',
        })
      }
    } catch (error: any) {
      addToast({
        type: 'error',
        title: '采集失败',
        message: error.message || '网络错误，请重试',
      })
    } finally {
      setLoading(false)
    }
  }

  const handleTranslate = async (data: any) => {
    if (!data) return

    setTranslating(true)
    try {
      const translated = await translateProduct({
        title: data.title,
        description: data.description,
        variants: data.variants,
      })

      setTranslatedData(translated)
      addToast({
        type: 'success',
        title: '翻译完成',
        message: '商品信息已自动翻译成英文',
      })
    } catch (error) {
      addToast({
        type: 'warning',
        title: '翻译失败',
        message: '将使用原文',
      })
    } finally {
      setTranslating(false)
    }
  }

  const handlePriceChange = (value: string) => {
    setCustomPrice(value)
    const price = parseFloat(value)
    if (crawledData?.price && !isNaN(price)) {
      const profitResult = calculateProfit(price, parseFloat(crawledData.price))
      setPricing({
        ...pricing,
        salePrice: price,
        profit: profitResult.profit,
        profitMargin: profitResult.profitMargin,
        breakdown: {
          ...pricing?.breakdown,
          profit: profitResult.profit,
          platformFee: profitResult.platformFee,
        },
      })
    }
  }

  const handlePublish = async () => {
    if (!crawledData) return

    // Validate price
    const price = parseFloat(customPrice)
    const validation = PricingEngine.validatePrice(price, parseFloat(crawledData.price))

    if (!validation.valid) {
      addToast({
        type: 'warning',
        title: '定价不合理',
        message: validation.message,
      })
      return
    }

    addToast({
      type: 'info',
      title: '准备发布',
      message: '正在发布到 TikTok Shop...',
    })

    // TODO: 调用发布 API
  }

  const handleSaveDraft = () => {
    addToast({
      type: 'success',
      title: '已保存',
      message: '商品已保存为草稿',
    })
  }

  return (
    <div className="space-y-8">
      {/* 页面标题 */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-['Bebas_Neue'] text-4xl text-[#1C1917] tracking-wide">
            PRODUCTS
          </h2>
          <p className="font-mono text-xs uppercase tracking-wider text-[#78716C] mt-1">
            商品管理与发布
          </p>
        </div>
        <Badge variant="default" dot>
          128 件商品
        </Badge>
      </div>

      <Tabs defaultValue="crawl" className="space-y-6">
        <TabsList className="bg-[#F5F5F4] border-2 border-[#E7E5E4] p-1">
          <TabsTrigger
            value="crawl"
            className="font-mono text-xs uppercase tracking-wider data-[state=active]:bg-[#FF6B35] data-[state=active]:text-white data-[state=active]:shadow-none rounded-md px-6"
          >
            采集商品
          </TabsTrigger>
          <TabsTrigger
            value="list"
            className="font-mono text-xs uppercase tracking-wider data-[state=active]:bg-[#FF6B35] data-[state=active]:text-white data-[state=active]:shadow-none rounded-md px-6"
          >
            商品列表
          </TabsTrigger>
          <TabsTrigger
            value="published"
            className="font-mono text-xs uppercase tracking-wider data-[state=active]:bg-[#FF6B35] data-[state=active]:text-white data-[state=active]:shadow-none rounded-md px-6"
          >
            已发布
          </TabsTrigger>
        </TabsList>

        <TabsContent value="crawl" className="space-y-6">
          {/* 采集卡片 */}
          <Card dataLabel="采集工具" className="border-2 border-[#E7E5E4]">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Link2 className="w-5 h-5 text-[#FF6B35]" />
                一键采集
              </CardTitle>
              <CardDescription>
                粘贴 1688、淘宝或拼多多的商品链接，系统自动采集商品信息
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label className="text-[#57534E]">商品链接</Label>
                <div className="flex gap-3">
                  <div className="flex-1">
                    <UrlInput
                      placeholder="https://detail.1688.com/..."
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      className="h-12 bg-[#FAFAF9]"
                    />
                  </div>
                  <Button
                    onClick={handleCrawl}
                    disabled={loading || !url}
                    className="h-12 px-8"
                  >
                    {loading ? (
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    ) : (
                      <Link2 className="w-5 h-5 mr-2" />
                    )}
                    采集
                  </Button>
                </div>
                <p className="font-mono text-[10px] text-[#A8A29E] uppercase tracking-wider">
                  支持平台：1688、淘宝、拼多多
                </p>
              </div>

              {/* 支持的图标 */}
              <div className="flex items-center gap-4 pt-4 border-t border-[#E7E5E4]">
                <span className="font-mono text-xs text-[#78716C] uppercase tracking-wider">
                  支持平台：
                </span>
                <div className="flex gap-2">
                  {['1688', '淘宝', '拼多多'].map((platform) => (
                    <span
                      key={platform}
                      className="px-3 py-1 bg-[#F5F5F4] border border-[#E7E5E4] rounded font-mono text-xs text-[#57534E]"
                    >
                      {platform}
                    </span>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 采集结果展示 */}
          {crawledData && (
            <Card dataLabel="采集结果" className="border-2 border-[#22C55E]/30">
              <CardHeader>
                <CardTitle>商品信息</CardTitle>
                <CardDescription>请检查采集结果，确认无误后可编辑发布</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-6 md:grid-cols-2">
                  {/* 图片展示 */}
                  <div className="space-y-4">
                    {crawledData.images && crawledData.images.length > 0 ? (
                      <div className="space-y-3">
                        <div className="aspect-square bg-[#F5F5F4] rounded-lg overflow-hidden border-2 border-[#E7E5E4]">
                          <img
                            src={crawledData.images[0].url}
                            alt={crawledData.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="flex gap-2 overflow-x-auto pb-2">
                          {crawledData.images.slice(1, 5).map((img: any, idx: number) => (
                            <div
                              key={idx}
                              className="w-16 h-16 bg-[#F5F5F4] rounded-lg overflow-hidden border border-[#E7E5E4] flex-shrink-0"
                            >
                              <img
                                src={img.url}
                                alt=""
                                className="w-full h-full object-cover"
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="aspect-square bg-[#F5F5F4] rounded-lg flex items-center justify-center border-2 border-[#E7E5E4]">
                        <ImageIcon className="w-12 h-12 text-[#A8A29E]" />
                      </div>
                    )}
                  </div>

                  {/* 商品信息 */}
                  <div className="space-y-5">
                    {/* 标题 - 显示翻译 */}
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-mono text-lg font-semibold text-[#1C1917] leading-tight">
                          {crawledData.title || '未获取到标题'}
                        </h3>
                        {translatedData && (
                          <Badge variant="success" className="text-[10px]">
                            <Languages className="w-3 h-3 mr-1" />
                            已翻译
                          </Badge>
                        )}
                      </div>
                      {translatedData?.title && translatedData.title !== crawledData.title && (
                        <p className="font-sans text-sm text-[#3B82F6] mb-2">
                          {translatedData.title}
                        </p>
                      )}
                      <p className="font-sans text-sm text-[#78716C] line-clamp-3">
                        {translatedData?.description || crawledData.description || '暂无描述'}
                      </p>
                    </div>

                    {/* 定价区域 */}
                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-4 bg-[#F5F5F4] rounded-lg border border-[#E7E5E4]">
                        <div className="flex items-center gap-2 text-[#78716C] mb-1">
                          <DollarSign className="w-4 h-4" />
                          <span className="font-mono text-xs uppercase tracking-wider">成本价</span>
                        </div>
                        <p className="font-mono text-2xl font-semibold text-[#1C1917]">
                          ¥{crawledData.price || '0.00'}
                        </p>
                      </div>
                      <div className="p-4 bg-[#FF6B35]/10 rounded-lg border border-[#FF6B35]/20">
                        <div className="flex items-center gap-2 text-[#FF6B35] mb-1">
                          <Sparkles className="w-4 h-4" />
                          <span className="font-mono text-xs uppercase tracking-wider">建议售价</span>
                        </div>
                        <p className="font-mono text-2xl font-semibold text-[#FF6B35]">
                          ${pricing?.salePrice || (crawledData.price ? (crawledData.price * 1.5 / 7).toFixed(2) : '0.00')}
                        </p>
                      </div>
                    </div>

                    {/* 自定义定价 */}
                    {pricing && (
                      <div className="p-4 bg-[#F5F5F4] rounded-lg border border-[#E7E5E4]">
                        <div className="flex items-center justify-between mb-3">
                          <span className="font-mono text-xs uppercase tracking-wider text-[#78716C]">
                            自定义售价
                          </span>
                          <Badge variant={pricing.profitMargin > 20 ? 'success' : pricing.profitMargin > 10 ? 'warning' : 'danger'}>
                            {pricing.profitMargin}% 利润
                          </Badge>
                        </div>
                        <NumberInput
                          value={customPrice}
                          onChange={(e) => handlePriceChange(e.target.value)}
                          placeholder="输入售价"
                          className="bg-white"
                        />
                        {pricing && (
                          <div className="mt-3 pt-3 border-t border-[#E7E5E4] space-y-1">
                            <div className="flex justify-between text-xs">
                              <span className="text-[#78716C]">成本</span>
                              <span className="font-mono">${pricing.breakdown.cost}</span>
                            </div>
                            <div className="flex justify-between text-xs">
                              <span className="text-[#78716C]">运费</span>
                              <span className="font-mono">${pricing.breakdown.shipping}</span>
                            </div>
                            <div className="flex justify-between text-xs">
                              <span className="text-[#78716C]">平台费</span>
                              <span className="font-mono">${pricing.breakdown.platformFee}</span>
                            </div>
                            <div className="flex justify-between text-sm font-semibold pt-1 border-t border-[#E7E5E4]">
                              <span className="text-[#22C55E]">预估利润</span>
                              <span className="font-mono text-[#22C55E]">+${pricing.profit}</span>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* 库存 */}
                    <div className="flex items-center justify-between p-3 bg-[#F5F5F4] rounded-lg">
                      <div className="flex items-center gap-2">
                        <Package className="w-4 h-4 text-[#78716C]" />
                        <span className="font-mono text-xs text-[#78716C] uppercase tracking-wider">库存</span>
                      </div>
                      <span className="font-mono text-sm font-semibold text-[#1C1917]">
                        {crawledData.stock || '未知'}
                      </span>
                    </div>

                    {/* 规格列表 */}
                    {crawledData.variants && crawledData.variants.length > 0 && (
                      <div className="p-4 bg-[#F5F5F4] rounded-lg border border-[#E7E5E4]">
                        <h4 className="font-mono text-xs uppercase tracking-wider text-[#78716C] mb-2">
                          商品规格 ({crawledData.variants.length})
                        </h4>
                        <div className="space-y-1 max-h-24 overflow-y-auto">
                          {crawledData.variants.slice(0, 5).map((variant: any, idx: number) => (
                            <div key={idx} className="flex justify-between text-sm py-1">
                              <span className="text-[#57534E] truncate">
                                {translatedData?.variants?.[idx]?.nameEn || variant.name}
                              </span>
                              <span className="font-mono text-[#78716C]">¥{variant.price || crawledData.price}</span>
                            </div>
                          ))}
                          {crawledData.variants.length > 5 && (
                            <p className="text-xs text-[#A8A29E] text-center pt-1">
                              还有 {crawledData.variants.length - 5} 个规格...
                            </p>
                          )}
                        </div>
                      </div>
                    )}

                    {/* 操作按钮 */}
                    <div className="flex gap-3 pt-4 border-t border-[#E7E5E4]">
                      <Button
                        className="flex-1 h-11"
                        onClick={handlePublish}
                        disabled={translating}
                      >
                        {translating ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            处理中...
                          </>
                        ) : (
                          <>
                            <ExternalLink className="w-4 h-4 mr-2" />
                            发布到 TikTok
                          </>
                        )}
                      </Button>
                      <Button variant="secondary" className="h-11" onClick={handleSaveDraft}>
                        保存草稿
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="list">
          <Card dataLabel="商品仓库" className="border-2 border-[#E7E5E4]">
            <CardHeader>
              <CardTitle>商品列表</CardTitle>
              <CardDescription>管理您的所有商品</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12">
                <Package className="w-16 h-16 mx-auto text-[#E7E5E4] mb-4" />
                <p className="font-mono text-sm text-[#78716C] uppercase tracking-wider">
                  暂无商品数据
                </p>
                <p className="font-sans text-sm text-[#A8A29E] mt-1">
                  从左侧采集新商品开始
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="published">
          <Card dataLabel="已上架" className="border-2 border-[#E7E5E4]">
            <CardHeader>
              <CardTitle>已发布商品</CardTitle>
              <CardDescription>已发布到 TikTok Shop 的商品</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12">
                <ExternalLink className="w-16 h-16 mx-auto text-[#E7E5E4] mb-4" />
                <p className="font-mono text-sm text-[#78716C] uppercase tracking-wider">
                  暂无已发布商品
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
