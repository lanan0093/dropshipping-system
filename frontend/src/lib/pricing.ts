// 智能定价工具

interface PricingInput {
  costPrice: number
  shippingCost?: number
  platformFee?: number
  targetProfit?: number
  exchangeRate?: number
}

interface PricingResult {
  salePrice: number
  profit: number
  profitMargin: number
  breakdown: {
    cost: number
    shipping: number
    platformFee: number
    profit: number
  }
}

export class PricingEngine {
  // 默认配置
  private static readonly DEFAULTS = {
    SHIPPING_COST: 5, // 默认运费 $5
    PLATFORM_FEE_RATE: 0.08, // 平台费率 8%
    TARGET_PROFIT_MARGIN: 0.3, // 目标利润率 30%
    EXCHANGE_RATE: 7.2, // 美元兑人民币汇率
    MIN_PROFIT: 2, // 最低利润 $2
  }

  /**
   * 智能定价 - 根据成本自动计算售价
   */
  static calculate(input: PricingInput): PricingResult {
    const {
      costPrice,
      shippingCost = this.DEFAULTS.SHIPPING_COST,
      platformFee = 0,
      targetProfit,
      exchangeRate = this.DEFAULTS.EXCHANGE_RATE,
    } = input

    // 将人民币成本转换为美元
    const costUSD = costPrice / exchangeRate

    // 计算目标利润
    const targetProfitUSD = targetProfit || costUSD * this.DEFAULTS.TARGET_PROFIT_MARGIN

    // 计算平台费（基于预估售价）
    // 售价 = (成本 + 运费 + 目标利润) / (1 - 平台费率)
    const estimatedSalePrice =
      (costUSD + shippingCost + targetProfitUSD) / (1 - this.DEFAULTS.PLATFORM_FEE_RATE)

    // 计算实际平台费
    const actualPlatformFee = estimatedSalePrice * this.DEFAULTS.PLATFORM_FEE_RATE

    // 计算实际利润
    const actualProfit = estimatedSalePrice - costUSD - shippingCost - actualPlatformFee

    // 确保最低利润
    let finalSalePrice = estimatedSalePrice
    if (actualProfit < this.DEFAULTS.MIN_PROFIT) {
      finalSalePrice =
        (costUSD + shippingCost + this.DEFAULTS.MIN_PROFIT) /
        (1 - this.DEFAULTS.PLATFORM_FEE_RATE)
    }

    const finalProfit =
      finalSalePrice - costUSD - shippingCost - finalSalePrice * this.DEFAULTS.PLATFORM_FEE_RATE

    return {
      salePrice: Math.ceil(finalSalePrice * 100) / 100, // 保留两位小数，向上取整
      profit: Math.floor(finalProfit * 100) / 100,
      profitMargin: Math.floor((finalProfit / finalSalePrice) * 10000) / 100,
      breakdown: {
        cost: Math.floor(costUSD * 100) / 100,
        shipping: shippingCost,
        platformFee: Math.floor(finalSalePrice * this.DEFAULTS.PLATFORM_FEE_RATE * 100) / 100,
        profit: Math.floor(finalProfit * 100) / 100,
      },
    }
  }

  /**
   * 批量定价
   */
  static calculateBatch(inputs: PricingInput[]): PricingResult[] {
    return inputs.map((input) => this.calculate(input))
  }

  /**
   * 利润计算
   */
  static calculateProfit(
    salePrice: number,
    costPrice: number,
    shippingCost: number = this.DEFAULTS.SHIPPING_COST,
    exchangeRate: number = this.DEFAULTS.EXCHANGE_RATE
  ): {
    profit: number
    profitMargin: number
    platformFee: number
  } {
    const costUSD = costPrice / exchangeRate
    const platformFee = salePrice * this.DEFAULTS.PLATFORM_FEE_RATE
    const profit = salePrice - costUSD - shippingCost - platformFee

    return {
      profit: Math.floor(profit * 100) / 100,
      profitMargin: Math.floor((profit / salePrice) * 10000) / 100,
      platformFee: Math.floor(platformFee * 100) / 100,
    }
  }

  /**
   * 验证定价是否合理
   */
  static validatePrice(
    salePrice: number,
    costPrice: number,
    minProfitMargin: number = 0.2
  ): {
    valid: boolean
    message: string
    profitMargin: number
  } {
    const result = this.calculateProfit(salePrice, costPrice)

    if (result.profitMargin < minProfitMargin * 100) {
      return {
        valid: false,
        message: `利润率过低 (${result.profitMargin}%)，建议售价至少 $${(
          (costPrice / 7.2) *
          (1 + minProfitMargin)
        ).toFixed(2)}`,
        profitMargin: result.profitMargin,
      }
    }

    if (result.profit < 0) {
      return {
        valid: false,
        message: '售价低于成本，将亏损',
        profitMargin: result.profitMargin,
      }
    }

    return {
      valid: true,
      message: '定价合理',
      profitMargin: result.profitMargin,
    }
  }
}

// 导出便捷函数
export const calculatePrice = (costPrice: number, exchangeRate?: number) =>
  PricingEngine.calculate({ costPrice, exchangeRate })

export const calculateProfit = (salePrice: number, costPrice: number) =>
  PricingEngine.calculateProfit(salePrice, costPrice)
