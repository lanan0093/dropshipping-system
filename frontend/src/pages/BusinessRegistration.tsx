import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { useToastStore } from '@/store/toastStore'
import {
  useBusinessStore,
  BusinessType,
  BusinessApplication,
  BusinessProgress,
} from '@/store/businessStore'
import {
  Building2,
  FileText,
  CheckCircle,
  ChevronRight,
  Download,
  ChevronLeft,
  Trash2,
  Plus,
  Clock,
} from 'lucide-react'

const categoryOptions = [
  { value: 'clothing', label: '服装鞋帽', desc: '服装、鞋帽、箱包等' },
  { value: 'electronics', label: '数码电子', desc: '手机、电脑、配件等' },
  { value: 'home', label: '家居用品', desc: '家具、家纺、厨具等' },
  { value: 'beauty', label: '美妆个护', desc: '化妆品、护肤品等' },
  { value: 'toys', label: '母婴玩具', desc: '婴儿用品、玩具等' },
  { value: 'sports', label: '运动户外', desc: '运动装备、户外用品等' },
  { value: 'jewelry', label: '珠宝配饰', desc: '首饰、手表、配饰等' },
  { value: 'general', label: '百货综合', desc: '综合百货商品' },
]

const regionOptions = [
  { value: 'guangdong-shenzhen', label: '广东省 - 深圳市' },
  { value: 'guangdong-guangzhou', label: '广东省 - 广州市' },
  { value: 'zhejiang-hangzhou', label: '浙江省 - 杭州市' },
  { value: 'jiangsu-suzhou', label: '江苏省 - 苏州市' },
  { value: 'shanghai', label: '上海市' },
  { value: 'beijing', label: '北京市' },
  { value: 'fujian-xiamen', label: '福建省 - 厦门市' },
  { value: 'sichuan-chengdu', label: '四川省 - 成都市' },
]

const steps = [
  { key: 'questionnaire', label: '资质问卷', desc: '回答几个问题，获取专属建议' },
  { key: 'recommendation', label: '智能推荐', desc: '根据您的情况推荐方案' },
  { key: 'materials', label: '材料生成', desc: '下载所需申请材料' },
  { key: 'dashboard', label: '进度看板', desc: '跟踪申请进度' },
]

export function BusinessRegistration() {
  const { addToast } = useToastStore()
  const {
    applications,
    currentApplication,
    isLoading,
    createApplication,
    updateProgress,
    deleteApplication,
    setCurrentApplication,
    fetchApplications,
  } = useBusinessStore()

  const [currentStep, setCurrentStep] = useState(0)
  const [formData, setFormData] = useState({
    entityType: '' as BusinessType | '',
    region: '',
    category: '',
  })

  // 加载已有申请
  useEffect(() => {
    fetchApplications()
  }, [])

  // 如果有当前申请，跳转到对应步骤
  useEffect(() => {
    if (currentApplication) {
      const progress = currentApplication.progress
      if (progress.received) {
        setCurrentStep(3) // dashboard
      } else if (progress.materials) {
        setCurrentStep(2) // materials
      } else {
        setCurrentStep(1) // recommendation
      }
    }
  }, [currentApplication])

  const handleCreateApplication = async () => {
    if (!formData.entityType || !formData.region || !formData.category) {
      addToast({
        type: 'warning',
        title: '请完成所有问题',
        message: '需要全部回答才能生成建议',
      })
      return
    }

    const result = await createApplication({
      type: formData.entityType,
      region: formData.region,
      category: formData.category,
    })

    if (result) {
      addToast({
        type: 'success',
        title: '申请已创建',
        message: '材料已生成，请继续下一步',
      })
      setCurrentStep(1)
    } else {
      addToast({
        type: 'error',
        title: '创建失败',
        message: '请稍后重试',
      })
    }
  }

  const handleUpdateProgress = async (step: keyof BusinessProgress) => {
    if (!currentApplication) return
    await updateProgress(currentApplication.id, step)
    addToast({
      type: 'success',
      title: '进度已更新',
      message: `${getStepLabel(step)} 标记完成`,
    })
  }

  const handleDelete = async (id: string) => {
    if (confirm('确定要删除这个申请吗？')) {
      await deleteApplication(id)
      setCurrentStep(0)
      setCurrentApplication(null)
      addToast({
        type: 'success',
        title: '已删除',
        message: '申请已删除',
      })
    }
  }

  const getStepLabel = (step: string) => {
    const labels: Record<string, string> = {
      materials: '材料准备',
      submitted: '提交申请',
      approved: '审核通过',
      received: '领取执照',
    }
    return labels[step] || step
  }

  const getCategoryLabel = (value: string) => {
    return categoryOptions.find((opt) => opt.value === value)?.label || value
  }

  const getRegionLabel = (value: string) => {
    return regionOptions.find((opt) => opt.value === value)?.label || value
  }

  const getStatusBadge = (status: string) => {
    const styles: Record<string, string> = {
      draft: 'bg-gray-100 text-gray-600',
      preparing: 'bg-blue-100 text-blue-600',
      submitted: 'bg-yellow-100 text-yellow-600',
      approved: 'bg-green-100 text-green-600',
      rejected: 'bg-red-100 text-red-600',
      received: 'bg-green-100 text-green-600',
    }
    const labels: Record<string, string> = {
      draft: '草稿',
      preparing: '准备中',
      submitted: '已提交',
      approved: '已通过',
      rejected: '已拒绝',
      received: '已领取',
    }
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${styles[status] || styles.draft}`}>
        {labels[status] || status}
      </span>
    )
  }

  // 下载材料
  const downloadMaterial = (type: string, content: string, filename: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    addToast({
      type: 'success',
      title: '下载成功',
      message: `${filename} 已下载`,
    })
  }

  return (
    <div className="space-y-8">
      {/* 页面标题 */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-['Bebas_Neue'] text-4xl text-[#1C1917] tracking-wide">
            BUSINESS REGISTRATION
          </h2>
          <p className="font-mono text-xs uppercase tracking-wider text-[#78716C] mt-1">
            营业执照申请指南与材料生成
          </p>
        </div>
        {applications.length > 0 && currentStep === 0 && (
          <Button
            onClick={() => {
              setCurrentStep(0)
              setCurrentApplication(null)
              setFormData({ entityType: '', region: '', category: '' })
            }}
            className="bg-[#FF6B35] hover:bg-[#FF8C5A] text-white"
          >
            <Plus className="w-4 h-4 mr-2" />
            新建申请
          </Button>
        )}
      </div>

      {/* 步骤指示器 */}
      {currentStep > 0 && (
        <div className="flex items-center gap-2">
          {steps.map((step, idx) => (
            <div key={step.key} className="flex items-center flex-1">
              <div
                className={`
                  flex-1 p-3 rounded-lg border-2 transition-all
                  ${idx === currentStep
                    ? 'border-[#FF6B35] bg-[#FF6B35]/5'
                    : idx < currentStep
                      ? 'border-green-500 bg-green-50'
                      : 'border-gray-200 bg-gray-50'}
                `}
              >
                <div className="flex items-center gap-2">
                  <div
                    className={`
                      w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold
                      ${idx === currentStep
                        ? 'bg-[#FF6B35] text-white'
                        : idx < currentStep
                          ? 'bg-green-500 text-white'
                          : 'bg-gray-300 text-gray-600'}
                    `}
                  >
                    {idx < currentStep ? <CheckCircle className="w-3 h-3" /> : idx + 1}
                  </div>
                  <div>
                    <div className="font-medium text-sm">{step.label}</div>
                    <div className="text-xs text-gray-500 hidden sm:block">{step.desc}</div>
                  </div>
                </div>
              </div>
              {idx < steps.length - 1 && (
                <ChevronRight className="w-5 h-5 text-gray-300 mx-1" />
              )}
            </div>
          ))}
        </div>
      )}

      {/* 已有申请列表 */}
      {applications.length > 0 && currentStep === 0 && (
        <Card>
          <CardHeader>
            <CardTitle>我的申请</CardTitle>
            <CardDescription>管理您的营业执照申请</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {applications.map((app) => (
                <div
                  key={app.id}
                  className="flex items-center justify-between p-4 border-2 border-gray-100 rounded-lg hover:border-[#FF6B35]/50 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-[#FF6B35]/10 rounded-lg flex items-center justify-center">
                      <Building2 className="w-5 h-5 text-[#FF6B35]" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">
                          {app.type === 'INDIVIDUAL' ? '个体工商户' : '有限责任公司'}
                        </span>
                        {getStatusBadge(app.status)}
                      </div>
                      <div className="text-sm text-gray-500">
                        {getCategoryLabel(app.category)} · {getRegionLabel(app.region)}
                      </div>
                      <div className="text-xs text-gray-400 flex items-center gap-1 mt-1">
                        <Clock className="w-3 h-3" />
                        {new Date(app.createdAt).toLocaleDateString('zh-CN')}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentApplication(app)}
                    >
                      继续办理
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(app.id)}
                      className="text-red-500 hover:text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* 步骤内容 */}
      <Card className="border-2 border-gray-100">
        <CardContent className="p-6">
          {/* Step 0: 选择已有申请或新建 */}
          {currentStep === 0 && applications.length === 0 && (
            <div className="text-center py-12">
              <Building2 className="w-16 h-16 text-gray-200 mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2">开始您的营业执照申请</h3>
              <p className="text-gray-500 mb-6">只需几分钟，我们将为您生成专属申请材料</p>
              <Button
                onClick={() => setCurrentStep(1)}
                className="bg-[#FF6B35] hover:bg-[#FF8C5A] text-white px-8"
              >
                立即开始
                <ChevronRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          )}

          {/* Step 1: 资质问卷 */}
          {currentStep === 1 && !currentApplication && (
            <div className="space-y-8">
              <div className="text-center mb-8">
                <h3 className="text-2xl font-bold mb-2">资质问卷</h3>
                <p className="text-gray-500">回答几个问题，我们为您推荐最合适的执照类型</p>
              </div>

              {/* 经营主体类型 */}
              <div className="space-y-4">
                <label className="font-medium text-lg">1. 您打算以什么主体经营？</label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[
                    {
                      value: 'individual',
                      label: '个体工商户',
                      desc: '适合个人创业，手续简单，税负较低',
                    },
                    {
                      value: 'enterprise',
                      label: '有限责任公司',
                      desc: '适合团队经营，风险隔离，更易获得信任',
                    },
                  ].map((option) => (
                    <button
                      key={option.value}
                      onClick={() =>
                        setFormData({ ...formData, entityType: option.value as BusinessType })
                      }
                      className={`
                        p-6 rounded-xl border-2 text-left transition-all
                        ${formData.entityType === option.value
                          ? 'border-[#FF6B35] bg-[#FF6B35]/5'
                          : 'border-gray-200 hover:border-[#FF6B35]/50'}
                      `}
                    >
                      <div className="font-semibold text-lg mb-1">{option.label}</div>
                      <div className="text-gray-500 text-sm">{option.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* 注册地区 */}
              <div className="space-y-4">
                <label className="font-medium text-lg">2. 您希望在哪个地区注册？</label>
                <select
                  value={formData.region}
                  onChange={(e) => setFormData({ ...formData, region: e.target.value })}
                  className="w-full h-14 px-4 rounded-xl border-2 border-gray-200 bg-white text-base focus:border-[#FF6B35] focus:outline-none"
                >
                  <option value="">请选择省份/城市</option>
                  {regionOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* 经营类目 */}
              <div className="space-y-4">
                <label className="font-medium text-lg">3. 您打算经营什么类目？</label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {categoryOptions.map((option) => (
                    <button
                      key={option.value}
                      onClick={() => setFormData({ ...formData, category: option.value })}
                      className={`
                        p-4 rounded-xl border-2 text-center transition-all
                        ${formData.category === option.value
                          ? 'border-[#FF6B35] bg-[#FF6B35]/5'
                          : 'border-gray-200 hover:border-[#FF6B35]/50'}
                      `}
                    >
                      <div className="font-medium">{option.label}</div>
                      <div className="text-xs text-gray-500 mt-1">{option.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end pt-4">
                <Button
                  onClick={handleCreateApplication}
                  disabled={isLoading}
                  className="bg-[#FF6B35] hover:bg-[#FF8C5A] text-white px-8 h-12"
                >
                  {isLoading ? '生成中...' : '生成专属方案'}
                  <ChevronRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </div>
          )}

          {/* Step 2: 智能推荐 */}
          {currentStep === 1 && currentApplication && (
            <div className="space-y-6">
              <div className="flex items-center gap-4 mb-6">
                <Button variant="outline" size="sm" onClick={() => setCurrentStep(0)}>
                  <ChevronLeft className="w-4 h-4 mr-1" />
                  返回
                </Button>
                <h3 className="text-xl font-bold">智能推荐方案</h3>
              </div>

              {/* 推荐卡片 */}
              <div className="bg-gradient-to-br from-[#FF6B35]/10 to-[#FF8C5A]/5 rounded-2xl p-8 border-2 border-[#FF6B35]/20">
                <div className="flex items-start gap-6">
                  <div className="w-16 h-16 bg-[#FF6B35] rounded-2xl flex items-center justify-center flex-shrink-0">
                    <Building2 className="w-8 h-8 text-white" />
                  </div>
                  <div className="flex-1">
                    <h4 className="text-2xl font-bold mb-2">
                      {currentApplication.type === 'INDIVIDUAL' ? '个体工商户' : '有限责任公司'}
                    </h4>
                    <p className="text-gray-600 mb-4">
                      适合您的{getCategoryLabel(currentApplication.category)}类目经营
                    </p>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="bg-white/50 rounded-lg p-3">
                        <div className="text-xs text-gray-500">预计费用</div>
                        <div className="font-semibold">
                          ¥{currentApplication.type === 'INDIVIDUAL' ? '300-800' : '1000-3000'}
                        </div>
                      </div>
                      <div className="bg-white/50 rounded-lg p-3">
                        <div className="text-xs text-gray-500">办理周期</div>
                        <div className="font-semibold">
                          {currentApplication.type === 'INDIVIDUAL' ? '3-5个工作日' : '5-10个工作日'}
                        </div>
                      </div>
                      <div className="bg-white/50 rounded-lg p-3">
                        <div className="text-xs text-gray-500">注册地区</div>
                        <div className="font-semibold">{getRegionLabel(currentApplication.region)}</div>
                      </div>
                      <div className="bg-white/50 rounded-lg p-3">
                        <div className="text-xs text-gray-500">经营类目</div>
                        <div className="font-semibold">{getCategoryLabel(currentApplication.category)}</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <Button
                  onClick={() => setCurrentStep(2)}
                  className="bg-[#FF6B35] hover:bg-[#FF8C5A] text-white px-8"
                >
                  查看材料清单
                  <ChevronRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </div>
          )}

          {/* Step 3: 材料生成 */}
          {currentStep === 2 && currentApplication?.materials && (
            <div className="space-y-6">
              <div className="flex items-center gap-4 mb-6">
                <Button variant="outline" size="sm" onClick={() => setCurrentStep(1)}>
                  <ChevronLeft className="w-4 h-4 mr-1" />
                  返回
                </Button>
                <h3 className="text-xl font-bold">申请材料</h3>
              </div>

              {/* 经营范围 */}
              <div className="bg-gray-50 rounded-xl p-6">
                <h4 className="font-semibold mb-3 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-[#FF6B35]" />
                  建议经营范围
                </h4>
                <div className="bg-white rounded-lg p-4 font-mono text-sm text-gray-700">
                  {currentApplication.materials.businessScope}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3"
                  onClick={() =>
                    downloadMaterial(
                      'scope',
                      currentApplication.materials!.businessScope,
                      '经营范围.txt'
                    )
                  }
                >
                  <Download className="w-4 h-4 mr-2" />
                  下载
                </Button>
              </div>

              {/* 材料清单 */}
              <div className="space-y-3">
                <h4 className="font-semibold">所需材料清单</h4>
                {currentApplication.materials.items.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg"
                  >
                    <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>

              {/* 下载所有 */}
              <div className="bg-[#FF6B35]/5 rounded-xl p-6 border-2 border-[#FF6B35]/20">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-semibold mb-1">一键下载全部材料</h4>
                    <p className="text-sm text-gray-500">包含公司章程、申请表等模板文件</p>
                  </div>
                  <Button
                    onClick={() => {
                      const content = `【营业执照申请材料包】

申请类型：${currentApplication.type === 'INDIVIDUAL' ? '个体工商户' : '有限责任公司'}
注册地区：${getRegionLabel(currentApplication.region)}
经营类目：${getCategoryLabel(currentApplication.category)}

=== 经营范围 ===
${currentApplication.materials!.businessScope}

=== 所需材料清单 ===
${currentApplication.materials!.items.join('\n')}

=== 公司章程模板 ===
（此处为模板内容，请根据实际情况修改）

=== 办理流程 ===
1. 准备上述材料
2. 前往${getRegionLabel(currentApplication.region)}市场监督管理局
3. 提交申请
4. 等待审核（${currentApplication.type === 'INDIVIDUAL' ? '3-5个工作日' : '5-10个工作日'}）
5. 领取营业执照

生成时间：${new Date().toLocaleString('zh-CN')}
`
                      downloadMaterial('package', content, '营业执照申请材料包.txt')
                    }}
                    className="bg-[#FF6B35] hover:bg-[#FF8C5A] text-white"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    下载全部
                  </Button>
                </div>
              </div>

              <div className="flex justify-end">
                <Button
                  onClick={() => {
                    handleUpdateProgress('materials')
                    setCurrentStep(3)
                  }}
                  className="bg-[#FF6B35] hover:bg-[#FF8C5A] text-white px-8"
                >
                  材料已准备好，进入进度看板
                  <ChevronRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </div>
          )}

          {/* Step 4: 进度看板 */}
          {currentStep === 3 && currentApplication && (
            <div className="space-y-6">
              <div className="flex items-center gap-4 mb-6">
                <Button variant="outline" size="sm" onClick={() => setCurrentStep(2)}>
                  <ChevronLeft className="w-4 h-4 mr-1" />
                  返回
                </Button>
                <h3 className="text-xl font-bold">办理进度</h3>
                {getStatusBadge(currentApplication.status)}
              </div>

              <div className="space-y-4">
                {[
                  { key: 'materials', label: '材料准备', desc: '已生成所有必要材料' },
                  { key: 'submitted', label: '提交申请', desc: '前往市场监督管理局提交' },
                  { key: 'approved', label: '审核通过', desc: '等待工商审核' },
                  { key: 'received', label: '领取执照', desc: '领取营业执照正副本' },
                ].map((step, idx) => {
                  const isCompleted = currentApplication.progress[step.key as keyof BusinessProgress]
                  const isCurrent =
                    !isCompleted &&
                    idx > 0 &&
                    currentApplication.progress[
                      ['materials', 'submitted', 'approved', 'received'][idx - 1] as keyof BusinessProgress
                    ]

                  return (
                    <div
                      key={step.key}
                      className={`
                        flex items-start gap-4 p-6 rounded-xl border-2 transition-all
                        ${isCompleted
                          ? 'border-green-500 bg-green-50'
                          : isCurrent
                            ? 'border-[#FF6B35] bg-[#FF6B35]/5'
                            : 'border-gray-200 bg-gray-50'}
                      `}
                    >
                      <div
                        className={`
                          w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0
                          ${isCompleted
                            ? 'bg-green-500 text-white'
                            : isCurrent
                              ? 'bg-[#FF6B35] text-white'
                              : 'bg-gray-300 text-gray-600'}
                        `}
                      >
                        {isCompleted ? (
                          <CheckCircle className="w-5 h-5" />
                        ) : (
                          idx + 1
                        )}
                      </div>
                      <div className="flex-1">
                        <h4 className="font-semibold text-lg">{step.label}</h4>
                        <p className="text-gray-500">{step.desc}</p>
                      </div>
                      {!isCompleted && (
                        <Button
                          variant={isCurrent ? 'primary' : 'outline'}
                          size="sm"
                          onClick={() => handleUpdateProgress(step.key as keyof BusinessProgress)}
                        >
                          标记完成
                        </Button>
                      )}
                    </div>
                  )
                })}
              </div>

              {currentApplication.progress.received && (
                <div className="mt-8 p-8 bg-green-50 rounded-2xl text-center border-2 border-green-200">
                  <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
                  <h4 className="text-2xl font-bold text-green-700 mb-2">恭喜！营业执照申请完成</h4>
                  <p className="text-green-600 mb-6">您现在可以前往「店铺管理」绑定您的营业执照，开始经营</p>
                  <Button className="bg-green-500 hover:bg-green-600 text-white px-8">
                    前往绑定店铺
                    <ChevronRight className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 底部装饰 */}
      <div className="barcode-stripe h-6 opacity-30" />
    </div>
  )
}
