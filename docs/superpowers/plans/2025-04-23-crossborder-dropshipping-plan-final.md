# 跨境电商无货源系统实施计划（续）

## Task 15: 商品管理页面（续）

- [ ] **Step 1: 创建商品采集页面**

`frontend/src/pages/Products.tsx`:
```typescript
import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Link2, Loader2 } from 'lucide-react'

export function Products() {
  const [url, setUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [crawledData, setCrawledData] = useState<any>(null)

  const handleCrawl = async () => {
    if (!url) return
    setLoading(true)
    try {
      // 调用爬虫服务
      const response = await fetch('http://localhost:8000/crawl', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, platform: '1688' }),
      })
      const data = await response.json()
      if (data.success) {
        setCrawledData(data.data)
      }
    } catch (error) {
      console.error('采集失败:', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">商品管理</h2>
      </div>

      <Tabs defaultValue="crawl" className="space-y-4">
        <TabsList>
          <TabsTrigger value="crawl">采集商品</TabsTrigger>
          <TabsTrigger value="list">商品列表</TabsTrigger>
          <TabsTrigger value="published">已发布</TabsTrigger>
        </TabsList>

        <TabsContent value="crawl" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>采集新商品</CardTitle>
              <CardDescription>
                粘贴 1688、淘宝或拼多多的商品链接，系统自动采集商品信息
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="url">商品链接</Label>
                <div className="flex gap-2">
                  <Input
                    id="url"
                    placeholder="https://detail.1688.com/..."
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    className="flex-1"
                  />
                  <Button onClick={handleCrawl} disabled={loading || !url}>
                    {loading ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Link2 className="h-4 w-4 mr-2" />
                    )}
                    采集
                  </Button>
                </div>
              </div>

              {crawledData && (
                <Card className="bg-muted">
                  <CardContent className="pt-6">
                    <div className="grid gap-4 md:grid-cols-2">
                      <div>
                        <h4 className="font-semibold mb-2">{crawledData.title}</h4>
                        <p className="text-sm text-muted-foreground">
                          价格: ¥{crawledData.price}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          库存: {crawledData.stock || '未知'}
                        </p>
                      </div>
                      {crawledData.images && crawledData.images.length > 0 && (
                        <div className="flex gap-2">
                          {crawledData.images.slice(0, 3).map((img: any, idx: number) => (
                            <img
                              key={idx}
                              src={img.url}
                              alt=""
                              className="w-20 h-20 object-cover rounded"
                            />
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="mt-4 flex gap-2">
                      <Button>编辑并发布</Button>
                      <Button variant="outline">保存草稿</Button>
                    </div>
                  </CardContent>
                </Card>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="list">
          <Card>
            <CardHeader>
              <CardTitle>商品列表</CardTitle>
              <CardDescription>管理您的所有商品</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">暂无商品数据</p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="published">
          <Card>
            <CardHeader>
              <CardTitle>已发布商品</CardTitle>
              <CardDescription>已发布到 TikTok Shop 的商品</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">暂无已发布商品</p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
```

- [ ] **Step 2: Commit 商品页面**

```bash
git add frontend/src/
git commit -m "feat: add product management page with crawl functionality"
```

---

## Task 16: 订单管理页面

**Files:**
- Create: `frontend/src/pages/Orders.tsx`

- [ ] **Step 1: 创建订单页面**

`frontend/src/pages/Orders.tsx`:
```typescript
import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ShoppingCart, ExternalLink } from 'lucide-react'

const orderStatuses = {
  PENDING: { label: '待处理', color: 'bg-yellow-500' },
  CONFIRMED: { label: '已确认', color: 'bg-blue-500' },
  PURCHASED: { label: '已采购', color: 'bg-purple-500' },
  SHIPPED: { label: '已发货', color: 'bg-green-500' },
  DELIVERED: { label: '已完成', color: 'bg-gray-500' },
  CANCELLED: { label: '已取消', color: 'bg-red-500' },
}

export function Orders() {
  const [orders] = useState<any[]>([])

  const handlePurchase = (order: any) => {
    // 打开货源链接进行采购
    window.open(order.product?.sourceUrl, '_blank')
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">订单管理</h2>
      </div>

      <Tabs defaultValue="all" className="space-y-4">
        <TabsList>
          <TabsTrigger value="all">全部订单</TabsTrigger>
          <TabsTrigger value="pending">待处理</TabsTrigger>
          <TabsTrigger value="processing">处理中</TabsTrigger>
          <TabsTrigger value="completed">已完成</TabsTrigger>
        </TabsList>

        <TabsContent value="all">
          <Card>
            <CardHeader>
              <CardTitle>订单列表</CardTitle>
              <CardDescription>查看和管理所有订单</CardDescription>
            </CardHeader>
            <CardContent>
              {orders.length === 0 ? (
                <div className="text-center py-8">
                  <ShoppingCart className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">暂无订单数据</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {orders.map((order) => (
                    <Card key={order.id} className="bg-muted">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium">订单 #{order.platformOrderId}</p>
                            <p className="text-sm text-muted-foreground">
                              {order.product?.title}
                            </p>
                            <div className="flex items-center gap-2 mt-2">
                              <Badge>{orderStatuses[order.status]?.label || order.status}</Badge>
                              <span className="text-sm text-muted-foreground">
                                利润: ¥{order.profit}
                              </span>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold">${order.totalAmount}</p>
                            <Button
                              size="sm"
                              variant="outline"
                              className="mt-2"
                              onClick={() => handlePurchase(order)}
                            >
                              <ExternalLink className="h-4 w-4 mr-1" />
                              去采购
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="pending">
          <Card>
            <CardHeader>
              <CardTitle>待处理订单</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">暂无待处理订单</p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
```

- [ ] **Step 2: Commit 订单页面**

```bash
git add frontend/src/
git commit -m "feat: add order management page"
```

---

## Task 17: 店铺管理页面

**Files:**
- Create: `frontend/src/pages/Shops.tsx`

- [ ] **Step 1: 创建店铺页面**

`frontend/src/pages/Shops.tsx`:
```typescript
import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Plus, Store, Trash2 } from 'lucide-react'
import { shopApi } from '@/lib/api'

export function Shops() {
  const [shops, setShops] = useState<any[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    loadShops()
  }, [])

  const loadShops = async () => {
    try {
      const response = await shopApi.getShops()
      setShops(response.data.shops || [])
    } catch (error) {
      console.error('加载店铺失败:', error)
    }
  }

  const handleAddTikTokShop = async () => {
    try {
      const response = await shopApi.getTikTokAuthUrl()
      if (response.data.url) {
        window.location.href = response.data.url
      }
    } catch (error) {
      console.error('获取授权链接失败:', error)
    }
  }

  const handleDeleteShop = async (shopId: string) => {
    try {
      await shopApi.deleteShop(shopId)
      loadShops()
    } catch (error) {
      console.error('删除店铺失败:', error)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">店铺管理</h2>
        <Button onClick={handleAddTikTokShop}>
          <Plus className="h-4 w-4 mr-2" />
          绑定 TikTok 店铺
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {shops.length === 0 ? (
          <Card className="col-span-full">
            <CardContent className="py-8 text-center">
              <Store className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground mb-4">还没有绑定店铺</p>
              <Button onClick={handleAddTikTokShop}>
                <Plus className="h-4 w-4 mr-2" />
                绑定 TikTok 店铺
              </Button>
            </CardContent>
          </Card>
        ) : (
          shops.map((shop) => (
            <Card key={shop.id}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Store className="h-5 w-5" />
                      {shop.name}
                    </CardTitle>
                    <CardDescription>{shop.platform}</CardDescription>
                  </div>
                  <Badge variant={shop.status === 'ACTIVE' ? 'default' : 'secondary'}>
                    {shop.status === 'ACTIVE' ? '正常' : '待授权'}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">
                  创建时间: {new Date(shop.createdAt).toLocaleDateString()}
                </p>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="flex-1">
                    查看详情
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => handleDeleteShop(shop.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Commit 店铺页面**

```bash
git add frontend/src/
git commit -m "feat: add shop management page with TikTok OAuth"
```

---

## Task 18: 更新路由配置

**Files:**
- Modify: `frontend/src/App.tsx`

- [ ] **Step 1: 更新 App.tsx 添加所有路由**

```typescript
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Login } from './pages/Login'
import { Register } from './pages/Register'
import { Dashboard } from './pages/Dashboard'
import { Products } from './pages/Products'
import { Orders } from './pages/Orders'
import { Shops } from './pages/Shops'
import { Layout } from './components/Layout'
import { useAuthStore } from './store/authStore'

const queryClient = new QueryClient()

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuthStore()
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" />
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/products" element={<Products />} />
            <Route path="/orders" element={<Orders />} />
            <Route path="/shops" element={<Shops />} />
          </Route>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  )
}

export default App
```

- [ ] **Step 2: 创建 Badge 组件**

`frontend/src/components/ui/badge.tsx`:
```typescript
import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-primary text-primary-foreground hover:bg-primary/80",
        secondary:
          "border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80",
        destructive:
          "border-transparent bg-destructive text-destructive-foreground hover:bg-destructive/80",
        outline: "text-foreground",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  )
}

export { Badge, badgeVariants }
```

- [ ] **Step 3: Commit 路由配置**

```bash
git add frontend/src/
git commit -m "feat: add complete routing with protected routes"
```

---

## Task 19: 完整系统测试

- [ ] **Step 1: 启动 Docker 服务**

```bash
# 在项目根目录
docker-compose up -d
```

Expected: 所有服务启动成功，可通过 `docker-compose ps` 查看状态

- [ ] **Step 2: 验证 API 健康检查**

```bash
curl http://localhost:4000/health
```

Expected: `{"status":"ok","timestamp":"..."}`

- [ ] **Step 3: 验证爬虫服务**

```bash
curl http://localhost:8000/health
```

Expected: `{"status":"ok","service":"crawler"}`

- [ ] **Step 4: 测试用户注册**

```bash
curl -X POST http://localhost:4000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"123456","name":"Test User"}'
```

Expected: 返回用户信息和 token

- [ ] **Step 5: 验证前端访问**

浏览器访问 http://localhost:3000

Expected: 看到登录页面

- [ ] **Step 6: Commit 测试完成**

```bash
git add .
git commit -m "test: verify complete system setup"
```

---

## 验收清单

### 功能验收
- [ ] 用户可正常注册、登录
- [ ] 可绑定 TikTok 店铺
- [ ] 可采集 1688 商品
- [ ] 商品列表可展示
- [ ] 订单列表可展示
- [ ] 多店铺数据隔离正确

### 技术验收
- [ ] Docker Compose 一键启动所有服务
- [ ] 前后端 API 通信正常
- [ ] 数据库连接正常
- [ ] 爬虫服务可访问
- [ ] 前端热重载正常

---

**实施计划文档完成！**  
设计文档：`/root/gg/docs/superpowers/specs/2025-04-23-crossborder-dropshipping-design.md`  
实施计划：`/root/gg/docs/superpowers/plans/2025-04-23-crossborder-dropshipping-plan-*.md`

**使用 frontend-design skill 进行 UI 组件设计和优化的说明：**
在 Task 12 中已使用 shadcn/ui 作为基础组件库，后续可以使用 frontend-design skill 进一步优化界面设计、配色方案、组件布局和交互细节。
