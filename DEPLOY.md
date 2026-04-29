# 跨境电商 Dropshipping 系统 - 部署指南

## 系统架构

```
┌─────────────┐      ┌─────────────┐      ┌─────────────┐
│   Frontend  │──────▶│   Nginx     │──────▶│  API (Node) │
│  (React)    │      │  (Reverse)  │      │  (Express)  │
└─────────────┘      └─────────────┘      └──────┬──────┘
                                                  │
                       ┌──────────────────────────┼──────────┐
                       │                          │          │
                       ▼                          ▼          ▼
                ┌─────────────┐           ┌─────────────┐  ┌─────────┐
                │   Crawler   │           │  PostgreSQL │  │  Redis  │
                │  (Python)   │           │   (Data)    │  │ (Cache) │
                └─────────────┘           └─────────────┘  └─────────┘
```

## 快速开始 (Docker Compose)

### 1. 环境准备

确保安装了 Docker 和 Docker Compose:
```bash
docker --version
docker-compose --version
```

### 2. 克隆并进入项目

```bash
cd /root/gg
```

### 3. 配置环境变量

```bash
# API 环境
cp api/.env.example api/.env
# 编辑 api/.env 设置你的配置

# 前端环境
cp frontend/.env.example frontend/.env
# 编辑 frontend/.env 设置你的配置
```

### 4. 构建并启动

```bash
# 构建所有服务
docker-compose build

# 启动服务
docker-compose up -d

# 查看日志
docker-compose logs -f
```

### 5. 初始化数据库

```bash
# 运行数据库迁移
docker-compose exec api npx prisma migrate dev

# 生成 Prisma Client
docker-compose exec api npx prisma generate
```

### 6. 访问系统

- 前端: http://localhost
- API: http://localhost/api
- API 文档: http://localhost/api/health

## 开发模式

### 启动后端 (API + Crawler + DB)

```bash
# 1. 启动数据库
docker-compose up -d postgres redis

# 2. 安装 API 依赖
cd api && npm install

# 3. 设置环境变量
cp .env.example .env
# 编辑 .env

# 4. 运行数据库迁移
npx prisma migrate dev
npx prisma generate

# 5. 启动 API
npm run dev

# 6. 启动 Crawler (新终端)
cd ../crawler
pip install -r requirements.txt
playwright install chromium
python -m uvicorn app.main:app --reload --port 8000
```

### 启动前端

```bash
cd frontend
npm install
npm run dev
```

## 生产部署

### 使用 Docker Compose

```bash
# 生产模式
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

### 手动部署

1. **数据库**: 使用托管 PostgreSQL (AWS RDS, Azure Database, etc.)
2. **Redis**: 使用托管 Redis (AWS ElastiCache, Redis Cloud)
3. **API**: 部署到 VPS 或容器服务
4. **Crawler**: 部署到有足够内存的服务器 (Playwright 需要 ~2GB RAM)
5. **前端**: 构建后部署到 CDN 或静态托管

### 环境变量检查清单

生产环境必须修改:
- [ ] `JWT_SECRET` - 使用强随机字符串
- [ ] `DATABASE_URL` - 使用生产数据库
- [ ] `REDIS_URL` - 使用生产 Redis
- [ ] `TIKTOK_APP_KEY` / `TIKTOK_APP_SECRET` - TikTok Shop 凭证

## 故障排查

### 数据库连接失败
```bash
# 检查 PostgreSQL 状态
docker-compose ps postgres
docker-compose logs postgres
```

### Crawler 无法启动
```bash
# 检查内存 (Playwright 需要至少 2GB)
free -h

# 重新安装 Playwright
docker-compose exec crawler playwright install chromium
```

### API 无法连接 Crawler
```bash
# 检查服务状态
docker-compose ps

# 检查网络
docker network ls
docker network inspect gg_default
```

## 备份与恢复

### 备份数据库
```bash
docker-compose exec postgres pg_dump -U dropship dropship_db > backup.sql
```

### 恢复数据库
```bash
docker-compose exec -T postgres psql -U dropship dropship_db < backup.sql
```

## 监控

### 健康检查
- API: `GET /api/health`
- Crawler: `GET http://localhost:8000/health`

### 日志
```bash
# 查看所有日志
docker-compose logs

# 查看特定服务
docker-compose logs api
docker-compose logs crawler
```
