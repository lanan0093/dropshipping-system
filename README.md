# 跨境电商 Dropshipping 系统

> 一站式跨境无货源电商解决方案 - 1688采集、智能定价、自动翻译、多店铺管理

## ✨ 核心功能

| 功能 | 描述 | 状态 |
|-----|------|-----|
| 🔍 **商品采集** | 从 1688/淘宝/拼多多一键采集商品 | ✅ 完成 |
| 🌐 **自动翻译** | 中英自动翻译，支持批量 | ✅ 完成 |
| 💰 **智能定价** | 自动计算售价、利润、利润率 | ✅ 完成 |
| 🏪 **多店铺** | 支持 TikTok Shop 等多平台 | ✅ 完成 |
| 📊 **数据报表** | 销售趋势、利润分析、热销排行 | ✅ 完成 |
| 📦 **订单管理** | 自动同步、利润追踪、状态管理 | ✅ 完成 |
| 🎨 **工业风 UI** | 警告橙配色、工业物流风格 | ✅ 完成 |

## 🏗️ 技术架构

### Frontend
- **框架**: React 18 + TypeScript
- **样式**: TailwindCSS + 工业物流设计系统
- **状态**: Zustand
- **HTTP**: Fetch API + React Query

### Backend API
- **框架**: Node.js + Express + TypeScript
- **ORM**: Prisma
- **数据库**: PostgreSQL
- **缓存**: Redis
- **鉴权**: JWT

### Crawler
- **框架**: Python + FastAPI
- **爬虫**: Playwright (Chromium)
- **特性**: 反检测、自动重试、批量采集

## 🚀 快速开始

### Docker Compose (推荐)

```bash
# 1. 克隆项目
git clone <repo-url>
cd dropship

# 2. 配置环境变量
cp api/.env.example api/.env
cp frontend/.env.example frontend/.env

# 3. 启动服务
docker-compose up -d

# 4. 初始化数据库
docker-compose exec api npx prisma migrate dev

# 5. 访问系统
open http://localhost
```

### 手动启动

```bash
# 1. 启动数据库
docker-compose up -d postgres redis

# 2. 启动 API
cd api && npm install && npm run dev

# 3. 启动 Crawler
cd crawler && pip install -r requirements.txt && python -m uvicorn app.main:app --reload

# 4. 启动前端
cd frontend && npm install && npm run dev
```

## 📁 项目结构

```
dropship/
├── frontend/           # React 前端
│   ├── src/
│   │   ├── components/  # UI 组件
│   │   ├── pages/       # 页面
│   │   ├── lib/         # 工具库
│   │   ├── store/       # 状态管理
│   │   └── config/      # 配置文件
│   └── .env.example
├── api/                # Node.js 后端
│   ├── src/
│   │   ├── routes/      # API 路由
│   │   ├── services/    # 业务逻辑
│   │   ├── middleware/  # 中间件
│   │   └── config/      # 配置
│   ├── prisma/          # 数据库模型
│   └── .env.example
├── crawler/            # Python 爬虫
│   ├── app/
│   │   ├── services/    # 爬虫服务
│   │   └── main.py      # 入口
│   ├── Dockerfile
│   └── requirements.txt
├── docker-compose.yml  # Docker 编排
├── nginx.conf          # Nginx 配置
└── DEPLOY.md           # 部署指南
```

## 🔌 API 端点

### 认证
- `POST /api/auth/login` - 登录
- `POST /api/auth/register` - 注册
- `GET /api/auth/me` - 当前用户

### 店铺
- `GET /api/shops` - 店铺列表
- `POST /api/shops` - 创建店铺
- `PUT /api/shops/:id` - 更新店铺

### 商品
- `GET /api/products/shop/:shopId` - 商品列表
- `POST /api/products` - 创建商品
- `POST /api/products/:id/publish` - 发布商品

### 订单
- `GET /api/orders/shop/:shopId` - 订单列表
- `POST /api/orders` - 创建订单
- `PATCH /api/orders/:id/status` - 更新状态

### 采集
- `POST /api/crawler/crawl` - 采集商品
- `POST /api/crawler/crawl/batch` - 批量采集

### 翻译
- `POST /api/translate/translate` - 翻译文本
- `POST /api/translate/product` - 翻译商品

### 图片
- `GET /api/images/proxy` - 图片代理
- `POST /api/images/upload` - 上传图片

### 数据分析
- `GET /api/analytics/dashboard` - 仪表盘数据
- `GET /api/analytics/profit` - 利润统计
- `GET /api/analytics/top-products` - 热销商品

### 订单同步
- `POST /api/sync/shop/:shopId/sync` - 同步订单

## 🎨 设计系统

### 色彩
- **Primary**: #FF6B35 (警告橙)
- **Dark**: #0D1117 (炭黑)
- **Success**: #22C55E
- **Warning**: #A855F7
- **Danger**: #EF4444

### 字体
- **Display**: Bebas Neue
- **Mono**: JetBrains Mono
- **Body**: Inter

## 🔒 安全特性

- JWT 鉴权
- 密码哈希 (bcrypt)
- 请求限流
- Helmet 安全头部
- CORS 保护
- 输入验证

## 📈 性能优化

- 图片压缩与缓存
- API 响应缓存 (Redis)
- 数据库连接池
- 批量操作优化
- 虚拟滚动 (大数据列表)

## 🛣️ 路线图

- [x] 基础架构搭建
- [x] 1688 商品采集
- [x] 自动翻译
- [x] 智能定价
- [x] 多店铺管理
- [x] 订单同步
- [x] 数据报表
- [ ] TikTok Shop API 正式集成
- [ ] 自动化采购流程
- [ ] 多语言支持
- [ ] 移动端 App

## 📄 许可证

MIT License

## 🤝 贡献

欢迎提交 Issue 和 Pull Request!
