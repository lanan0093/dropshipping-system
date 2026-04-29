import { prisma } from '../config/database'
import { Errors } from '../middleware/errorHandler'

export interface CreateProductInput {
  shopId: string
  sourceUrl: string
  sourcePlatform: 'ALIBABA1688' | 'TAOBAO' | 'PINDUODUO'
  title: string
  titleEn?: string
  description?: string
  descriptionEn?: string
  images: string[]
  costPrice: number
  salePrice: number
  currency?: string
  variants?: {
    name: string
    nameEn?: string
    sku?: string
    costPrice: number
    salePrice: number
    stock: number
  }[]
}

export const productService = {
  async createProduct(input: CreateProductInput, userId: string) {
    // Validate shop access
    const shop = await prisma.shop.findFirst({
      where: { id: input.shopId, userId },
    })

    if (!shop) {
      throw Errors.NotFound('Shop not found')
    }

    // Create product
    const product = await prisma.product.create({
      data: {
        shopId: input.shopId,
        sourceUrl: input.sourceUrl,
        sourcePlatform: input.sourcePlatform,
        title: input.title,
        titleEn: input.titleEn,
        description: input.description,
        descriptionEn: input.descriptionEn,
        images: input.images,
        costPrice: input.costPrice,
        salePrice: input.salePrice,
        currency: input.currency || 'USD',
        status: 'DRAFT',
        variants: input.variants
          ? {
              create: input.variants.map((v) => ({
                name: v.name,
                nameEn: v.nameEn,
                sku: v.sku,
                costPrice: v.costPrice,
                salePrice: v.salePrice,
                stock: v.stock,
              })),
            }
          : undefined,
      },
      include: {
        variants: true,
      },
    })

    return product
  },

  async getShopProducts(shopId: string, userId: string) {
    // Validate shop access
    await prisma.shop.findFirstOrThrow({
      where: { id: shopId, userId },
    })

    const products = await prisma.product.findMany({
      where: { shopId },
      include: { variants: true },
      orderBy: { createdAt: 'desc' },
    })

    return products
  },

  async getProductById(productId: string, userId: string) {
    const product = await prisma.product.findFirst({
      where: { id: productId },
      include: { variants: true, shop: true },
    })

    if (!product) {
      throw Errors.NotFound('Product not found')
    }

    // Validate user has access to this product's shop
    if (product.shop.userId !== userId) {
      throw Errors.Forbidden('You do not have access to this product')
    }

    return product
  },

  async updateProduct(
    productId: string,
    userId: string,
    data: Partial<CreateProductInput>
  ) {
    const product = await this.getProductById(productId, userId)

    const updatedProduct = await prisma.product.update({
      where: { id: productId },
      data: {
        title: data.title,
        titleEn: data.titleEn,
        description: data.description,
        descriptionEn: data.descriptionEn,
        images: data.images,
        costPrice: data.costPrice,
        salePrice: data.salePrice,
        currency: data.currency,
      },
      include: { variants: true },
    })

    return updatedProduct
  },

  async publishProduct(productId: string, userId: string, platformProductId: string) {
    const product = await this.getProductById(productId, userId)

    const updatedProduct = await prisma.product.update({
      where: { id: productId },
      data: {
        status: 'PUBLISHED',
        platformProductId,
      },
      include: { variants: true },
    })

    return updatedProduct
  },

  async deleteProduct(productId: string, userId: string) {
    await this.getProductById(productId, userId)

    await prisma.product.delete({
      where: { id: productId },
    })

    return { success: true }
  },
}
