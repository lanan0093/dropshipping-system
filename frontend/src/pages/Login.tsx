import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuthStore } from '@/store/authStore'
import { useToastStore } from '@/store/toastStore'
import { ToastContainer } from '@/components/Toast'
import { authApi } from '@/lib/api'
import { Truck, Package, AlertTriangle } from 'lucide-react'

export function Login() {
  const navigate = useNavigate()
  const { setAuth } = useAuthStore()
  const { addToast } = useToastStore()
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const response = await authApi.login(formData)
      const { user, token } = response.data
      setAuth(user, token)
      addToast({
        type: 'success',
        title: '登录成功',
        message: `欢迎回来，${user.name || user.email}`,
      })
      navigate('/dashboard')
    } catch (err: any) {
      addToast({
        type: 'error',
        title: '登录失败',
        message: err.response?.data?.error || '请检查邮箱和密码',
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0D1117] relative overflow-hidden">
      {/* Toast 通知 */}
      <ToastContainer />

      {/* 背景装饰 - 物流网络 */}
      <div className="absolute inset-0 opacity-5">
        <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="grid" width="60" height="60" patternUnits="userSpaceOnUse">
              <path d="M 60 0 L 0 0 0 60" fill="none" stroke="#FF6B35" strokeWidth="0.5"/>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />
        </svg>
      </div>

      {/* 浮动装饰元素 */}
      <div className="absolute top-20 left-20 w-32 h-32 bg-[#FF6B35]/10 rounded-full blur-3xl animate-pulse" />
      <div className="absolute bottom-20 right-20 w-48 h-48 bg-[#FF6B35]/5 rounded-full blur-3xl" />

      <div className="relative z-10 w-full max-w-md px-4">
        {/* 条码装饰 - 顶部 */}
        <div className="h-8 mb-6 overflow-hidden">
          <div className="barcode-stripe h-full w-full opacity-50" />
        </div>

        <Card className="bg-white border-0 shadow-2xl">
          {/* 卡片顶部警示条纹 */}
          <div className="h-2 bg-gradient-to-r from-[#FF6B35] via-[#E55A2B] to-[#FF6B35]" />

          <CardHeader className="space-y-6 pt-8">
            {/* Logo 区域 */}
            <div className="flex flex-col items-center">
              <div className="w-16 h-16 bg-[#0D1117] rounded-xl flex items-center justify-center mb-4 shadow-lg">
                <Truck className="w-8 h-8 text-[#FF6B35]" strokeWidth={1.5} />
              </div>
              <div className="text-center">
                <h1 className="font-['Bebas_Neue'] text-4xl text-[#0D1117] tracking-wider">
                  DROPSHIP
                </h1>
                <p className="font-mono text-xs uppercase tracking-[0.3em] text-[#78716C] mt-1">
                  跨境电商无货源系统
                </p>
              </div>
            </div>
          </CardHeader>

          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-[#57534E]">
                  邮箱地址
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="your@email.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                  className="bg-[#FAFAF9] border-2 border-[#E7E5E4] focus:border-[#FF6B35]"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="text-[#57534E]">
                  密码
                </Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="******"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  required
                  className="bg-[#FAFAF9] border-2 border-[#E7E5E4] focus:border-[#FF6B35]"
                />
              </div>

              {/* 记住我 */}
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="remember"
                  className="w-4 h-4 rounded border-[#E7E5E4] text-[#FF6B35] focus:ring-[#FF6B35]"
                />
                <Label htmlFor="remember" className="text-xs text-[#78716C] cursor-pointer">
                  记住我
                </Label>
              </div>
            </CardContent>

            <CardFooter className="flex flex-col space-y-4 pb-8">
              <Button
                type="submit"
                className="w-full h-12 text-sm uppercase tracking-wider"
                disabled={loading}
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    登录中...
                  </span>
                ) : (
                  '登录系统'
                )}
              </Button>

              <div className="flex items-center justify-between text-sm">
                <Link
                  to="/register"
                  className="font-mono text-xs uppercase tracking-wider text-[#FF6B35] hover:text-[#E55A2B] transition-colors"
                >
                  创建账户
                </Link>
                <a
                  href="#"
                  className="font-mono text-xs text-[#78716C] hover:text-[#57534E] transition-colors"
                >
                  忘记密码？
                </a>
              </div>
            </CardFooter>
          </form>
        </Card>

        {/* 底部条码装饰 */}
        <div className="h-6 mt-6 overflow-hidden">
          <div className="barcode-stripe h-full w-full opacity-30" />
        </div>

        {/* 版权信息 */}
        <p className="text-center font-mono text-xs text-[#78716C] mt-6 uppercase tracking-wider">
          © 2024 DROPSHIP. ALL RIGHTS RESERVED.
        </p>
      </div>

      {/* 右侧装饰 - 包裹图标 */}
      <div className="fixed right-8 top-1/2 -translate-y-1/2 hidden xl:flex flex-col gap-4">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="w-12 h-12 bg-[#161B22] rounded-lg flex items-center justify-center border border-[#21262D]"
            style={{ animationDelay: `${i * 0.2}s` }}
          >
            <Package className="w-5 h-5 text-[#FF6B35]" strokeWidth={1.5} />
          </div>
        ))}
      </div>
    </div>
  )
}
