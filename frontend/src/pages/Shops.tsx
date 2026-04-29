import { useState, useEffect } from 'react'
import { useShopStore, Shop } from '@/store/shopStore'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useToastStore } from '@/store/toastStore'
import {
  Store,
  Plus,
  Trash2,
  Edit2,
  CheckCircle,
  AlertCircle,
  ExternalLink,
} from 'lucide-react'

const platformConfigs: Record<string, { name: string; color: string; icon: string }> = {
  tiktok: { name: 'TikTok Shop', color: '#FF6B35', icon: 'TT' },
  shopify: { name: 'Shopify', color: '#22C55E', icon: 'SH' },
  amazon: { name: 'Amazon', color: '#3B82F6', icon: 'AM' },
  ebay: { name: 'eBay', color: '#A855F7', icon: 'EB' },
}

export function Shops() {
  const { addToast } = useToastStore()
  const { shops, currentShopId, setCurrentShop, addShop, updateShop, removeShop } = useShopStore()
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingShop, setEditingShop] = useState<Shop | null>(null)

  const [formData, setFormData] = useState<{
    name: string
    platform: 'tiktok' | 'shopify' | 'amazon' | 'ebay'
    apiKey: string
  }>({
    name: '',
    platform: 'tiktok',
    apiKey: '',
  })

  const handleAddShop = () => {
    if (!formData.name) {
      addToast({ type: 'warning', title: '请输入店铺名称', message: '店铺名称不能为空' })
      return
    }

    addShop({
      name: formData.name,
      platform: formData.platform,
      status: 'active',
      apiKey: formData.apiKey,
      settings: {
        autoPublish: false,
        defaultProfitMargin: 30,
        currency: 'USD',
      },
      stats: {
        totalOrders: 0,
        totalRevenue: 0,
        todayOrders: 0,
      },
    })

    addToast({ type: 'success', title: '店铺添加成功', message: `${formData.name} 已添加` })
    setShowAddForm(false)
    setFormData({ name: '', platform: 'tiktok', apiKey: '' })
  }

  const handleUpdateShop = () => {
    if (!editingShop) return

    updateShop(editingShop.id, {
      name: formData.name,
      platform: formData.platform,
      apiKey: formData.apiKey,
    })

    addToast({ type: 'success', title: '店铺更新成功', message: `${formData.name} 已更新` })
    setEditingShop(null)
    setFormData({ name: '', platform: 'tiktok', apiKey: '' })
  }

  const handleRemoveShop = (shop: Shop) => {
    if (confirm(`确定要删除店铺 "${shop.name}" 吗？此操作不可恢复。`)) {
      removeShop(shop.id)
      addToast({ type: 'success', title: '店铺已删除', message: `${shop.name} 已删除` })
    }
  }

  const startEdit = (shop: Shop) => {
    setEditingShop(shop)
    setFormData({
      name: shop.name,
      platform: shop.platform,
      apiKey: shop.apiKey || '',
    })
  }

  const getStatusBadge = (status: Shop['status']) => {
    switch (status) {
      case 'active':
        return <Badge variant="success" dot>正常</Badge>
      case 'paused':
        return <Badge variant="warning" dot>已暂停</Badge>
      case 'error':
        return <Badge variant="danger" dot>异常</Badge>
      default:
        return <Badge variant="default">未知</Badge>
    }
  }

  return (
    <div className="space-y-8">
      {/* 页面标题 */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-['Bebas_Neue'] text-4xl text-[#1C1917] tracking-wide">
            SHOPS
          </h2>
          <p className="font-mono text-xs uppercase tracking-wider text-[#78716C] mt-1">
            多店铺管理与配置
          </p>
        </div>
        <Button onClick={() => setShowAddForm(true)}>
          <Plus className="w-4 h-4 mr-2" />
          添加店铺
        </Button>
      </div>

      {/* 店铺概览 */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="border-l-4 border-l-[#FF6B35]">
          <CardContent className="p-4">
            <p className="font-mono text-xs uppercase tracking-wider text-[#78716C]">店铺总数</p>
            <p className="font-['Bebas_Neue'] text-3xl text-[#1C1917] mt-1">{shops.length}</p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-[#22C55E]">
          <CardContent className="p-4">
            <p className="font-mono text-xs uppercase tracking-wider text-[#78716C]">正常运营</p>
            <p className="font-['Bebas_Neue'] text-3xl text-[#22C55E] mt-1">
              {shops.filter((s) => s.status === 'active').length}
            </p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-[#3B82F6]">
          <CardContent className="p-4">
            <p className="font-mono text-xs uppercase tracking-wider text-[#78716C]">累计订单</p>
            <p className="font-['Bebas_Neue'] text-3xl text-[#1C1917] mt-1">
              {shops.reduce((sum, s) => sum + s.stats.totalOrders, 0)}
            </p>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-[#A855F7]">
          <CardContent className="p-4">
            <p className="font-mono text-xs uppercase tracking-wider text-[#78716C]">累计收入</p>
            <p className="font-['Bebas_Neue'] text-3xl text-[#1C1917] mt-1">
              ${shops.reduce((sum, s) => sum + s.stats.totalRevenue, 0).toFixed(0)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* 添加/编辑店铺表单 */}
      {(showAddForm || editingShop) && (
        <Card className="border-2 border-[#FF6B35]/30">
          <CardHeader>
            <CardTitle>{editingShop ? '编辑店铺' : '添加新店铺'}</CardTitle>
            <CardDescription>
              {editingShop ? '修改店铺配置信息' : '配置新的店铺连接'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>店铺名称</Label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="例如：TikTok Shop 美国店"
                />
              </div>
              <div className="space-y-2">
                <Label>平台类型</Label>
                <select
                  value={formData.platform}
                  onChange={(e) => setFormData({ ...formData, platform: e.target.value as any })}
                  className="w-full h-10 px-3 rounded-md border border-[#E7E5E4] bg-white font-mono text-sm"
                >
                  <option value="tiktok">TikTok Shop</option>
                  <option value="shopify">Shopify</option>
                  <option value="amazon">Amazon</option>
                  <option value="ebay">eBay</option>
                </select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>API Key / 授权密钥</Label>
              <Input
                type="password"
                value={formData.apiKey}
                onChange={(e) => setFormData({ ...formData, apiKey: e.target.value })}
                placeholder="输入平台 API Key"
              />
              <p className="font-mono text-xs text-[#A8A29E]">
                您的 API Key 将被安全加密存储
              </p>
            </div>
            <div className="flex gap-3 pt-4">
              <Button
                variant="secondary"
                onClick={() => {
                  setShowAddForm(false)
                  setEditingShop(null)
                }}
              >
                取消
              </Button>
              <Button onClick={editingShop ? handleUpdateShop : handleAddShop}>
                {editingShop ? '保存修改' : '添加店铺'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* 店铺列表 */}
      <Card dataLabel="店铺列表" className="border-2 border-[#E7E5E4]">
        <CardHeader>
          <CardTitle>我的店铺</CardTitle>
          <CardDescription>管理您的所有店铺连接</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {shops.map((shop) => {
              const platform = platformConfigs[shop.platform]
              const isCurrent = shop.id === currentShopId

              return (
                <div
                  key={shop.id}
                  className={`flex items-center justify-between p-4 rounded-lg border-2 transition-all ${
                    isCurrent
                      ? 'border-[#FF6B35] bg-[#FF6B35]/5'
                      : 'border-[#E7E5E4] hover:border-[#FF6B35]/50'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div
                      className="w-12 h-12 rounded-lg flex items-center justify-center font-mono font-bold text-white"
                      style={{ backgroundColor: platform.color }}
                    >
                      {platform.icon}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-mono text-sm font-semibold text-[#1C1917]">
                          {shop.name}
                        </h4>
                        {isCurrent && (
                          <Badge variant="success" className="text-[10px]">
                            当前
                          </Badge>
                        )}
                      </div>
                      <p className="font-sans text-xs text-[#78716C]">
                        {platform.name} · {getStatusBadge(shop.status)}
                      </p>
                      <p className="font-mono text-xs text-[#A8A29E] mt-1">
                        创建于 {new Date(shop.createdAt).toLocaleDateString('zh-CN')}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-6">
                    {/* 统计数据 */}
                    <div className="hidden md:flex items-center gap-6 text-right">
                      <div>
                        <p className="font-mono text-lg font-semibold text-[#1C1917]">
                          {shop.stats.totalOrders}
                        </p>
                        <p className="font-mono text-xs text-[#A8A29E]">订单</p>
                      </div>
                      <div>
                        <p className="font-mono text-lg font-semibold text-[#22C55E]">
                          ${shop.stats.totalRevenue.toFixed(0)}
                        </p>
                        <p className="font-mono text-xs text-[#A8A29E]">收入</p>
                      </div>
                    </div>

                    {/* 操作按钮 */}
                    <div className="flex items-center gap-2">
                      {!isCurrent && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setCurrentShop(shop.id)
                            addToast({
                              type: 'success',
                              title: '切换店铺',
                              message: `已切换到 ${shop.name}`,
                            })
                          }}
                        >
                          切换
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => startEdit(shop)}
                      >
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveShop(shop)}
                        className="text-[#EF4444] hover:text-[#EF4444] hover:bg-[#EF4444]/10"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              )
            })}

            {shops.length === 0 && (
              <div className="text-center py-12">
                <Store className="w-16 h-16 mx-auto text-[#E7E5E4] mb-4" />
                <p className="font-mono text-sm text-[#78716C] uppercase tracking-wider">
                  暂无店铺
                </p>
                <p className="font-sans text-sm text-[#A8A29E] mt-1">
                  点击右上角添加您的第一个店铺
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* 帮助提示 */}
      <Card className="bg-[#F5F5F4] border-[#E7E5E4]">
        <CardContent className="p-6">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 bg-[#FF6B35]/10 rounded-lg flex items-center justify-center flex-shrink-0">
              <AlertCircle className="w-5 h-5 text-[#FF6B35]" />
            </div>
            <div>
              <h4 className="font-mono text-sm font-semibold text-[#1C1917] mb-1">
                店铺管理说明
              </h4>
              <p className="font-sans text-sm text-[#78716C] leading-relaxed">
                您可以添加多个店铺并随时切换。当前选中的店铺会显示在右上角。
                订单、商品和数据统计都基于当前选中的店铺。
                支持 TikTok Shop、Shopify、Amazon 和 eBay 等平台。
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 底部条码装饰 */}
      <div className="barcode-stripe h-6 opacity-30" />
    </div>
  )
}
