# 跨境电商无货源系统实施计划（续）

## Task 5: 店铺管理模块

**Files:**
- Create: `api/src/routes/shops.ts`
- Create: `api/src/services/shopService.ts`

- [ ] **Step 1: 创建店铺服务**

`api/src/services/shopService.ts`:
```typescript
import { prisma } from '../config/database';

export interface CreateShopInput {
  userId: string;
  name: string;
  platform: 'TIKTOK' | 'SHOPEE' | 'LAZADA';
  platformShopId?: string;
  accessToken?: string;
  refreshToken?: string;
}

export const shopService = {
  async createShop(input: CreateShopInput) {
    const shop = await prisma.shop.create({
      data: {
        userId: input.userId,
        name: input.name,
        platform: input.platform,
        platformShopId: input.platformShopId,
        accessToken: input.accessToken,
        refreshToken: input.refreshToken,
      },
    });
    return shop;
  },

  async getUserShops(userId: string) {
    const shops = await prisma.shop.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
    return shops;
  },

  async getShopById(shopId: string, userId: string) {
    const shop = await prisma.shop.findFirst({
      where: { id: shopId, userId },
    });
    return shop;
  },

  async updateShop(shopId: string, userId: string, data: Partial<CreateShopInput>) {
    const shop = await prisma.shop.updateMany({
      where: { id: shopId, userId },
      data,
    });
    return shop;
  },

  async deleteShop(shopId: string, userId: string) {
    await prisma.shop.deleteMany({
      where: { id: shopId, userId },
    });
    return { success: true };
  },
};
```

- [ ] **Step 2: 创建店铺路由**

`api/src/routes/shops.ts`:
```typescript
import { Router } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { shopService } from '../services/shopService';

const router = Router();

// 获取用户的所有店铺
router.get('/', authenticate, async (req: AuthRequest, res) => {
  try {
    const shops = await shopService.getUserShops(req.user!.id);
    res.json({ shops });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 获取单个店铺详情
router.get('/:id', authenticate, async (req: AuthRequest, res) => {
  try {
    const shop = await shopService.getShopById(req.params.id, req.user!.id);
    if (!shop) {
      return res.status(404).json({ error: 'Shop not found' });
    }
    res.json({ shop });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 创建店铺
router.post('/', authenticate, async (req: AuthRequest, res) => {
  try {
    const shop = await shopService.createShop({
      ...req.body,
      userId: req.user!.id,
    });
    res.status(201).json({ shop });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// 更新店铺
router.put('/:id', authenticate, async (req: AuthRequest, res) => {
  try {
    const shop = await shopService.updateShop(req.params.id, req.user!.id, req.body);
    res.json({ shop });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// 删除店铺
router.delete('/:id', authenticate, async (req: AuthRequest, res) => {
  try {
    await shopService.deleteShop(req.params.id, req.user!.id);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
```

- [ ] **Step 3: 更新 app.ts 注册店铺路由**

```typescript
import shopRoutes from './routes/shops';

// ... existing routes
app.use('/api/shops', shopRoutes);
```

- [ ] **Step 4: Commit 店铺模块**

```bash
git add api/src/
git commit -m "feat: add shop management module"
```

---

## Task 6: TikTok OAuth 授权集成

**Files:**
- Create: `api/src/routes/tiktok.ts`
- Create: `api/src/services/tiktokService.ts`

- [ ] **Step 1: 创建 TikTok 服务**

`api/src/services/tiktokService.ts`:
```typescript
import axios from 'axios';

const TIKTOK_API_BASE = 'https://open-api.tiktok.com';

export interface TikTokAuthConfig {
  appKey: string;
  appSecret: string;
  redirectUri: string;
}

export const tiktokService = {
  // 获取授权 URL
  getAuthUrl(config: TikTokAuthConfig, state?: string): string {
    const params = new URLSearchParams({
      app_key: config.appKey,
      redirect_uri: config.redirectUri,
      state: state || '',
    });
    return `${TIKTOK_API_BASE}/oauth/authorize?${params.toString()}`;
  },

  // 交换授权码获取访问令牌
  async exchangeCodeForToken(config: TikTokAuthConfig, code: string) {
    const response = await axios.post(`${TIKTOK_API_BASE}/oauth/token`, {
      app_key: config.appKey,
      app_secret: config.appSecret,
      grant_type: 'authorization_code',
      code,
    });
    return response.data;
  },

  // 刷新访问令牌
  async refreshToken(config: TikTokAuthConfig, refreshToken: string) {
    const response = await axios.post(`${TIKTOK_API_BASE}/oauth/token`, {
      app_key: config.appKey,
      app_secret: config.appSecret,
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
    });
    return response.data;
  },

  // 获取店铺信息
  async getShopInfo(accessToken: string) {
    const response = await axios.get(`${TIKTOK_API_BASE}/api/shop/info`, {
      headers: { 'Access-Token': accessToken },
    });
    return response.data;
  },

  // 发布商品到 TikTok Shop
  async createProduct(accessToken: string, productData: any) {
    const response = await axios.post(
      `${TIKTOK_API_BASE}/api/products`,
      productData,
      {
        headers: { 'Access-Token': accessToken },
      }
    );
    return response.data;
  },

  // 获取订单列表
  async getOrders(accessToken: string, params?: any) {
    const response = await axios.get(`${TIKTOK_API_BASE}/api/orders`, {
      headers: { 'Access-Token': accessToken },
      params,
    });
    return response.data;
  },

  // 更新订单物流信息
  async updateOrderShipping(accessToken: string, orderId: string, trackingData: any) {
    const response = await axios.post(
      `${TIKTOK_API_BASE}/api/orders/${orderId}/shipping`,
      trackingData,
      {
        headers: { 'Access-Token': accessToken },
      }
    );
    return response.data;
  },
};
```

- [ ] **Step 2: 创建 TikTok 授权路由**

`api/src/routes/tiktok.ts`:
```typescript
import { Router } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { tiktokService } from '../services/tiktokService';
import { shopService } from '../services/shopService';

const router = Router();

const TIKTOK_CONFIG = {
  appKey: process.env.TIKTOK_APP_KEY || '',
  appSecret: process.env.TIKTOK_APP_SECRET || '',
  redirectUri: process.env.TIKTOK_REDIRECT_URI || 'http://localhost:3000/callback/tiktok',
};

// 获取 TikTok 授权 URL
router.get('/auth-url', authenticate, (req: AuthRequest, res) => {
  const url = tiktokService.getAuthUrl(TIKTOK_CONFIG, req.user!.id);
  res.json({ url });
});

// TikTok OAuth 回调
router.get('/callback', async (req, res) => {
  try {
    const { code, state: userId } = req.query;

    if (!code || !userId) {
      return res.status(400).json({ error: 'Missing code or state' });
    }

    // 交换授权码获取令牌
    const tokenData = await tiktokService.exchangeCodeForToken(
      TIKTOK_CONFIG,
      code as string
    );

    // 获取店铺信息
    const shopInfo = await tiktokService.getShopInfo(tokenData.access_token);

    // 创建店铺记录
    const shop = await shopService.createShop({
      userId: userId as string,
      name: shopInfo.shop_name || 'TikTok Shop',
      platform: 'TIKTOK',
      platformShopId: shopInfo.shop_id,
      accessToken: tokenData.access_token,
      refreshToken: tokenData.refresh_token,
    });

    res.json({ success: true, shop });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 刷新店铺令牌
router.post('/refresh/:shopId', authenticate, async (req: AuthRequest, res) => {
  try {
    const shop = await shopService.getShopById(req.params.shopId, req.user!.id);
    if (!shop || shop.platform !== 'TIKTOK') {
      return res.status(404).json({ error: 'Shop not found' });
    }

    const tokenData = await tiktokService.refreshToken(
      TIKTOK_CONFIG,
      shop.refreshToken!
    );

    await shopService.updateShop(shop.id, req.user!.id, {
      accessToken: tokenData.access_token,
      refreshToken: tokenData.refresh_token,
    });

    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
```

- [ ] **Step 3: 更新 app.ts 注册 TikTok 路由**

```bash
npm install axios
```

```typescript
import tiktokRoutes from './routes/tiktok';

// ... existing routes
app.use('/api/tiktok', tiktokRoutes);
```

- [ ] **Step 4: Commit TikTok 集成**

```bash
git add api/package.json api/src/
git commit -m "feat: add TikTok OAuth integration"
```

---

## Task 7: 商品管理模块

**Files:**
- Create: `api/src/routes/products.ts`
- Create: `api/src/services/productService.ts`

- [ ] **Step 1: 创建商品服务**

`api/src/services/productService.ts`:
```typescript
import { prisma } from '../config/database';

export interface CreateProductInput {
  shopId: string;
  sourceUrl: string;
  sourcePlatform: 'ALIBABA1688' | 'TAobao' | 'PINDUODUO';
  title: string;
  description?: string;
  images: string[];
  costPrice: number;
  salePrice: number;
  currency?: string;
  variants?: {
    name: string;
    sku?: string;
    costPrice: number;
    salePrice: number;
    stock: number;
  }[];
}

export const productService = {
  async createProduct(input: CreateProductInput) {
    const product = await prisma.product.create({
      data: {
        shopId: input.shopId,
        sourceUrl: input.sourceUrl,
        sourcePlatform: input.sourcePlatform,
        title: input.title,
        description: input.description,
        images: input.images,
        costPrice: input.costPrice,
        salePrice: input.salePrice,
        currency: input.currency || 'USD',
        status: 'DRAFT',
        variants: input.variants ? {
          create: input.variants.map(v => ({
            name: v.name,
            sku: v.sku,
            costPrice: v.costPrice,
            salePrice: v.salePrice,
            stock: v.stock,
          })),
        } : undefined,
      },
      include: {
        variants: true,
      },
    });
    return product;
  },

  async getShopProducts(shopId: string, userId: string) {
    const products = await prisma.product.findMany({
      where: {
        shopId,
        shop: { userId },
      },
      include: {
        variants: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    return products;
  },

  async getProductById(productId: string, userId: string) {
    const product = await prisma.product.findFirst({
      where: {
        id: productId,
        shop: { userId },
      },
      include: {
        variants: true,
        shop: true,
      },
    });
    return product;
  },

  async updateProduct(productId: string, userId: string, data: Partial<CreateProductInput>) {
    const product = await prisma.product.updateMany({
      where: {
        id: productId,
        shop: { userId },
      },
      data: {
        title: data.title,
        description: data.description,
        images: data.images,
        costPrice: data.costPrice,
        salePrice: data.salePrice,
        currency: data.currency,
      },
    });
    return product;
  },

  async publishProduct(productId: string, userId: string, platformProductId: string) {
    const product = await prisma.product.updateMany({
      where: {
        id: productId,
        shop: { userId },
      },
      data: {
        status: 'PUBLISHED',
        platformProductId,
      },
    });
    return product;
  },

  async deleteProduct(productId: string, userId: string) {
    await prisma.product.deleteMany({
      where: {
        id: productId,
        shop: { userId },
      },
    });
    return { success: true };
  },
};
```

- [ ] **Step 2: 创建商品路由**

`api/src/routes/products.ts`:
```typescript
import { Router } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { productService } from '../services/productService';

const router = Router();

// 获取店铺商品列表
router.get('/shop/:shopId', authenticate, async (req: AuthRequest, res) => {
  try {
    const products = await productService.getShopProducts(
      req.params.shopId,
      req.user!.id
    );
    res.json({ products });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 获取单个商品详情
router.get('/:id', authenticate, async (req: AuthRequest, res) => {
  try {
    const product = await productService.getProductById(req.params.id, req.user!.id);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json({ product });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 创建商品
router.post('/', authenticate, async (req: AuthRequest, res) => {
  try {
    const product = await productService.createProduct(req.body);
    res.status(201).json({ product });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// 更新商品
router.put('/:id', authenticate, async (req: AuthRequest, res) => {
  try {
    const product = await productService.updateProduct(
      req.params.id,
      req.user!.id,
      req.body
    );
    res.json({ product });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// 发布商品到平台
router.post('/:id/publish', authenticate, async (req: AuthRequest, res) => {
  try {
    const { platformProductId } = req.body;
    const product = await productService.publishProduct(
      req.params.id,
      req.user!.id,
      platformProductId
    );
    res.json({ product });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// 删除商品
router.delete('/:id', authenticate, async (req: AuthRequest, res) => {
  try {
    await productService.deleteProduct(req.params.id, req.user!.id);
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
```

- [ ] **Step 3: 更新 app.ts 注册商品路由**

```typescript
import productRoutes from './routes/products';

// ... existing routes
app.use('/api/products', productRoutes);
```

- [ ] **Step 4: Commit 商品模块**

```bash
git add api/src/
git commit -m "feat: add product management module"
```

---

## Task 8: 订单管理模块

**Files:**
- Create: `api/src/routes/orders.ts`
- Create: `api/src/services/orderService.ts`

- [ ] **Step 1: 创建订单服务**

`api/src/services/orderService.ts`:
```typescript
import { prisma } from '../config/database';

export interface CreateOrderInput {
  shopId: string;
  platformOrderId: string;
  productId: string;
  variantId?: string;
  quantity: number;
  totalAmount: number;
  currency: string;
  costPrice: number;
  customerName?: string;
  customerEmail?: string;
  shippingAddress?: any;
}

export const orderService = {
  async createOrder(input: CreateOrderInput) {
    const profit = input.totalAmount - input.costPrice * input.quantity;

    const order = await prisma.order.create({
      data: {
        shopId: input.shopId,
        platformOrderId: input.platformOrderId,
        productId: input.productId,
        variantId: input.variantId,
        quantity: input.quantity,
        totalAmount: input.totalAmount,
        currency: input.currency,
        costPrice: input.costPrice,
        profit,
        status: 'PENDING',
        customerName: input.customerName,
        customerEmail: input.customerEmail,
        shippingAddress: input.shippingAddress,
      },
      include: {
        product: true,
        variant: true,
        shop: true,
      },
    });
    return order;
  },

  async getShopOrders(shopId: string, userId: string) {
    const orders = await prisma.order.findMany({
      where: {
        shopId,
        shop: { userId },
      },
      include: {
        product: true,
        variant: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    return orders;
  },

  async getOrderById(orderId: string, userId: string) {
    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        shop: { userId },
      },
      include: {
        product: true,
        variant: true,
        shop: true,
      },
    });
    return order;
  },

  async updateOrderStatus(orderId: string, userId: string, status: string) {
    const order = await prisma.order.updateMany({
      where: {
        id: orderId,
        shop: { userId },
      },
      data: { status },
    });
    return order;
  },

  async getOrderStats(shopId: string, userId: string) {
    const stats = await prisma.order.groupBy({
      by: ['status'],
      where: {
        shopId,
        shop: { userId },
      },
      _count: {
        status: true,
      },
      _sum: {
        totalAmount: true,
        profit: true,
      },
    });
    return stats;
  },
};
```

- [ ] **Step 2: 创建订单路由**

`api/src/routes/orders.ts`:
```typescript
import { Router } from 'express';
import { authenticate, AuthRequest } from '../middleware/auth';
import { orderService } from '../services/orderService';

const router = Router();

// 获取店铺订单列表
router.get('/shop/:shopId', authenticate, async (req: AuthRequest, res) => {
  try {
    const orders = await orderService.getShopOrders(
      req.params.shopId,
      req.user!.id
    );
    res.json({ orders });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 获取单个订单详情
router.get('/:id', authenticate, async (req: AuthRequest, res) => {
  try {
    const order = await orderService.getOrderById(req.params.id, req.user!.id);
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    res.json({ order });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// 创建订单
router.post('/', authenticate, async (req: AuthRequest, res) => {
  try {
    const order = await orderService.createOrder(req.body);
    res.status(201).json({ order });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// 更新订单状态
router.patch('/:id/status', authenticate, async (req: AuthRequest, res) => {
  try {
    const { status } = req.body;
    const order = await orderService.updateOrderStatus(
      req.params.id,
      req.user!.id,
      status
    );
    res.json({ order });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// 获取订单统计
router.get('/shop/:shopId/stats', authenticate, async (req: AuthRequest, res) => {
  try {
    const stats = await orderService.getOrderStats(
      req.params.shopId,
      req.user!.id
    );
    res.json({ stats });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
```

- [ ] **Step 3: 更新 app.ts 注册订单路由**

```typescript
import orderRoutes from './routes/orders';

// ... existing routes
app.use('/api/orders', orderRoutes);
```

- [ ] **Step 4: Commit 订单模块**

```bash
git add api/src/
git commit -m "feat: add order management module"
```

---

由于计划内容较长，我需要继续写入爬虫服务和前端部分。是否继续？
