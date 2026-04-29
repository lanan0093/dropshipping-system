from fastapi import FastAPI, HTTPException, BackgroundTasks, File, UploadFile, Form
from fastapi.responses import StreamingResponse, JSONResponse
from pydantic import BaseModel
from typing import Optional, List
import asyncio
import httpx
import io
import uuid
from datetime import datetime

from app.services.crawler1688 import Crawler1688

app = FastAPI(title="Dropshipping Crawler", version="1.0.0")

class CrawlRequest(BaseModel):
    url: str
    platform: str = "1688"

class CrawlResponse(BaseModel):
    success: bool
    data: Optional[dict] = None
    error: Optional[str] = None
    retry_count: int = 0

class BatchCrawlRequest(BaseModel):
    urls: List[str]
    platform: str = "1688"
    delay_min: float = 3.0
    delay_max: float = 8.0

class ImageUploadResponse(BaseModel):
    success: bool
    url: Optional[str] = None
    key: Optional[str] = None
    error: Optional[str] = None
    size: Optional[int] = None

# 模拟 S3 存储（实际项目中使用真正的 S3）
image_storage = {}

@app.get("/health")
async def health():
    return {"status": "ok", "service": "crawler", "version": "1.0.0"}

@app.post("/crawl", response_model=CrawlResponse)
async def crawl_product(request: CrawlRequest):
    """
    爬取单个商品信息
    """
    try:
        if "1688.com" in request.url or request.platform == "1688":
            crawler = Crawler1688()
            data = await crawler.crawl(request.url)
            return CrawlResponse(success=True, data=data)
        else:
            raise HTTPException(status_code=400, detail="Unsupported platform. Currently only 1688 is supported.")
    except Exception as e:
        return CrawlResponse(success=False, error=str(e))

@app.post("/crawl/batch")
async def crawl_batch(request: BatchCrawlRequest):
    """
    批量爬取商品信息
    """
    try:
        if request.platform == "1688":
            crawler = Crawler1688()
            results = await crawler.crawl_batch(request.urls)

            # 统计结果
            success_count = sum(1 for r in results if 'error' not in r)
            error_count = len(results) - success_count

            return {
                "success": True,
                "total": len(results),
                "success_count": success_count,
                "error_count": error_count,
                "data": results,
            }
        else:
            raise HTTPException(status_code=400, detail="Unsupported platform")
    except Exception as e:
        return {"success": False, "error": str(e)}

@app.get("/crawl/1688")
async def crawl_1688(url: str):
    """
    爬取 1688 商品（简单版）
    """
    try:
        crawler = Crawler1688()
        data = await crawler.crawl(url)
        return {"success": True, "data": data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/proxy/image")
async def proxy_image(url: str):
    """
    图片代理服务 - 解决 CORS 问题
    """
    try:
        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            "Referer": "https://www.1688.com/",
        }

        async with httpx.AsyncClient(timeout=30.0, follow_redirects=True) as client:
            response = await client.get(url, headers=headers)
            response.raise_for_status()

        content_type = response.headers.get("content-type", "image/jpeg")

        return StreamingResponse(
            io.BytesIO(response.content),
            media_type=content_type,
            headers={
                "Cache-Control": "public, max-age=86400",
                "Access-Control-Allow-Origin": "*",
            },
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to proxy image: {str(e)}")

@app.post("/upload/image", response_model=ImageUploadResponse)
async def upload_image(
    file: UploadFile = File(...),
    key: Optional[str] = Form(None),
    bucket: str = Form("default"),
):
    """
    图片上传服务 - 模拟 S3 上传
    """
    try:
        # 读取文件内容
        content = await file.read()

        # 生成唯一 key
        if not key:
            ext = file.filename.split(".")[-1] if "." in file.filename else "jpg"
            key = f"uploads/{datetime.now().strftime('%Y/%m/%d')}/{uuid.uuid4()}.{ext}"

        # 存储到内存（实际项目中上传到 S3）
        image_storage[key] = {
            "content": content,
            "content_type": file.content_type or "image/jpeg",
            "size": len(content),
            "uploaded_at": datetime.now().isoformat(),
        }

        # 返回模拟的 URL
        # 实际项目中返回 S3 URL
        mock_url = f"http://localhost:8000/storage/{key}"

        return ImageUploadResponse(
            success=True,
            url=mock_url,
            key=key,
            size=len(content),
        )
    except Exception as e:
        return ImageUploadResponse(success=False, error=str(e))

@app.get("/storage/{key:path}")
async def get_storage_image(key: str):
    """
    获取存储的图片（模拟 S3 访问）
    """
    if key not in image_storage:
        raise HTTPException(status_code=404, detail="Image not found")

    image_data = image_storage[key]

    return StreamingResponse(
        io.BytesIO(image_data["content"]),
        media_type=image_data["content_type"],
        headers={
            "Cache-Control": "public, max-age=31536000",
        },
    )

@app.post("/upload/batch")
async def upload_batch(files: List[UploadFile] = File(...)):
    """
    批量上传图片
    """
    results = []

    for file in files:
        try:
            content = await file.read()
            ext = file.filename.split(".")[-1] if "." in file.filename else "jpg"
            key = f"uploads/{datetime.now().strftime('%Y/%m/%d')}/{uuid.uuid4()}.{ext}"

            image_storage[key] = {
                "content": content,
                "content_type": file.content_type or "image/jpeg",
                "size": len(content),
                "uploaded_at": datetime.now().isoformat(),
            }

            results.append({
                "success": True,
                "filename": file.filename,
                "key": key,
                "url": f"http://localhost:8000/storage/{key}",
                "size": len(content),
            })
        except Exception as e:
            results.append({
                "success": False,
                "filename": file.filename,
                "error": str(e),
            })

    return {
        "success": True,
        "total": len(files),
        "success_count": sum(1 for r in results if r.get("success")),
        "results": results,
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
