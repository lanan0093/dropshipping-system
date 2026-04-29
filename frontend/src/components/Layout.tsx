import { useAuthStore } from "@/store/authStore"
import { useShopStore } from "@/store/shopStore"
import { Sidebar, SidebarLink } from "@/components/ui/navigation"
import { Button } from "@/components/ui/button"
import { ToastContainer } from "@/components/Toast"
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Store,
  BarChart3,
  LogOut,
  Truck,
  ChevronDown,
  Plus,
  Circle,
  Building2,
  TruckIcon,
  MessageCircle,
} from "lucide-react"
import { useLocation, Outlet, Link } from "react-router-dom"
import { useState, useRef, useEffect } from "react"

const menuItems = [
  { icon: <LayoutDashboard className="w-5 h-5" />, label: "数据概览", path: "/dashboard" },
  { icon: <Package className="w-5 h-5" />, label: "商品管理", path: "/products" },
  { icon: <ShoppingCart className="w-5 h-5" />, label: "订单管理", path: "/orders" },
  { icon: <Building2 className="w-5 h-5" />, label: "开店通", path: "/business-registration" },
  { icon: <TruckIcon className="w-5 h-5" />, label: "货无忧", path: "/purchase-orders" },
  { icon: <MessageCircle className="w-5 h-5" />, label: "智客服", path: "/customer-service" },
  { icon: <Store className="w-5 h-5" />, label: "店铺管理", path: "/shops" },
  { icon: <BarChart3 className="w-5 h-5" />, label: "数据统计", path: "/analytics" },
]

const platformColors: Record<string, string> = {
  tiktok: '#FF6B35',
  shopify: '#22C55E',
  amazon: '#3B82F6',
  ebay: '#A855F7',
}

const platformNames: Record<string, string> = {
  tiktok: 'TikTok Shop',
  shopify: 'Shopify',
  amazon: 'Amazon',
  ebay: 'eBay',
}

export function Layout() {
  const location = useLocation()
  const { logout, user } = useAuthStore()
  const { shops, currentShopId, setCurrentShop, getCurrentShop } = useShopStore()
  const currentShop = getCurrentShop()

  const [showShopDropdown, setShowShopDropdown] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // 点击外部关闭下拉菜单
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowShopDropdown(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleShopChange = (shopId: string) => {
    setCurrentShop(shopId)
    setShowShopDropdown(false)
  }

  return (
    <div className="min-h-screen bg-[#FAFAF9]">
      {/* Toast 通知 */}
      <ToastContainer />

      {/* 侧边栏 */}
      <Sidebar className="flex flex-col">
        {/* Logo 区域 */}
        <div className="flex items-center gap-3 px-6 py-6 border-b border-[#21262D]">
          <div className="w-10 h-10 bg-[#FF6B35] rounded-lg flex items-center justify-center">
            <Truck className="w-6 h-6 text-white" strokeWidth={1.5} />
          </div>
          <div>
            <h1 className="font-['Bebas_Neue'] text-xl text-[#FAFAF9] tracking-wide">
              DROPSHIP
            </h1>
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#A8A29E]">
              跨境物流系统
            </p>
          </div>
        </div>

        {/* 导航菜单 */}
        <nav className="flex-1 py-6 space-y-1">
          {menuItems.map((item) => (
            <SidebarLink
              key={item.path}
              as={Link}
              to={item.path}
              active={location.pathname === item.path}
              icon={item.icon}
            >
              {item.label}
            </SidebarLink>
          ))}
        </nav>

        {/* 用户信息区域 */}
        <div className="border-t border-[#21262D] p-4">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-[#21262D] rounded-lg flex items-center justify-center">
              <span className="font-mono text-sm font-semibold text-[#FF6B35]">
                {user?.name?.[0] || user?.email?.[0] || 'U'}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-mono text-sm text-[#FAFAF9] truncate">
                {user?.name || user?.email}
              </p>
              <p className="font-mono text-xs text-[#78716C] uppercase tracking-wider">
                卖家账户
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            className="w-full justify-start gap-2 font-mono text-xs uppercase tracking-wider text-[#A8A29E] hover:text-[#FF6B35] hover:bg-[#FF6B35]/10"
            onClick={logout}
          >
            <LogOut className="w-4 h-4" />
            退出登录
          </Button>
        </div>
      </Sidebar>

      {/* 主内容区域 */}
      <main className="ml-64 p-8 min-h-screen">
        {/* 顶部栏 */}
        <header className="flex items-center justify-between mb-8">
          <div>
            <h2 className="font-['Bebas_Neue'] text-3xl text-[#1C1917] tracking-wide">
              {menuItems.find(item => item.path === location.pathname)?.label || 'Dashboard'}
            </h2>
            <p className="font-mono text-xs uppercase tracking-wider text-[#78716C] mt-1">
              {new Date().toLocaleDateString('zh-CN', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                weekday: 'long'
              })}
            </p>
          </div>

          {/* 右上角操作区 */}
          <div className="flex items-center gap-4">
            {/* 店铺选择器 */}
            <div ref={dropdownRef} className="relative">
              <button
                onClick={() => setShowShopDropdown(!showShopDropdown)}
                className="flex items-center gap-2 px-4 py-2 bg-white border border-[#E7E5E4] rounded-lg hover:border-[#FF6B35] transition-colors"
              >
                <Store className="w-4 h-4 text-[#FF6B35]" />
                <span className="font-mono text-sm text-[#1C1917]">
                  {currentShop?.name || '选择店铺'}
                </span>
                <ChevronDown className={`w-4 h-4 text-[#A8A29E] transition-transform ${showShopDropdown ? 'rotate-180' : ''}`} />
              </button>

              {/* 店铺下拉菜单 */}
              {showShopDropdown && (
                <div className="absolute right-0 top-full mt-2 w-64 bg-white rounded-lg shadow-lg border border-[#E7E5E4] py-2 z-50">
                  {/* 当前店铺 */}
                  {currentShop && (
                    <div className="px-4 py-2 border-b border-[#E7E5E4] mb-2">
                      <p className="font-mono text-xs text-[#A8A29E] uppercase tracking-wider mb-1">
                        当前店铺
                      </p>
                      <div className="flex items-center gap-2">
                        <Circle
                          className="w-3 h-3 fill-current"
                          style={{ color: platformColors[currentShop.platform] || '#FF6B35' }}
                        />
                        <span className="font-mono text-sm font-semibold text-[#1C1917]">
                          {currentShop.name}
                        </span>
                      </div>
                      <p className="font-mono text-xs text-[#78716C] mt-1">
                        {platformNames[currentShop.platform]}
                      </p>
                    </div>
                  )}

                  {/* 店铺列表 */}
                  <div className="max-h-48 overflow-y-auto">
                    {shops
                      .filter((shop) => shop.id !== currentShopId)
                      .map((shop) => (
                        <button
                          key={shop.id}
                          onClick={() => handleShopChange(shop.id)}
                          className="w-full px-4 py-2 flex items-center gap-2 hover:bg-[#F5F5F4] transition-colors"
                        >
                          <Circle
                            className="w-3 h-3 fill-current"
                            style={{ color: platformColors[shop.platform] || '#FF6B35' }}
                          />
                          <div className="flex-1 text-left">
                            <p className="font-mono text-sm text-[#1C1917]">
                              {shop.name}
                            </p>
                            <p className="font-mono text-xs text-[#A8A29E]">
                              {platformNames[shop.platform]}
                            </p>
                          </div>
                          {shop.status === 'active' && (
                            <span className="w-2 h-2 bg-[#22C55E] rounded-full" />
                          )}
                        </button>
                      ))}
                  </div>

                  {/* 添加店铺 */}
                  <Link
                    to="/shops"
                    onClick={() => setShowShopDropdown(false)}
                    className="flex items-center gap-2 px-4 py-2 mt-2 border-t border-[#E7E5E4] text-[#FF6B35] hover:bg-[#FF6B35]/5 transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    <span className="font-mono text-sm">添加新店铺</span>
                  </Link>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* 页面内容 */}
        <Outlet />
      </main>
    </div>
  )
}
