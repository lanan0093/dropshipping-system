import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuthStore } from '@/store/authStore'
import { authApi } from '@/lib/api'
import { Truck, AlertTriangle, Check } from 'lucide-react'

export function Register() {
  const navigate = useNavigate()
  const { setAuth } = useAuthStore()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (formData.password !== formData.confirmPassword) {
      setError('两次输入的密码不一致')
      return
    }

    if (formData.password.length < 6) {
      setError('密码长度至少为 6 位')
      return
    }

    setLoading(true)
    setError('')

    try {
      const response = await authApi.register({
        name: formData.name,
        email: formData.email,
        password: formData.password,
      })
      const { user, token } = response.data
      setAuth(user, token)
      navigate('/dashboard')
    } catch (err: any) {
      setError(err.response?.data?.error || '注册失败')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0D1117] relative overflow-hidden">
      {/* 背景装饰 */}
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

      <div className="absolute top-20 right-20 w-48 h-48 bg-[#FF6B35]/5 rounded-full blur-3xl" />
      <div className="absolute bottom-20 left-20 w-32 h-32 bg-[#FF6B35]/10 rounded-full blur-3xl animate-pulse" />

      <div className="relative z-10 w-full max-w-md px-4">
        <div className="h-8 mb-6 overflow-hidden">
          <div className="barcode-stripe h-full w-full opacity-50" />
        </div>

        <Card className="bg-white border-0 shadow-2xl">
          <div className="h-2 bg-gradient-to-r from-[#FF6B35] via-[#E55A2B] to-[#FF6B35]" />

          <CardHeader className="space-y-6 pt-8">
            <div className="flex flex-col items-center">
              <div className="w-16 h-16 bg-[#0D1117] rounded-xl flex items-center justify-center mb-4 shadow-lg">
                <Truck className="w-8 h-8 text-[#FF6B35]" strokeWidth={1.5} />
              </div>
              <div className="text-center">
                <h1 className="font-['Bebas_Neue'] text-4xl text-[#0D1117] tracking-wider">
                  DROPSHIP
                </h1>
                <p className="font-mono text-xs uppercase tracking-[0.3em] text-[#78716C] mt-1">
                  创建新账户
                </p>
              </div>
            </div>
          </CardHeader>

          <form onSubmit={handleSubmit}>
            <CardContent className="space-y-5">
              {error && (
                <div className="flex items-center gap-2 p-3 bg-[#EF4444]/10 border border-[#EF4444]/20 rounded-lg">
                  <AlertTriangle className="w-4 h-4 text-[#EF4444]" />
                  <span className="font-mono text-xs text-[#EF4444]">{error}</span>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="name" className="text-[#57534E]">
                  姓名
                </Label>
                <Input
                  id="name"
                  placeholder="您的姓名"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="bg-[#FAFAF9] border-2 border-[#E7E5E4] focus:border-[#FF6B35]"
                />
              </div>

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
                  placeholder="至少 6 位字符"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  required
                  className="bg-[#FAFAF9] border-2 border-[#E7E5E4] focus:border-[#FF6B35]"
                />
                <p className="font-mono text-[10px] text-[#A8A29E] uppercase tracking-wider">
                  密码长度至少 6 位
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword" className="text-[#57534E]">
                  确认密码
                </Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  placeholder="再次输入密码"
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                  required
                  className="bg-[#FAFAF9] border-2 border-[#E7E5E4] focus:border-[#FF6B35]"
                />
              </div>

              {/* 服务条款 */}
              <div className="flex items-start gap-2">
                <input
                  type="checkbox"
                  id="terms"
                  required
                  className="w-4 h-4 mt-0.5 rounded border-[#E7E5E4] text-[#FF6B35] focus:ring-[#FF6B35]"
                />
                <Label htmlFor="terms" className="text-xs text-[#78716C] cursor-pointer leading-relaxed">
                  我已阅读并同意
                  <a href="#" className="text-[#FF6B35] hover:underline">服务条款</a>
                  和
                  <a href="#" className="text-[#FF6B35] hover:underline">隐私政策</a>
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
                    注册中...
                  </span>
                ) : (
                  '创建账户'
                )}
              </Button>

              <p className="text-center font-mono text-xs text-[#78716C]">
                已有账户？{' '}
                <Link to="/login" className="text-[#FF6B35] hover:text-[#E55A2B] transition-colors uppercase tracking-wider">
                  立即登录
                </Link>
              </p>
            </CardFooter>
          </form>
        </Card>

        <div className="h-6 mt-6 overflow-hidden">
          <div className="barcode-stripe h-full w-full opacity-30" />
        </div>

        <p className="text-center font-mono text-xs text-[#78716C] mt-6 uppercase tracking-wider">
          © 2024 DROPSHIP. ALL RIGHTS RESERVED.
        </p>
      </div>
    </div>
  )
}
