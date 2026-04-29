# 跨境电商无货源系统实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 构建 MVP 版本的跨境电商无货源系统，包含用户认证、TikTok 店铺授权、1688 商品采集、商品发布和订单同步功能。

**Architecture:** 微服务架构 - React 前端 + Node.js API + Python 爬虫 + PostgreSQL 数据库 + Redis 队列。前端使用 frontend-design skill 进行 UI 设计和组件选型。

**Tech Stack:** React + TypeScript + TailwindCSS + shadcn/ui | Node.js + Express + Prisma | Python + Playwright | PostgreSQL + Redis | Docker

---

## 文件结构规划

```
/root/gg/
├── frontend/                    # React 前端应用
│   ├── src/
│   │   ├── components/         # 通用组件
│   │   │   ├── ui/             # shadcn/ui 组件
│   │   │   └── common/         # 业务组件
│   │   ├── pages/              # 页面组件
│   │   │   ├── Login.tsx
│   │   │   ├── Dashboard.tsx
│   │   │   ├── Products.tsx
│   │   │   ├── Orders.tsx
│   │   │   └── Shops.tsx
│   │   ├── hooks/              # 自定义 Hooks
│   │   ├── lib/                # 工具函数
│   │   ├── types/              # TypeScript 类型
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── public/
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   ├── tsconfig.json
│   └── vite.config.ts
│
├── api/                         # Node.js API 服务
│   ├── src/
│   │   ├── config/             # 配置文件
│   │   │   └── database.ts
│   │   ├── middleware/         # 中间件
│   │   │   ├── auth.ts
│   │   │   └── errorHandler.ts
│   │   ├── routes/             # 路由
│   │   │   ├── auth.ts
│   │   │   ├── users.ts
│   │   │   ├── shops.ts
│   │   │   ├── products.ts
│   │   │   └── orders.ts
│   │   ├── services/           # 业务逻辑
│   │   │   ├── authService.ts
│   │   │   ├── shopService.ts
│   │   │   ├── productService.ts
│   │   │   └── orderService.ts
│   │   ├── utils/              # 工具函数
│   │   ├── prisma/             # Prisma 配置
│   │   │   ├── schema.prisma
│   │   │   └── migrations/
│   │   ├── app.ts
│   │   └── server.ts
│   ├── tests/                  # 测试文件
│   ├── package.json
│   ├── tsconfig.json
│   └── Dockerfile
│
├── crawler/                     # Python 爬虫服务
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py             # FastAPI 入口
│   │   ├── config.py
│   │   ├── services/           # 爬虫服务
│   │   │   ├── __init__.py
│   │   │   ├── crawler1688.py
│   │   │   └── crawlerBase.py
│   │   ├── models/             # 数据模型
│   │   │   └── product.py
│   │   └── utils/              # 工具函数
│   │       └── browser.py
│   ├── requirements.txt
│   └── Dockerfile
│
├── docker-compose.yml           # Docker Compose 配置
└── README.md
```

---

## Task 1: 项目初始化和 Docker 配置

**Files:**
- Create: `docker-compose.yml`
- Create: `README.md`

- [ ] **Step 1: 创建根目录 docker-compose.yml**

```yaml
version: '3.8'

services:
  postgres:
    image: postgres:15-alpine
    environment:
      POSTGRES_USER: dropshipping
      POSTGRES_PASSWORD: dropshipping123
      POSTGRES_DB: dropshipping
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U dropshipping"]
      interval: 10s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 5

  api:
    build: ./api
    environment:
      NODE_ENV: development
      DATABASE_URL: postgresql://dropshipping:dropshipping123@postgres:5432/dropshipping
      REDIS_URL: redis://redis:6379
      JWT_SECRET: your-jwt-secret-key-change-in-production
      PORT: 4000
    ports:
      - "4000:4000"
    volumes:
      - ./api:/app
      - /app/node_modules
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
    command: npm run dev

  crawler:
    build: ./crawler
    environment:
      PYTHON_ENV: development
      REDIS_URL: redis://redis:6379
      API_URL: http://api:4000
    ports:
      - "8000:8000"
    volumes:
      - ./crawler:/app
    depends_on:
      - redis
      - api
    command: uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload

  frontend:
    build: ./frontend
    environment:
      VITE_API_URL: http://localhost:4000
    ports:
      - "3000:3000"
    volumes:
      - ./frontend:/app
      - /app/node_modules
    depends_on:
      - api
    command: npm run dev

volumes:
  postgres_data:
  redis_data:
```

- [ ] **Step 2: 创建项目 README.md**

```markdown
# 跨境电商无货源系统

一站式跨境电商无货源解决方案，支持一键接入 TikTok Shop，实现商品采集、智能定价、订单管理和一键采购。

## 功能特性

- 多平台商品采集（1688、淘宝、拼多多）
- TikTok Shop 一键授权和商品发布
- 订单自动同步和利润计算
- 多店铺管理
- 数据统计和报表

## 技术栈

- **前端**: React + TypeScript + TailwindCSS + shadcn/ui
- **后端**: Node.js + Express + Prisma + PostgreSQL
- **爬虫**: Python + Playwright
- **队列**: Redis
- **部署**: Docker + Docker Compose

## 快速开始

### 环境要求

- Docker + Docker Compose
- Node.js 18+ (本地开发)
- Python 3.11+ (本地开发)

### 启动服务

```bash
# 启动所有服务
docker-compose up -d

# 查看日志
docker-compose logs -f

# 停止服务
docker-compose down
```

### 访问地址

- 前端: http://localhost:3000
- API: http://localhost:4000
- 爬虫服务: http://localhost:8000

## 开发指南

### 前端开发

```bash
cd frontend
npm install
npm run dev
```

### 后端开发

```bash
cd api
npm install
npm run dev
```

### 爬虫开发

```bash
cd crawler
pip install -r requirements.txt
uvicorn app.main:app --reload
```

## 项目结构

```
.
├── frontend/          # React 前端
├── api/               # Node.js API
├── crawler/           # Python 爬虫
└── docker-compose.yml
```

## 许可证

MIT
```

- [ ] **Step 3: Commit 初始化文件**

```bash
git add docker-compose.yml README.md
git commit -m "chore: initialize project with docker-compose"
```

---

## Task 2: 初始化 API 服务

**Files:**
- Create: `api/package.json`
- Create: `api/tsconfig.json`
- Create: `api/Dockerfile`
- Create: `api/src/server.ts`
- Create: `api/src/app.ts`

- [ ] **Step 1: 创建 API package.json**

```json
{
  "name": "dropshipping-api",
  "version": "1.0.0",
  "description": "Dropshipping API service",
  "main": "dist/server.js",
  "scripts": {
    "dev": "tsx watch src/server.ts",
    "build": "tsc",
    "start": "node dist/server.js",
    "db:migrate": "prisma migrate dev",
    "db:generate": "prisma generate",
    "db:seed": "tsx prisma/seed.ts",
    "test": "jest"
  },
  "dependencies": {
    "@prisma/client": "^5.7.0",
    "bcryptjs": "^2.4.3",
    "cors": "^2.8.5",
    "dotenv": "^16.3.1",
    "express": "^4.18.2",
    "express-validator": "^7.0.1",
    "ioredis": "^5.3.2",
    "jsonwebtoken": "^9.0.2",
    "morgan": "^1.10.0",
    "zod": "^3.22.4"
  },
  "devDependencies": {
    "@types/bcryptjs": "^2.4.6",
    "@types/cors": "^2.8.17",
    "@types/express": "^4.17.21",
    "@types/jsonwebtoken": "^9.0.5",
    "@types/morgan": "^1.9.9",
    "@types/node": "^20.10.4",
    "prisma": "^5.7.0",
    "tsx": "^4.7.0",
    "typescript": "^5.3.3"
  }
}
```

- [ ] **Step 2: 创建 API tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "commonjs",
    "lib": ["ES2022"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "baseUrl": ".",
    "paths": {
      "@/*": ["src/*"]
    }
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

- [ ] **Step 3: 创建 API Dockerfile**

```dockerfile
FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .
RUN npx prisma generate

EXPOSE 4000

CMD ["npm", "start"]
```

- [ ] **Step 4: 创建 API 入口文件**

`api/src/server.ts`:
```typescript
import app from './app';

const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
```

`api/src/app.ts`:
```typescript
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Error handling
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

export default app;
```

- [ ] **Step 5: Commit API 初始化**

```bash
git add api/
git commit -m "chore: initialize API service with Express and TypeScript"
```

---

## Task 3: 数据库设计和 Prisma 配置

**Files:**
- Create: `api/prisma/schema.prisma`
- Create: `api/src/config/database.ts`

- [ ] **Step 1: 创建 Prisma schema**

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id        String   @id @default(uuid())
  email     String   @unique
  password  String
  phone     String?  @unique
  name      String?
  status    UserStatus @default(ACTIVE)
  createdAt DateTime @default(now()) @map("created_at")
  updatedAt DateTime @updatedAt @map("updated_at")

  shops     Shop[]

  @@map("users")
}

model Shop {
  id           String   @id @default(uuid())
  userId       String   @map("user_id")
  name         String
  platform     Platform
  platformShopId String? @map("platform_shop_id")
  accessToken  String?  @map("access_token")
  refreshToken String?  @map("refresh_token")
  tokenExpiresAt DateTime? @map("token_expires_at")
  status       ShopStatus @default(ACTIVE)
  createdAt    DateTime @default(now()) @map("created_at")
  updatedAt    DateTime @updatedAt @map("updated_at")

  user     User      @relation(fields: [userId], references: [id])
  products Product[]
  orders   Order[]

  @@map("shops")
}

model Product {
  id          String   @id @default(uuid())
  shopId      String   @map("shop_id")
  sourceUrl   String   @map("source_url")
  sourcePlatform SourcePlatform @map("source_platform")
  platformProductId String? @map("platform_product_id")
  title       String
  description String?
  images      String[]
  costPrice   Decimal  @map("cost_price") @db.Decimal(10, 2)
  salePrice   Decimal  @map("sale_price") @db.Decimal(10, 2)
  currency    String   @default("USD")
  status      ProductStatus @default(DRAFT)
  createdAt   DateTime @default(now()) @map("created_at")
  updatedAt   DateTime @updatedAt @map("updated_at")

  shop     Shop      @relation(fields: [shopId], references: [id])
  variants Variant[]
  orders   Order[]

  @@map("products")
}

model Variant {
  id        String   @id @default(uuid())
  productId String   @map("product_id")
  name      String
  sku       String?
  costPrice Decimal  @map("cost_price") @db.Decimal(10, 2)
  salePrice Decimal  @map("sale_price") @db.Decimal(10, 2)
  stock     Int      @default(0)
  createdAt DateTime @default(now()) @map("created_at")
  updatedAt DateTime @updatedAt @map("updated_at")

  product Product @relation(fields: [productId], references: [id], onDelete: Cascade)
  orders  Order[]

  @@map("variants")
}

model Order {
  id            String   @id @default(uuid())
  shopId        String   @map("shop_id")
  platformOrderId String @map("platform_order_id")
  productId     String   @map("product_id")
  variantId     String?  @map("variant_id")
  quantity      Int
  totalAmount   Decimal  @map("total_amount") @db.Decimal(10, 2)
  currency      String
  costPrice     Decimal  @map("cost_price") @db.Decimal(10, 2)
  profit        Decimal  @db.Decimal(10, 2)
  status        OrderStatus @default(PENDING)
  customerName  String?  @map("customer_name")
  customerEmail String?  @map("customer_email")
  shippingAddress Json?  @map("shipping_address")
  createdAt     DateTime @default(now()) @map("created_at")
  updatedAt     DateTime @updatedAt @map("updated_at")

  shop     Shop     @relation(fields: [shopId], references: [id])
  product  Product  @relation(fields: [productId], references: [id])
  variant  Variant? @relation(fields: [variantId], references: [id])

  @@map("orders")
}

enum UserStatus {
  ACTIVE
  INACTIVE
  SUSPENDED
}

enum Platform {
  TIKTOK
  SHOPEE
  LAZADA
}

enum ShopStatus {
  ACTIVE
  INACTIVE
  PENDING
}

enum SourcePlatform {
  ALIBABA1688
  TAOBAO
  PINDUODUO
}

enum ProductStatus {
  DRAFT
  PUBLISHED
  ARCHIVED
}

enum OrderStatus {
  PENDING
  CONFIRMED
  PURCHASED
  SHIPPED
  DELIVERED
  CANCELLED
}
```

- [ ] **Step 2: 创建数据库配置**

`api/src/config/database.ts`:
```typescript
import { PrismaClient } from '@prisma/client';

const globalForPrisma = global as unknown as { prisma: PrismaClient };

export const prisma = globalForPrisma.prisma || new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
});

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;

export default prisma;
```

- [ ] **Step 3: 运行数据库迁移**

```bash
cd api
npm install
npx prisma migrate dev --name init
npx prisma generate
```

- [ ] **Step 4: Commit 数据库配置**

```bash
git add api/prisma/ api/src/config/
git commit -m "feat: add Prisma schema and database configuration"
```

---

## Task 4: 用户认证模块

**Files:**
- Create: `api/src/middleware/auth.ts`
- Create: `api/src/routes/auth.ts`
- Create: `api/src/services/authService.ts`

- [ ] **Step 1: 创建 JWT 认证中间件**

`api/src/middleware/auth.ts`:
```typescript
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/database';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
  };
}

export const authenticate = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: string; email: string };

    req.user = {
      id: decoded.userId,
      email: decoded.email,
    };

    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' });
  }
};
```

- [ ] **Step 2: 创建认证服务**

`api/src/services/authService.ts`:
```typescript
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/database';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
const JWT_EXPIRES_IN = '7d';

export interface RegisterInput {
  email: string;
  password: string;
  name?: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export const authService = {
  async register(input: RegisterInput) {
    const existingUser = await prisma.user.findUnique({
      where: { email: input.email },
    });

    if (existingUser) {
      throw new Error('Email already registered');
    }

    const hashedPassword = await bcrypt.hash(input.password, 10);

    const user = await prisma.user.create({
      data: {
        email: input.email,
        password: hashedPassword,
        name: input.name,
      },
      select: {
        id: true,
        email: true,
        name: true,
        createdAt: true,
      },
    });

    const token = jwt.sign(
      { userId: user.id, email: user.email },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    return { user, token };
  },

  async login(input: LoginInput) {
    const user = await prisma.user.findUnique({
      where: { email: input.email },
    });

    if (!user) {
      throw new Error('Invalid credentials');
    }

    const isValidPassword = await bcrypt.compare(input.password, user.password);

    if (!isValidPassword) {
      throw new Error('Invalid credentials');
    }

    const token = jwt.sign(
      { userId: user.id, email: user.email },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
      },
      token,
    };
  },
};
```

- [ ] **Step 3: 创建认证路由**

`api/src/routes/auth.ts`:
```typescript
import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import { authService } from '../services/authService';

const router = Router();

router.post(
  '/register',
  [
    body('email').isEmail().normalizeEmail(),
    body('password').isLength({ min: 6 }),
    body('name').optional().trim(),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const result = await authService.register(req.body);
      res.status(201).json(result);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  }
);

router.post(
  '/login',
  [
    body('email').isEmail().normalizeEmail(),
    body('password').notEmpty(),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const result = await authService.login(req.body);
      res.json(result);
    } catch (error: any) {
      res.status(401).json({ error: error.message });
    }
  }
);

export default router;
```

- [ ] **Step 4: 更新 app.ts 注册路由**

修改 `api/src/app.ts`:
```typescript
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import authRoutes from './routes/auth';

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// Routes
app.use('/api/auth', authRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Error handling
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

export default app;
```

- [ ] **Step 5: Commit 认证模块**

```bash
git add api/src/
git commit -m "feat: add user authentication module with JWT"
```

---

由于计划文档内容较长，我将继续写入后续任务。是否继续？
