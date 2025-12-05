"""Order and Cart schemas for request/response validation."""
from pydantic import BaseModel
from datetime import datetime
from typing import Optional
from decimal import Decimal
from app.schemas.product import ProductResponse


class CartItemBase(BaseModel):
    """Base cart item schema."""
    product_id: int
    quantity: int = 1


class CartItemCreate(CartItemBase):
    """Schema for adding item to cart."""
    pass


class CartItemResponse(BaseModel):
    """Schema for cart item response."""
    id: int
    product_id: int
    quantity: int
    product: ProductResponse
    
    class Config:
        from_attributes = True


class CartResponse(BaseModel):
    """Schema for cart response."""
    id: int
    items: list[CartItemResponse]
    total_items: int
    total_amount: Decimal
    
    class Config:
        from_attributes = True


class OrderItemResponse(BaseModel):
    """Schema for order item response."""
    id: int
    product_id: int
    quantity: int
    unit_price: Decimal
    product: ProductResponse
    
    class Config:
        from_attributes = True


class OrderCreate(BaseModel):
    """Schema for creating an order."""
    shipping_address: str


class OrderResponse(BaseModel):
    """Schema for order response."""
    id: int
    user_id: int
    status: str
    total_amount: Decimal
    shipping_address: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None
    items: list[OrderItemResponse]
    
    class Config:
        from_attributes = True


class OrderListResponse(BaseModel):
    """Schema for paginated order list response."""
    items: list[OrderResponse]
    total: int
    page: int
    page_size: int

