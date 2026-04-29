from pydantic import BaseModel
from typing import List, Optional
from decimal import Decimal

class ProductVariant(BaseModel):
    name: str
    sku: Optional[str] = None
    price: str
    stock: int = 0
    image: Optional[str] = None

class ProductImage(BaseModel):
    url: str
    is_main: bool = False

class Product(BaseModel):
    title: str
    description: Optional[str] = None
    price: Decimal
    original_price: Optional[Decimal] = None
    images: List[ProductImage]
    variants: List[ProductVariant]
    sku: Optional[str] = None
    stock: int = 0
    source_url: str
    source_platform: str
    shop_name: Optional[str] = None
    category: Optional[str] = None
