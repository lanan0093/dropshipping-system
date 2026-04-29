import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { useToastStore } from '@/store/toastStore'
import { useShopStore } from '@/store/shopStore'
import { useTikTokShopStore } from '@/store/tiktokShopStore'
import {
  ExternalLink,
  RefreshCw,
  CheckCircle,
  AlertCircle,
  Unlink,
  Link2,
} from 'lucide-react'

const TikTokIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-8 h-8">
    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"/>
  </svg>
)

export function TikTokShopConnect() {
  const { addToast } = useToastStore()
  const { currentShopId, shops } = useShopStore()
  const { isConnected, isConnecting, getAuthUrl, refreshToken } = useTikTokShopStore()

  const [showConnectModal, setShowConnectModal] = useState(false)
  const [authUrl, setAuthUrl] = useState<string | null>(null)

  const currentShop = shops.find((s) => s.id === currentShopId)

  const handleConnect = async () => {
    if (!currentShopId) {
      addToast({ type: 'warning', title: '请先选择店铺', message: '' })
      return
    }

    const url = await getAuthUrl(currentShopId)
    if (url) {
      setAuthUrl(url)
      setShowConnectModal(true)

      // 打开授权窗口
      window.open(url, 'tiktok_auth', 'width=600,height=700')

      addToast({
        type: 'info',
        title: '请在弹出窗口完成授权',
        message: '完成后系统将自动同步订单',
      })
    } else {
      addToast({ type: 'error', title: '获取授权链接失败', message: '' })
    }
  }

  const handleRefresh = async () => {
    if (!currentShopId) return

    const success = await refreshToken(currentShopId)
    if (success) {
      addToast({ type: 'success', title: '令牌已刷新', message: '' })
    } else {
      addToast({ type: 'error', title: '令牌刷新失败', message: '' })
    }
  }

  // 检查店铺是否已连接 TikTok
  const isShopConnected = currentShop?.platform === 'tiktok' && currentShop?.accessToken !== undefined

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <TikTokIcon />
          <div>
            <CardTitle>TikTok Shop</CardTitle>
            <CardDescription>连接 TikTok Shop 账号</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {!currentShop ? (
          <div className="text-center py-8">
            <AlertCircle className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">请先选择一个 TikTok Shop 店铺</p>
          </div>
        ) : currentShop.platform !== 'tiktok' ? (
          <div className="text-center py-8">
            <AlertCircle className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">当前店铺不是 TikTok Shop</p>
          </div>
        ) : isShopConnected ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-4 bg-green-50 rounded-lg">
              <CheckCircle className="w-5 h-5 text-green-500" />
              <div>
                <p className="font-medium">已连接</p>
                <p className="text-sm text-gray-500">
                  店铺：{currentShop.name}
                </p>
              </div>
            </div>

            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={handleRefresh}
                className="flex-1"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                刷新令牌
              </Button>
              <Button variant="outline" className="flex-1 text-red-500">
                <Unlink className="w-4 h-4 mr-2" />
                断开连接
              </Button>
            </div>

            <div className="text-sm text-gray-500">
              <p>连接后可自动同步：</p>
              <ul className="mt-2 space-y-1 text-gray-400">
                <li>• 商品发布到 TikTok Shop</li>
                <li>• 实时订单同步</li>
                <li>• 物流信息自动回填</li>
                <li>• 买家消息接入</li>
              </ul>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-3 p-4 bg-yellow-50 rounded-lg">
              <AlertCircle className="w-5 h-5 text-yellow-500" />
              <div>
                <p className="font-medium">未连接</p>
                <p className="text-sm text-gray-500">
                  授权后可自动同步订单和消息
                </p>
              </div>
            </div>

            <Button
              onClick={handleConnect}
              disabled={isConnecting}
              className="w-full bg-[#FF6B35] hover:bg-[#FF8C5A] text-white"
            >
              {isConnecting ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  连接中...
                </>
              ) : (
                <>
                  <Link2 className="w-4 h-4 mr-2" />
                  连接 TikTok Shop
                </>
              )}
            </Button>

            <p className="text-xs text-gray-400 text-center">
              点击后将跳转到 TikTok 授权页面
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
