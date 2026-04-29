import { Router, Request, Response } from 'express'
import { shopService } from '../services/shopService'
import { authenticate, AuthRequest } from '../middleware/auth'
import { Errors, asyncHandler } from '../middleware/errorHandler'

const router = Router()

const TIKTOK_CONFIG = {
  appKey: process.env.TIKTOK_APP_KEY || '',
  appSecret: process.env.TIKTOK_APP_SECRET || '',
  redirectUri: process.env.TIKTOK_REDIRECT_URI || 'http://localhost:3000/callback/tiktok',
}

// Get TikTok auth URL
router.get(
  '/auth-url',
  authenticate,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { appKey, redirectUri } = TIKTOK_CONFIG

    if (!appKey) {
      throw Errors.BadRequest('TikTok app key not configured')
    }

    const params = new URLSearchParams({
      app_key: appKey,
      redirect_uri: redirectUri,
      state: req.user!.id,
    })

    const url = `https://open-api.tiktok.com/oauth/authorize?${params.toString()}`

    res.json({
      success: true,
      data: { url },
    })
  })
)

// TikTok OAuth callback
router.get(
  '/callback',
  asyncHandler(async (req: Request, res: Response) => {
    const { code, state: userId } = req.query

    if (!code || !userId) {
      throw Errors.BadRequest('Missing authorization code or state')
    }

    // Exchange code for token (mock for now)
    // In production, call TikTok API
    const tokenData = {
      access_token: 'mock_access_token',
      refresh_token: 'mock_refresh_token',
      expires_in: 86400,
    }

    // Mock shop info
    const shopInfo = {
      shop_name: 'My TikTok Shop',
      shop_id: 'mock_shop_id',
    }

    // Create shop
    const shop = await shopService.createShop({
      userId: userId as string,
      name: shopInfo.shop_name,
      platform: 'TIKTOK',
      platformShopId: shopInfo.shop_id,
      accessToken: tokenData.access_token,
      refreshToken: tokenData.refresh_token,
    })

    res.json({
      success: true,
      data: { shop },
    })
  })
)

// Refresh token
router.post(
  '/refresh/:shopId',
  authenticate,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const shop = await shopService.getShopById(req.params.shopId, req.user!.id)

    if (shop.platform !== 'TIKTOK') {
      throw Errors.BadRequest('Shop is not a TikTok shop')
    }

    // Mock refresh (in production, call TikTok API)
    const newToken = 'mock_new_token'

    await shopService.updateShop(shop.id, req.user!.id, {
      accessToken: newToken,
    })

    res.json({
      success: true,
      message: 'Token refreshed successfully',
    })
  })
)

export default router
