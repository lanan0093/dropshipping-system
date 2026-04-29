from abc import ABC, abstractmethod
from typing import Dict, Any
import asyncio
import random

class CrawlerBase(ABC):
    def __init__(self):
        self.browser = None
        self.context = None
        self.retry_count = 3
        self.retry_delay = 2

    async def init_browser(self, proxy: str = None):
        """初始化浏览器"""
        from playwright.async_api import async_playwright

        playwright = await async_playwright().start()

        # 随机选择 User-Agent
        user_agents = [
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Edge/120.0.0.0',
            'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        ]

        browser_args = [
            '--no-sandbox',
            '--disable-dev-shm-usage',
            '--disable-blink-features=AutomationControlled',
            '--disable-web-security',
            '--disable-features=IsolateOrigins,site-per-process',
        ]

        if proxy:
            browser_args.append(f'--proxy-server={proxy}')

        self.browser = await playwright.chromium.launch(
            headless=True,
            args=browser_args
        )

        self.context = await self.browser.new_context(
            viewport={'width': 1920, 'height': 1080},
            user_agent=random.choice(user_agents),
            locale='zh-CN',
            timezone_id='Asia/Shanghai',
        )

        # 设置反检测脚本
        await self.context.add_init_script("""
            Object.defineProperty(navigator, 'webdriver', {
                get: () => undefined
            });
            Object.defineProperty(navigator, 'plugins', {
                get: () => [1, 2, 3, 4, 5]
            });
        """)

        return playwright

    async def close_browser(self):
        """关闭浏览器"""
        if self.browser:
            await self.browser.close()

    async def fetch_page(self, url: str, wait_for: str = None, timeout: int = 30000):
        """获取页面内容，带重试机制"""
        for attempt in range(self.retry_count):
            try:
                if not self.context:
                    raise Exception("Browser context not initialized")

                page = await self.context.new_page()

                # 设置更长的超时
                page.set_default_timeout(timeout)
                page.set_default_navigation_timeout(timeout)

                # 访问页面
                await page.goto(url, wait_until='networkidle', timeout=timeout)

                # 随机延迟，模拟人类行为
                await asyncio.sleep(random.uniform(2, 4))

                # 等待特定元素（如果有）
                if wait_for:
                    await page.wait_for_selector(wait_for, timeout=10000)

                return page

            except Exception as e:
                if attempt < self.retry_count - 1:
                    delay = self.retry_delay * (2 ** attempt)  # 指数退避
                    print(f"Attempt {attempt + 1} failed, retrying in {delay}s: {str(e)}")
                    await asyncio.sleep(delay)
                else:
                    print(f"All {self.retry_count} attempts failed for {url}")
                    raise e

        return None

    @abstractmethod
    async def crawl(self, url: str) -> Dict[str, Any]:
        """爬取商品信息"""
        pass

    @abstractmethod
    def parse_product(self, content) -> Dict[str, Any]:
        """解析商品数据"""
        pass
