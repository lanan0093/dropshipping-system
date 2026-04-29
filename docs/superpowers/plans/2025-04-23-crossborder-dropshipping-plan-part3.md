# 跨境电商无货源系统实施计划（续）

## Task 9: Python 爬虫服务初始化

**Files:**
- Create: `crawler/requirements.txt`
- Create: `crawler/Dockerfile`
- Create: `crawler/app/__init__.py`
- Create: `crawler/app/config.py`
- Create: `crawler/app/main.py`

- [ ] **Step 1: 创建爬虫 requirements.txt**

```txt
fastapi==0.104.1
uvicorn==0.24.0
playwright==1.40.0
redis==5.0.1
celery==5.3.4
pydantic==2.5.2
httpx==0.25.2
python-dotenv==1.0.0
aiofiles==23.2.1
pillow==10.1.0
```

- [ ] **Step 2: 创建爬虫 Dockerfile**

```dockerfile
FROM python:3.11-slim

# Install system dependencies for Playwright
RUN apt-get update && apt-get install -y \
    wget \
    gnupg \
    libglib2.0-0 \
    libnss3 \
    libnspr4 \
    libatk1.0-0 \
    libatk-bridge2.0-0 \
    libcups2 \
    libdrm2 \
    libdbus-1-3 \
    libxkbcommon0 \
    libxcomposite1 \
    libxdamage1 \
    libxfixes3 \
    libxrandr2 \
    libgbm1 \
    libpango-1.0-0 \
    libcairo2 \
    libasound2 \
    libatspi2.0-0 \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Install Playwright browsers
RUN playwright install chromium

COPY . .

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

- [ ] **Step 3: 创建爬虫配置**

`crawler/app/config.py`:
```python
import os
from dotenv import load_dotenv

load_dotenv()

class Config:
    REDIS_URL = os.getenv('REDIS_URL', 'redis://localhost:6379')
    API_URL = os.getenv('API_URL', 'http://localhost:4000')
    
    # Crawler settings
    REQUEST_TIMEOUT = 30
    MAX_RETRY = 3
    DELAY_BETWEEN_REQUESTS = 2
    
    # Browser settings
    BROWSER_HEADLESS = True
    BROWSER_ARGS = [
        '--no-sandbox',
        '--disable-dev-shm-usage',
        '--disable-blink-features=AutomationControlled',
    ]

config = Config()
```

- [ ] **Step 4: 创建爬虫入口**

`crawler/app/main.py`:
```python
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import Optional
import asyncio

from app.services.crawler1688 import Crawler1688

app = FastAPI(title="Dropshipping Crawler", version="1.0.0")

class CrawlRequest(BaseModel):
    url: str
    platform: str = "1688"

class CrawlResponse(BaseModel):
    success: bool
    data: Optional[dict] = None
    error: Optional[str] = None

@app.get("/health")
async def health():
    return {"status": "ok", "service": "crawler"}

@app.post("/crawl", response_model=CrawlResponse)
async def crawl_product(request: CrawlRequest):
    """
    爬取商品信息
    """
    try:
        if "1688.com" in request.url or request.platform == "1688":
            crawler = Crawler1688()
            data = await crawler.crawl(request.url)
            return CrawlResponse(success=True, data=data)
        else:
            raise HTTPException(status_code=400, detail="Unsupported platform")
    except Exception as e:
        return CrawlResponse(success=False, error=str(e))

@app.get("/crawl/1688")
async def crawl_1688(url: str):
    """
    爬取 1688 商品
    """
    try:
        crawler = Crawler1688()
        data = await crawler.crawl(url)
        return {"success": True, "data": data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
```

- [ ] **Step 5: Commit 爬虫服务初始化**

```bash
git add crawler/
git commit -m "chore: initialize Python crawler service"
```

---

## Task 10: 1688 商品爬虫实现

**Files:**
- Create: `crawler/app/services/__init__.py`
- Create: `crawler/app/services/crawlerBase.py`
- Create: `crawler/app/services/crawler1688.py`
- Create: `crawler/app/models/product.py`

- [ ] **Step 1: 创建爬虫基类**

`crawler/app/services/crawlerBase.py`:
```python
from abc import ABC, abstractmethod
from typing import Dict, Any
from playwright.async_api import async_playwright
import asyncio

class CrawlerBase(ABC):
    def __init__(self):
        self.browser = None
        self.context = None
        
    async def init_browser(self):
        """初始化浏览器"""
        playwright = await async_playwright().start()
        self.browser = await playwright.chromium.launch(
            headless=True,
            args=['--no-sandbox', '--disable-dev-shm-usage']
        )
        self.context = await self.browser.new_context(
            viewport={'width': 1920, 'height': 1080},
            user_agent='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        )
        
    async def close_browser(self):
        """关闭浏览器"""
        if self.browser:
            await self.browser.close()
            
    async def fetch_page(self, url: str):
        """获取页面内容"""
        if not self.context:
            await self.init_browser()
            
        page = await self.context.new_page()
        try:
            await page.goto(url, wait_until='networkidle', timeout=30000)
            await asyncio.sleep(2)  # 等待动态内容加载
            return page
        except Exception as e:
            await page.close()
            raise e
    
    @abstractmethod
    async def crawl(self, url: str) -> Dict[str, Any]:
        """爬取商品信息"""
        pass
    
    @abstractmethod
    def parse_product(self, content) -> Dict[str, Any]:
        """解析商品数据"""
        pass
```

- [ ] **Step 2: 创建数据模型**

`crawler/app/models/product.py`:
```python
from pydantic import BaseModel
from typing import List, Optional
from decimal import Decimal

class ProductVariant(BaseModel):
    name: str
    sku: Optional[str]
    price: Decimal
    stock: int
    image: Optional[str]

class ProductImage(BaseModel):
    url: str
    is_main: bool = False

class Product(BaseModel):
    title: str
    description: Optional[str]
    price: Decimal
    original_price: Optional[Decimal]
    images: List[ProductImage]
    variants: List[ProductVariant]
    sku: Optional[str]
    stock: int
    source_url: str
    source_platform: str
```

- [ ] **Step 3: 创建 1688 爬虫**

`crawler/app/services/crawler1688.py`:
```python
import asyncio
import re
from decimal import Decimal
from typing import Dict, Any
from playwright.async_api import async_playwright
from .crawlerBase import CrawlerBase

class Crawler1688(CrawlerBase):
    def __init__(self):
        super().__init__()
        self.platform = "ALIBABA1688"
        
    async def crawl(self, url: str) -> Dict[str, Any]:
        """爬取 1688 商品信息"""
        playwright = None
        try:
            playwright = await async_playwright().start()
            browser = await playwright.chromium.launch(
                headless=True,
                args=['--no-sandbox', '--disable-dev-shm-usage']
            )
            context = await browser.new_context(
                viewport={'width': 1920, 'height': 1080},
                user_agent='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
            )
            
            page = await context.new_page()
            
            # 访问页面
            await page.goto(url, wait_until='networkidle', timeout=30000)
            await asyncio.sleep(3)  # 等待动态内容加载
            
            # 提取商品信息
            product_data = await self._extract_product_data(page)
            product_data['source_url'] = url
            product_data['source_platform'] = self.platform
            
            await browser.close()
            await playwright.stop()
            
            return product_data
            
        except Exception as e:
            if playwright:
                await playwright.stop()
            raise Exception(f"Failed to crawl 1688 product: {str(e)}")
    
    async def _extract_product_data(self, page) -> Dict[str, Any]:
        """提取商品数据"""
        data = {
            'title': '',
            'description': '',
            'price': 0,
            'original_price': None,
            'images': [],
            'variants': [],
            'sku': '',
            'stock': 0,
        }
        
        try:
            # 提取标题
            title_selectors = [
                'h1.sell-title',
                '.product-title',
                '[data-spm="title"]',
                'h1',
            ]
            for selector in title_selectors:
                try:
                    element = await page.query_selector(selector)
                    if element:
                        data['title'] = await element.text_content()
                        data['title'] = data['title'].strip()
                        break
                except:
                    continue
            
            # 提取价格
            price_selectors = [
                '.price-original',
                '.price-value',
                '[data-spm="price"]',
            ]
            for selector in price_selectors:
                try:
                    element = await page.query_selector(selector)
                    if element:
                        price_text = await element.text_content()
                        price_match = re.search(r'[\d,]+\.?\d*', price_text)
                        if price_match:
                            data['price'] = Decimal(price_match.group().replace(',', ''))
                            break
                except:
                    continue
            
            # 提取图片
            image_selectors = [
                '.main-image img',
                '.gallery-image img',
                '.product-image img',
            ]
            for selector in image_selectors:
                try:
                    elements = await page.query_selector_all(selector)
                    for i, img in enumerate(elements[:10]):  # 最多10张图
                        src = await img.get_attribute('src')
                        if src:
                            # 处理 1688 图片 URL
                            if src.startswith('//'):
                                src = 'https:' + src
                            data['images'].append({
                                'url': src,
                                'is_main': i == 0
                            })
                    if data['images']:
                        break
                except:
                    continue
            
            # 提取 SKU/规格
            try:
                sku_elements = await page.query_selector_all('.sku-item')
                for sku in sku_elements:
                    sku_name = await sku.text_content()
                    if sku_name:
                        data['variants'].append({
                            'name': sku_name.strip(),
                            'price': data['price'],
                            'stock': 0,
                        })
            except:
                pass
            
            # 提取库存
            try:
                stock_element = await page.query_selector('.stock-info, .inventory')
                if stock_element:
                    stock_text = await stock_element.text_content()
                    stock_match = re.search(r'\d+', stock_text)
                    if stock_match:
                        data['stock'] = int(stock_match.group())
            except:
                pass
            
            # 提取描述
            try:
                desc_element = await page.query_selector('.product-description, .detail-content')
                if desc_element:
                    data['description'] = await desc_element.text_content()
                    data['description'] = data['description'].strip()[:1000]  # 限制长度
            except:
                pass
                
        except Exception as e:
            print(f"Error extracting data: {e}")
        
        return data
```

- [ ] **Step 4: Commit 1688 爬虫实现**

```bash
git add crawler/
git commit -m "feat: implement 1688 product crawler with Playwright"
```

---

## Task 11: 前端项目初始化

**Files:**
- Create: `frontend/package.json`
- Create: `frontend/tsconfig.json`
- Create: `frontend/vite.config.ts`
- Create: `frontend/tailwind.config.js`
- Create: `frontend/index.html`
- Create: `frontend/src/main.tsx`
- Create: `frontend/src/App.tsx`

- [ ] **Step 1: 创建前端 package.json**

```json
{
  "name": "dropshipping-frontend",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview",
    "lint": "eslint . --ext ts,tsx --report-unused-disable-directives --max-warnings 0"
  },
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-router-dom": "^6.21.0",
    "axios": "^1.6.2",
    "@tanstack/react-query": "^5.13.4",
    "zustand": "^4.4.7",
    "lucide-react": "^0.294.0",
    "clsx": "^2.0.0",
    "tailwind-merge": "^2.1.0",
    "class-variance-authority": "^0.7.0",
    "@radix-ui/react-dialog": "^1.0.5",
    "@radix-ui/react-dropdown-menu": "^2.0.6",
    "@radix-ui/react-tabs": "^1.0.4",
    "@radix-ui/react-toast": "^1.1.5",
    "@radix-ui/react-label": "^2.0.2",
    "@radix-ui/react-slot": "^1.0.2",
    "recharts": "^2.10.3"
  },
  "devDependencies": {
    "@types/react": "^18.2.43",
    "@types/react-dom": "^18.2.17",
    "@vitejs/plugin-react": "^4.2.1",
    "typescript": "^5.3.3",
    "vite": "^5.0.8",
    "tailwindcss": "^3.3.6",
    "postcss": "^8.4.32",
    "autoprefixer": "^10.4.16",
    "eslint": "^8.55.0",
    "@typescript-eslint/eslint-plugin": "^6.14.0",
    "@typescript-eslint/parser": "^6.14.0",
    "eslint-plugin-react-hooks": "^4.6.0",
    "eslint-plugin-react-refresh": "^0.4.5"
  }
}
```

- [ ] **Step 2: 创建 TypeScript 配置**

`frontend/tsconfig.json`:
```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "baseUrl": ".",
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["src"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

`frontend/tsconfig.node.json`:
```json
{
  "compilerOptions": {
    "composite": true,
    "skipLibCheck": true,
    "module": "ESNext",
    "moduleResolution": "bundler",
    "allowSyntheticDefaultImports": true
  },
  "include": ["vite.config.ts"]
}
```

- [ ] **Step 3: 创建 Vite 配置**

`frontend/vite.config.ts`:
```typescript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 3000,
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
    },
  },
})
```

- [ ] **Step 4: 创建 Tailwind 配置**

`frontend/tailwind.config.js`:
```javascript
/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
}
```

`frontend/postcss.config.js`:
```javascript
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
}
```

- [ ] **Step 5: 创建入口文件**

`frontend/index.html`:
```html
<!DOCTYPE html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/vite.svg" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>跨境电商无货源系统</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

`frontend/src/main.tsx`:
```typescript
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
```

`frontend/src/index.css`:
```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    --background: 0 0% 100%;
    --foreground: 222.2 84% 4.9%;
    --card: 0 0% 100%;
    --card-foreground: 222.2 84% 4.9%;
    --popover: 0 0% 100%;
    --popover-foreground: 222.2 84% 4.9%;
    --primary: 222.2 47.4% 11.2%;
    --primary-foreground: 210 40% 98%;
    --secondary: 210 40% 96.1%;
    --secondary-foreground: 222.2 47.4% 11.2%;
    --muted: 210 40% 96.1%;
    --muted-foreground: 215.4 16.3% 46.9%;
    --accent: 210 40% 96.1%;
    --accent-foreground: 222.2 47.4% 11.2%;
    --destructive: 0 84.2% 60.2%;
    --destructive-foreground: 210 40% 98%;
    --border: 214.3 31.8% 91.4%;
    --input: 214.3 31.8% 91.4%;
    --ring: 222.2 84% 4.9%;
    --radius: 0.5rem;
  }

  .dark {
    --background: 222.2 84% 4.9%;
    --foreground: 210 40% 98%;
    --card: 222.2 84% 4.9%;
    --card-foreground: 210 40% 98%;
    --popover: 222.2 84% 4.9%;
    --popover-foreground: 210 40% 98%;
    --primary: 210 40% 98%;
    --primary-foreground: 222.2 47.4% 11.2%;
    --secondary: 217.2 32.6% 17.5%;
    --secondary-foreground: 210 40% 98%;
    --muted: 217.2 32.6% 17.5%;
    --muted-foreground: 215 20.2% 65.1%;
    --accent: 217.2 32.6% 17.5%;
    --accent-foreground: 210 40% 98%;
    --destructive: 0 62.8% 30.6%;
    --destructive-foreground: 210 40% 98%;
    --border: 217.2 32.6% 17.5%;
    --input: 217.2 32.6% 17.5%;
    --ring: 212.7 26.8% 83.9%;
  }
}

@layer base {
  * {
    @apply border-border;
  }
  body {
    @apply bg-background text-foreground;
  }
}
```

`frontend/src/App.tsx`:
```typescript
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const queryClient = new QueryClient()

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<div>首页</div>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  )
}

export default App
```

- [ ] **Step 6: Commit 前端初始化**

```bash
git add frontend/
git commit -m "chore: initialize React frontend with TypeScript and Tailwind"
```

---

继续写入 UI 组件和页面部分，使用 frontend-design skill 进行组件设计。
