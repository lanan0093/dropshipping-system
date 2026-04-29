import { Router } from 'express'
import { PrismaClient } from '@prisma/client'
import { authenticateToken, AuthRequest } from '../middleware/auth'

const router = Router()
const prisma = new PrismaClient()

// 创建营业执照申请
router.post('/', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { type, region, category } = req.body
    const userId = req.user?.id

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' })
    }

    // 生成所需材料清单
    const materials = generateMaterials(type)

    // 生成经营范围建议
    const businessScope = generateBusinessScope(category)

    const application = await prisma.businessApplication.create({
      data: {
        userId,
        type: type === 'individual' ? 'INDIVIDUAL' : 'ENTERPRISE',
        region,
        category,
        materials: {
          items: materials,
          businessScope,
          generatedAt: new Date().toISOString(),
        },
        status: 'DRAFT',
        progress: {
          materials: true,
          submitted: false,
          approved: false,
          received: false,
        },
      },
    })

    res.json({
      success: true,
      data: application,
    })
  } catch (error: any) {
    console.error('Create business application error:', error)
    res.status(500).json({ error: error.message })
  }
})

// 获取用户的营业执照申请列表
router.get('/', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.id

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' })
    }

    const applications = await prisma.businessApplication.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    })

    res.json({
      success: true,
      data: applications,
    })
  } catch (error: any) {
    console.error('Get business applications error:', error)
    res.status(500).json({ error: error.message })
  }
})

// 获取单个申请详情
router.get('/:id', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params
    const userId = req.user?.id

    const application = await prisma.businessApplication.findFirst({
      where: { id, userId },
    })

    if (!application) {
      return res.status(404).json({ error: 'Application not found' })
    }

    res.json({
      success: true,
      data: application,
    })
  } catch (error: any) {
    console.error('Get business application error:', error)
    res.status(500).json({ error: error.message })
  }
})

// 更新申请进度
router.patch('/:id/progress', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params
    const { step, value } = req.body
    const userId = req.user?.id

    const application = await prisma.businessApplication.findFirst({
      where: { id, userId },
    })

    if (!application) {
      return res.status(404).json({ error: 'Application not found' })
    }

    const progress = application.progress as any
    progress[step] = value

    // 更新状态
    let status = application.status
    if (progress.received) {
      status = 'RECEIVED'
    } else if (progress.approved) {
      status = 'APPROVED'
    } else if (progress.submitted) {
      status = 'SUBMITTED'
    } else if (progress.materials) {
      status = 'PREPARING'
    }

    const updated = await prisma.businessApplication.update({
      where: { id },
      data: {
        progress,
        status,
      },
    })

    res.json({
      success: true,
      data: updated,
    })
  } catch (error: any) {
    console.error('Update business progress error:', error)
    res.status(500).json({ error: error.message })
  }
})

// 更新申请信息
router.patch('/:id', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params
    const { notes } = req.body
    const userId = req.user?.id

    const application = await prisma.businessApplication.findFirst({
      where: { id, userId },
    })

    if (!application) {
      return res.status(404).json({ error: 'Application not found' })
    }

    const updated = await prisma.businessApplication.update({
      where: { id },
      data: { notes },
    })

    res.json({
      success: true,
      data: updated,
    })
  } catch (error: any) {
    console.error('Update business application error:', error)
    res.status(500).json({ error: error.message })
  }
})

// 删除申请
router.delete('/:id', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params
    const userId = req.user?.id

    const application = await prisma.businessApplication.findFirst({
      where: { id, userId },
    })

    if (!application) {
      return res.status(404).json({ error: 'Application not found' })
    }

    await prisma.businessApplication.delete({
      where: { id },
    })

    res.json({
      success: true,
      message: 'Application deleted',
    })
  } catch (error: any) {
    console.error('Delete business application error:', error)
    res.status(500).json({ error: error.message })
  }
})

// 生成材料清单
function generateMaterials(type: string): string[] {
  if (type === 'individual') {
    return [
      '经营者身份证原件及复印件',
      '经营场所证明（租赁合同或房产证）',
      '《个体工商户开业登记申请书》',
      '1寸免冠照片2张',
    ]
  }
  return [
    '全体股东身份证原件及复印件',
    '公司章程（需全体股东签字）',
    '经营场所证明（租赁合同或房产证）',
    '《公司登记（备案）申请书》',
    '企业名称预先核准通知书',
  ]
}

// 生成经营范围
function generateBusinessScope(category: string): string {
  const scopes: Record<string, string> = {
    clothing: '服装服饰批发零售；鞋帽批发零售；针纺织品销售；服装辅料销售；互联网销售（除销售需要许可的商品）',
    electronics: '电子产品销售；数码产品销售；计算机软硬件及辅助设备批发零售；通讯设备销售；电子元器件批发零售；互联网销售',
    home: '家居用品销售；日用百货销售；家具销售；灯具销售；厨具卫具及日用杂品批发零售；互联网销售',
    beauty: '化妆品批发零售；个人卫生用品销售；美发饰品销售；日用化学产品销售；互联网销售（除销售需要许可的商品）',
    toys: '母婴用品销售；玩具销售；婴幼儿配方乳粉及其他婴幼儿配方食品销售；童车销售；互联网销售',
    sports: '体育用品及器材批发零售；户外用品销售；健身器材销售；运动防护用具销售；互联网销售',
    jewelry: '珠宝首饰批发零售；金银制品销售；工艺美术品及收藏品批发零售；钟表销售；互联网销售',
    general: '日用百货销售；日用品批发零售；互联网销售（除销售需要许可的商品）；国内贸易代理；货物进出口；技术进出口',
  }
  return scopes[category] || scopes.general
}

export default router
