import { useState, useEffect } from 'react'
import { useAuthStore } from '@/store/authStore'
import { Button } from '@/components/ui/button'
import {
  Truck,
  Package,
  ShoppingCart,
  BarChart3,
  ChevronRight,
  ChevronLeft,
  X,
  CheckCircle,
} from 'lucide-react'

interface OnboardingStep {
  id: string
  title: string
  description: string
  icon: React.ReactNode
  action?: string
}

const onboardingSteps: OnboardingStep[] = [
  {
    id: 'welcome',
    title: '欢迎使用 Dropship',
    description:
      '这是您的跨境电商一站式管理平台。我们将引导您完成基础设置，帮助您快速开始无货源电商之旅。',
    icon: <Truck className="w-8 h-8 text-[#FF6B35]" />,
  },
  {
    id: 'product',
    title: '采集商品',
    description:
      '从 1688、淘宝、拼多多等平台一键采集商品。系统自动翻译、定价，让您轻松发布到海外平台。',
    icon: <Package className="w-8 h-8 text-[#22C55E]" />,
    action: '前往商品管理',
  },
  {
    id: 'order',
    title: '订单管理',
    description:
      '实时同步各平台订单，自动计算每笔订单的毛利润。支持批量发货、物流跟踪。',
    icon: <ShoppingCart className="w-8 h-8 text-[#3B82F6]" />,
    action: '查看订单',
  },
  {
    id: 'analytics',
    title: '数据分析',
    description:
      '多维度数据报表，实时掌握店铺经营状况。热销商品、利润分析，助您做出明智决策。',
    icon: <BarChart3 className="w-8 h-8 text-[#A855F7]" />,
    action: '查看报表',
  },
]

export function Onboarding() {
  const { user } = useAuthStore()
  const [isOpen, setIsOpen] = useState(false)
  const [currentStep, setCurrentStep] = useState(0)
  const [isCompleted, setIsCompleted] = useState(false)

  useEffect(() => {
    // 检查是否是新用户（首次登录）
    const hasCompletedOnboarding = localStorage.getItem('onboarding-completed')
    const isNewUser = user && !hasCompletedOnboarding
    if (isNewUser) {
      // 延迟显示，等页面加载完成
      const timer = setTimeout(() => setIsOpen(true), 1000)
      return () => clearTimeout(timer)
    }
  }, [user])

  const handleNext = () => {
    if (currentStep < onboardingSteps.length - 1) {
      setCurrentStep((prev) => prev + 1)
    } else {
      completeOnboarding()
    }
  }

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep((prev) => prev - 1)
    }
  }

  const completeOnboarding = () => {
    localStorage.setItem('onboarding-completed', 'true')
    setIsCompleted(true)
    setTimeout(() => setIsOpen(false), 1500)
  }

  const skipOnboarding = () => {
    localStorage.setItem('onboarding-completed', 'true')
    setIsOpen(false)
  }

  if (!isOpen) return null

  const step = onboardingSteps[currentStep]
  const isLastStep = currentStep === onboardingSteps.length - 1

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="relative w-full max-w-lg mx-4 bg-white rounded-2xl shadow-2xl overflow-hidden">
        {/* 顶部装饰条 */}
        <div className="h-2 bg-gradient-to-r from-[#FF6B35] via-[#22C55E] to-[#3B82F6]" />

        {/* 关闭按钮 */}
        <button
          onClick={skipOnboarding}
          className="absolute top-4 right-4 p-2 text-[#A8A29E] hover:text-[#57534E] transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* 完成动画 */}
        {isCompleted ? (
          <div className="p-12 text-center animate-in fade-in zoom-in duration-300">
            <div className="w-20 h-20 mx-auto mb-6 bg-[#22C55E]/10 rounded-full flex items-center justify-center">
              <CheckCircle className="w-10 h-10 text-[#22C55E]" />
            </div>
            <h3 className="font-['Bebas_Neue'] text-3xl text-[#1C1917] tracking-wide mb-2">
              准备就绪
            </h3>
            <p className="font-sans text-[#78716C]">
              您已完成新手引导，开始您的跨境电商之旅吧！
            </p>
          </div>
        ) : (
          <div className="p-8">
            {/* 步骤指示器 */}
            <div className="flex justify-center gap-2 mb-8">
              {onboardingSteps.map((_, idx) => (
                <div
                  key={idx}
                  className={`w-2 h-2 rounded-full transition-all duration-300 ${
                    idx === currentStep
                      ? 'w-8 bg-[#FF6B35]'
                      : idx < currentStep
                      ? 'bg-[#22C55E]'
                      : 'bg-[#E7E5E4]'
                  }`}
                />
              ))}
            </div>

            {/* 内容 */}
            <div className="text-center mb-8">
              <div className="w-16 h-16 mx-auto mb-4 bg-[#F5F5F4] rounded-2xl flex items-center justify-center">
                {step.icon}
              </div>
              <h3 className="font-['Bebas_Neue'] text-2xl text-[#1C1917] tracking-wide mb-3">
                {step.title}
              </h3>
              <p className="font-sans text-[#78716C] leading-relaxed">
                {step.description}
              </p>
            </div>

            {/* 操作按钮 */}
            <div className="flex gap-3">
              {currentStep > 0 && (
                <Button
                  variant="secondary"
                  onClick={handlePrev}
                  className="flex-1"
                >
                  <ChevronLeft className="w-4 h-4 mr-2" />
                  上一步
                </Button>
              )}
              <Button
                onClick={handleNext}
                className="flex-1 bg-[#FF6B35] hover:bg-[#FF6B35]/90"
              >
                {isLastStep ? (
                  <>开始使用</>
                ) : (
                  <>
                    下一步
                    <ChevronRight className="w-4 h-4 ml-2" />
                  </>
                )}
              </Button>
            </div>

            {/* 跳过链接 */}
            <button
              onClick={skipOnboarding}
              className="w-full mt-4 text-center font-mono text-xs text-[#A8A29E] hover:text-[#78716C] transition-colors"
            >
              跳过引导
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
