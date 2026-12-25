from __future__ import annotations

from datetime import date, datetime
from decimal import Decimal
from typing import Annotated, Literal

from pydantic import BaseModel, BeforeValidator, ConfigDict, EmailStr, Field


# ---------- Reviews ----------
class ReviewCreate(BaseModel):
    product_id: int | None = None
    author_name: str
    rating: int
    title: str | None = None
    body: str | None = None
    photo_url: str | None = None


class ReviewOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    product_id: int | None = None
    author_name: str
    rating: int
    title: str | None = None
    body: str | None = None
    photo_url: str | None = None
    is_approved: bool
    created_at: datetime


class ReviewedProduct(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str
    slug: str


class AdminReviewOut(ReviewOut):
    product: ReviewedProduct | None = None


# ---------- Custom orders ----------
class ContactIn(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    message: str = Field(min_length=10, max_length=5000)
    website: str = ""  # honeypot: real visitors never see or fill this


class CustomOrderCreate(BaseModel):
    name: str
    email: EmailStr
    phone: str | None = None
    color: str | None = None
    size: str | None = None
    yarn: str | None = None
    budget: str | None = None
    delivery_date: date | None = None
    details: str
    inspiration_image_url: str | None = None


class CustomOrderOut(CustomOrderCreate):
    model_config = ConfigDict(from_attributes=True)
    id: int
    status: str
    created_at: datetime


# ---------- Newsletter ----------
class NewsletterIn(BaseModel):
    email: EmailStr


class NewsletterOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    email: EmailStr
    is_subscribed: bool


class SubscriberOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    email: str
    created_at: datetime


# ---------- Coupons ----------
CouponCode = Annotated[str, Field(min_length=2, max_length=40), BeforeValidator(lambda v: v.strip().upper() if isinstance(v, str) else v)]
Discount = Annotated[Decimal, Field(gt=0, lt=1_000_000, decimal_places=2)]
LeastOrder = Annotated[Decimal, Field(ge=0, lt=10_000_000, decimal_places=2)]
Uses = Annotated[int, Field(ge=1, le=1_000_000)]


class CouponCreate(BaseModel):
    code: CouponCode
    discount_type: Literal["percent", "fixed"] = "percent"
    value: Discount
    min_order_amount: LeastOrder = Decimal("0")
    usage_limit: Uses | None = None
    expires_at: datetime | None = None
    is_active: bool = True


class CouponUpdate(BaseModel):
    """A missing field means "leave it as it is"."""
    code: CouponCode = None
    discount_type: Literal["percent", "fixed"] = None
    value: Discount = None
    min_order_amount: LeastOrder = None
    usage_limit: Uses | None = None
    expires_at: datetime | None = None
    is_active: bool = None


class CouponOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    code: str
    discount_type: str
    value: Decimal
    min_order_amount: Decimal
    usage_limit: int | None = None
    expires_at: datetime | None = None
    is_active: bool
    used_count: int


class CouponValidateOut(BaseModel):
    valid: bool
    message: str
    discount_type: str | None = None
    value: Decimal | None = None


# ---------- FAQ / Policy ----------
class FAQCreate(BaseModel):
    question: str
    answer: str
    category: str | None = None
    is_active: bool = True
    sort_order: int = 0


class FAQOut(FAQCreate):
    model_config = ConfigDict(from_attributes=True)
    id: int


class FAQUpdate(BaseModel):
    question: str | None = None
    answer: str | None = None
    category: str | None = None
    is_active: bool | None = None
    sort_order: int | None = None


class PolicyOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    slug: str
    title: str
    body: str
    is_active: bool


# ---------- Homepage sections ----------
class HomepageSectionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    key: str
    title: str | None = None
    subtitle: str | None = None
    content: dict = {}
    is_active: bool
    sort_order: int


class HomepageSectionUpdate(BaseModel):
    title: str | None = None
    subtitle: str | None = None
    content: dict | None = None
    is_active: bool | None = None
    sort_order: int | None = None
