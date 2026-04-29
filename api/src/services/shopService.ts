import { prisma } from '../config/database'
import { Errors } from '../middleware/errorHandler'

export interface CreateShopInput {
  userId: string
  name: string
  platform: 'TIKTOK' | 'SHOPEE' | 'LAZADA'
  platformShopId?: string
  accessToken?: string
  refreshToken?: string
}

export const shopService = {
  async createShop(input: CreateShopInput) {
    // Check if shop already exists for this user and platform
    const existingShop = await prisma.shop.findFirst({
      where: {
        userId: input.userId,
        platform: input.platform,
        platformShopId: input.platformShopId,
      },
    })

    if (existingShop) {
      throw Errors.Conflict('Shop already exists for this platform')
    }

    const shop = await prisma.shop.create({
      data: {
        userId: input.userId,
        name: input.name,
        platform: input.platform,
        platformShopId: input.platformShopId,
        accessToken: input.accessToken,
        refreshToken: input.refreshToken,
      },
    })

    return shop
  },

  async getUserShops(userId: string) {
    const shops = await prisma.shop.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    })
    return shops
  },

  async getShopById(shopId: string, userId: string) {
    const shop = await prisma.shop.findFirst({
      where: { id: shopId, userId },
    })

    if (!shop) {
      throw Errors.NotFound('Shop not found')
    }

    return shop
  },

  async updateShop(shopId: string, userId: string, data: Partial<CreateShopInput>) {
    const shop = await prisma.shop.findFirst({
      where: { id: shopId, userId },
    })

    if (!shop) {
      throw Errors.NotFound('Shop not found')
    }

    const updatedShop = await prisma.shop.update({
      where: { id: shopId },
      data: {
        name: data.name,
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
      },
    })

    return updatedShop
  },

  async deleteShop(shopId: string, userId: string) {
    const shop = await prisma.shop.findFirst({
      where: { id: shopId, userId },
    })

    if (!shop) {
      throw Errors.NotFound('Shop not found')
    }

    await prisma.shop.delete({
      where: { id: shopId },
    })

    return { success: true }
  },

  async validateShopAccess(shopId: string, userId: string) {
    const shop = await prisma.shop.findFirst({
      where: { id: shopId, userId },
    })

    if (!shop) {
      throw Errors.Forbidden('You do not have access to this shop')
    }

    return shop
  },
}
