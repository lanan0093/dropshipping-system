import asyncio
import re
import random
from decimal import Decimal
from typing import Dict, Any, Optional
from playwright.async_api import async_playwright, TimeoutError as PlaywrightTimeout
from .crawlerBase import CrawlerBase

class Crawler1688(CrawlerBase):
    def __init__(self):
        super().__init__()
        self.platform = "ALIBABA1688"
        self.retry_count = 3

    async def crawl(self, url: str) -> Dict[str, Any]:
        """爬取 1688 商品信息，带重试机制"""
        playwright = None

        for attempt in range(self.retry_count):
            try:
                playwright = await async_playwright().start()

                # 随机 User-Agent
                user_agents = [
                    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Edge/120.0.0.0',
                    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                ]

                browser = await playwright.chromium.launch(
                    headless=True,
                    args=[
                        '--no-sandbox',
                        '--disable-dev-shm-usage',
                        '--disable-blink-features=AutomationControlled',
                        '--disable-web-security',
                        '--disable-features=IsolateOrigins,site-per-process',
                        '--window-size=1920,1080',
                    ]
                )

                context = await browser.new_context(
                    viewport={'width': 1920, 'height': 1080},
                    user_agent=random.choice(user_agents),
                    locale='zh-CN',
                    timezone_id='Asia/Shanghai',
                )

                # 设置反检测脚本
                await context.add_init_script("""
                    Object.defineProperty(navigator, 'webdriver', {
                        get: () => undefined
                    });
                    Object.defineProperty(navigator, 'plugins', {
                        get: () => [1, 2, 3, 4, 5]
                    });
                    Object.defineProperty(navigator, 'languages', {
                        get: () => ['zh-CN', 'zh', 'en']
                    });
                    window.chrome = { runtime: {} };
                """)

                page = await context.new_page()
                page.set_default_timeout(30000)
                page.set_default_navigation_timeout(30000)

                # 访问页面
                await page.goto(url, wait_until='domcontentloaded', timeout=30000)

                # 等待页面关键元素加载
                try:
                    await page.wait_for_selector('.detail-title, h1.sell-title, .product-title', timeout=10000)
                except PlaywrightTimeout:
                    print("Title element timeout, trying to parse anyway")

                # 额外等待时间让动态内容加载
                await asyncio.sleep(random.uniform(2, 4))

                # 提取商品信息
                product_data = await self._extract_product_data(page)
                product_data['source_url'] = url
                product_data['source_platform'] = self.platform

                await browser.close()
                await playwright.stop()

                return product_data

            except Exception as e:
                print(f"Attempt {attempt + 1} failed: {str(e)}")
                if playwright:
                    await playwright.stop()

                if attempt < self.retry_count - 1:
                    delay = 2 * (2 ** attempt)  # 指数退避: 2, 4, 8 秒
                    print(f"Retrying in {delay} seconds...")
                    await asyncio.sleep(delay)
                else:
                    raise Exception(f"Failed to crawl 1688 product after {self.retry_count} attempts: {str(e)}")

        raise Exception("Failed to crawl product")

    async def _extract_product_data(self, page) -> Dict[str, Any]:
        """提取商品数据 - 多选择器策略"""
        data = {
            'title': '',
            'description': '',
            'price': 0,
            'original_price': None,
            'images': [],
            'variants': [],
            'sku': '',
            'stock': 0,
            'shop_name': '',
            'category': '',
        }

        try:
            # 提取标题 - 多种选择器策略
            title_selectors = [
                'h1.detail-title',
                'h1.sell-title',
                '.product-title',
                '[data-spm="title"]',
                'h1.title',
                'h1',
            ]

            for selector in title_selectors:
                try:
                    element = await page.query_selector(selector)
                    if element:
                        title_text = await element.text_content()
                        if title_text and title_text.strip():
                            data['title'] = title_text.strip()[:200]  # 限制长度
                            break
                except:
                    continue

            # 提取价格 - 多种策略
            price_selectors = [
                '.price-original',
                '.price-value',
                '[data-spm="price"]',
                '.price',
                '.cost-price',
                '.price-display',
                '[class*="price"]',
            ]

            for selector in price_selectors:
                try:
                    element = await page.query_selector(selector)
                    if element:
                        price_text = await element.text_content()
                        if price_text:
                            # 提取数字（支持多种格式）
                            price_match = re.search(r'[\d,]+\.?\d*', price_text.replace(',', ''))
                            if price_match:
                                price_str = price_match.group().replace(',', '')
                                data['price'] = Decimal(price_str)
                                break
                except:
                    continue

            # 提取图片 - 多种选择器
            image_selectors = [
                '.main-image img',
                '.gallery-image img',
                '.product-image img',
                '.detail-gallery img',
                '.image-list img',
                'img[data-src]',
            ]

            images_found = set()
            for selector in image_selectors:
                try:
                    elements = await page.query_selector_all(selector)
                    for img in elements[:15]:  # 最多15张图
                        # 尝试多种属性
                        src = await img.get_attribute('data-src')
                        if not src:
                            src = await img.get_attribute('src')
                        if not src:
                            src = await img.get_attribute('data-original')

                        if src and src not in images_found:
                            # 处理 1688 图片 URL
                            if src.startswith('//'):
                                src = 'https:' + src
                            if src.startswith('http'):
                                images_found.add(src)
                                data['images'].append({
                                    'url': src,
                                    'is_main': len(data['images']) == 0
                                })
                    if len(data['images']) >= 10:
                        break
                except:
                    continue

            # 提取 SKU/规格
            try:
                # 多种 SKU 选择器
                sku_selectors = [
                    '.sku-item',
                    '.sku-item-name',
                    '.sku-info',
                    '[class*="sku"]',
                ]

                for selector in sku_selectors:
                    sku_elements = await page.query_selector_all(selector)
                    for sku in sku_elements[:20]:  # 最多20个规格
                        try:
                            sku_name = await sku.text_content()
                            sku_price = data['price']  # 使用主价格

                            # 尝试获取规格价格
                            price_element = await sku.query_selector('.sku-price, [class*="price"]')
                            if price_element:
                                price_text = await price_element.text_content()
                                price_match = re.search(r'[\d,]+\.?\d*', price_text)
                                if price_match:
                                    sku_price = Decimal(price_match.group().replace(',', ''))

                            if sku_name and sku_name.strip():
                                data['variants'].append({
                                    'name': sku_name.strip()[:100],
                                    'price': str(sku_price),
                                    'stock': 0,
                                })
                        except:
                            continue

                    if data['variants']:
                        break
            except:
                pass

            # 提取库存
            try:
                stock_selectors = [
                    '.stock-info',
                    '.inventory',
                    '[data-spm="stock"]',
                    '.stock',
                    '[class*="stock"]',
                    '[class*="inventory"]',
                ]

                for selector in stock_selectors:
                    try:
                        stock_element = await page.query_selector(selector)
                        if stock_element:
                            stock_text = await stock_element.text_content()
                            if stock_text:
                                # 提取数字
                                stock_match = re.search(r'(\d+)', stock_text.replace(',', ''))
                                if stock_match:
                                    data['stock'] = int(stock_match.group(1))
                                    break
                    except:
                        continue
            except:
                pass

            # 提取店铺名称
            try:
                shop_selectors = [
                    '.shop-name',
                    '.seller-name',
                    '[data-spm="shop"]',
                    '.company-name',
                ]

                for selector in shop_selectors:
                    try:
                        shop_element = await page.query_selector(selector)
                        if shop_element:
                            shop_name = await shop_element.text_content()
                            if shop_name:
                                data['shop_name'] = shop_name.strip()[:100]
                                break
                    except:
                        continue
            except:
                pass

            # 提取描述
            try:
                desc_selectors = [
                    '.product-description',
                    '.detail-content',
                    '.product-detail',
                    '[data-spm="description"]',
                ]

                for selector in desc_selectors:
                    try:
                        desc_element = await page.query_selector(selector)
                        if desc_element:
                            description = await desc_element.text_content()
                            if description:
                                data['description'] = description.strip()[:2000]
                                break
                    except:
                        continue
            except:
                pass

            # 提取分类
            try:
                category_selectors = [
                    '.category-path',
                    '.breadcrumb',
                    '[data-spm="category"]',
                ]

                for selector in category_selectors:
                    try:
                        category_element = await page.query_selector(selector)
                        if category_element:
                            category = await category_element.text_content()
                            if category:
                                data['category'] = category.strip()[:200]
                                break
                    except:
                        continue
            except:
                pass

            # 清理数据
            data['title'] = data['title'] or '未获取到标题'
            data['description'] = data['description'] or '暂无描述'

            print(f"Successfully extracted {len(data['images'])} images and {len(data['variants'])} variants")

        except Exception as e:
            print(f"Error extracting data: {e}")

        return data

    async def crawl_batch(self, urls: list[str]) -> list[Dict[str, Any]]:
        """批量爬取商品"""
        results = []
        for i, url in enumerate(urls):
            try:
                # 添加随机延迟，避免被封
                if i > 0:
                    delay = random.uniform(3, 8)
                    print(f"Waiting {delay:.1f}s before crawling next...")
                    await asyncio.sleep(delay)

                result = await self.crawl(url)
                results.append(result)
            except Exception as e:
                print(f"Failed to crawl {url}: {e}")
                results.append({
                    'error': str(e),
                    'url': url,
                    'source_platform': self.platform,
                })

        return results
