from __future__ import annotations

from decimal import Decimal
from typing import Annotated

from pydantic import BaseModel, BeforeValidator, ConfigDict, Field


# Checks for what the admin panel sends. Only on the "In" shapes: something odd
# that is already in the database must never stop a page from loading.
def _tidy(v):
    """A form box left empty arrives as "": store nothing, so two pieces can both have no SKU."""
    return (v.strip() or None) if isinstance(v, str) else v


_Tidy = BeforeValidator(_tidy)
Name = Annotated[str, Field(min_length=1, max_length=200), _Tidy]
MaybeText = Annotated[str | None, _Tidy]
Address = Annotated[str, Field(max_length=140, pattern=r"^[a-z0-9]+(-[a-z0-9]+)*$"), _Tidy]
Price = Annotated[Decimal, Field(ge=0, lt=10_000_000, decimal_places=2)]
OptionPrice = Annotated[Decimal, Field(gt=0, lt=10_000_000, decimal_places=2)]
Percent = Annotated[int, Field(ge=0, le=99)]
Count = Annotated[int, Field(ge=0, le=1_000_000)]
Label = Annotated[str, Field(min_length=1, max_length=60), _Tidy]


# ---------- Category ----------
class CategoryBase(BaseModel):
    name: str
    slug: str
    description: str | None = None
    image_url: str | None = None
    emoji: str | None = None
    is_active: bool = True
    sort_order: int = 0


class CategoryCreate(CategoryBase):
    name: Name
    slug: Address
    emoji: MaybeText = None


# In the "Update" shapes a missing field means "leave it as it is". Fields without
# "| None" may be missing, but may not be emptied.
class CategoryUpdate(BaseModel):
    name: Name = None
    slug: Address = None
    description: str | None = None
    image_url: MaybeText = None
    emoji: MaybeText = None
    is_active: bool = None
    sort_order: int = None


class CategoryOut(CategoryBase):
    model_config = ConfigDict(from_attributes=True)
    id: int


class CategoryMini(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    slug: str
    emoji: str | None = None


# ---------- SubCategory ----------
class SubCategoryBase(BaseModel):
    name: str
    slug: str
    category_id: int
    is_active: bool = True


class SubCategoryCreate(SubCategoryBase):
    pass


class SubCategoryOut(SubCategoryBase):
    model_config = ConfigDict(from_attributes=True)
    id: int


# ---------- Collection ----------
class CollectionBase(BaseModel):
    name: str
    slug: str
    description: str | None = None
    image_url: str | None = None
    is_featured: bool = False


class CollectionCreate(CollectionBase):
    pass


class CollectionOut(CollectionBase):
    model_config = ConfigDict(from_attributes=True)
    id: int


# ---------- Color / Size ----------
class ColorCreate(BaseModel):
    name: str
    slug: str
    hex_code: str | None = None


class ColorOut(ColorCreate):
    model_config = ConfigDict(from_attributes=True)
    id: int


class SizeCreate(BaseModel):
    name: str
    label: str | None = None
    sort_order: int = 0


class SizeOut(SizeCreate):
    model_config = ConfigDict(from_attributes=True)
    id: int


# ---------- Product images / variants ----------
class ProductImageIn(BaseModel):
    url: str
    public_id: str | None = None
    alt_text: str | None = None
    is_primary: bool = False
    sort_order: int = 0


class ProductImageOut(ProductImageIn):
    model_config = ConfigDict(from_attributes=True)
    id: int


class OptionValue(BaseModel):
    """One thing to choose, e.g. "Small" or "Pink"."""
    name: Label
    # Money is only for the admin form, which works out each variant's price from it:
    # one list says what the piece costs, the others can add something to that.
    price: Annotated[float, Field(gt=0, lt=10_000_000)] | None = None
    extra: Annotated[float, Field(ge=0, lt=10_000_000)] | None = None
    hex: Annotated[str, Field(pattern=r"^#[0-9a-fA-F]{6}$")] | None = None  # a colour's dot
    image_url: MaybeText = None
    image_public_id: MaybeText = None


class OptionList(BaseModel):
    """One question on the product page, e.g. "Size", with its answers."""
    name: Label
    values: Annotated[list[OptionValue], Field(min_length=1)]


class Detail(BaseModel):
    """One more line in the facts on the product page, e.g. "Flowers: 5 roses"."""
    label: Label
    value: Annotated[str, Field(min_length=1, max_length=500), _Tidy]


class ProductVariantIn(BaseModel):
    id: int | None = None  # an option this product already has; new options have none
    variant_name: Name  # what the shopper picks, e.g. "Small" or "Small, Pink"
    color_label: MaybeText = None  # what is being chosen, e.g. "Size"
    picks: list[str] | None = None  # one value from each of the product's options
    image_url: MaybeText = None
    image_public_id: MaybeText = None
    sku: MaybeText = None
    price_override: OptionPrice | None = None  # none = the product's own price
    quantity: int = 0  # kept for old requests; orders use the product's stock


class ProductVariantOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    variant_name: str
    color_label: str | None = None
    picks: list[str] | None = None
    image_url: str | None = None
    image_public_id: str | None = None
    sku: str | None = None
    price_override: Decimal | None = None


# ---------- Product ----------
class ProductBase(BaseModel):
    name: str
    slug: str
    short_description: str | None = None
    long_description: str | None = None
    price: Decimal
    discount_percent: int = 0
    sku: str | None = None
    stock: int = 0
    category_id: int | None = None
    subcategory_id: int | None = None
    collection_id: int | None = None
    tags: list[str] = []
    material: str | None = None
    weight: str | None = None
    dimensions: str | None = None
    care_instructions: str | None = None
    is_featured: bool = False
    is_trending: bool = False
    is_best_seller: bool = False
    is_new_arrival: bool = False
    is_published: bool = True
    meta_title: str | None = None
    meta_description: str | None = None
    alt_text: str | None = None
    details: list[dict] | None = None
    options: list[dict] | None = None


class ProductCreate(ProductBase):
    name: Name
    slug: Address
    price: Price
    discount_percent: Percent = 0
    sku: MaybeText = None
    stock: Count = 0
    details: list[Detail] | None = None
    images: list[ProductImageIn] = []
    options: list[OptionList] | None = None
    variants: list[ProductVariantIn] = []


class ProductUpdate(BaseModel):
    name: Name = None
    slug: Address = None
    short_description: str | None = None
    long_description: str | None = None
    price: Price = None
    discount_percent: Percent = None
    sku: MaybeText = None
    stock: Count = None
    category_id: int | None = None
    subcategory_id: int | None = None
    collection_id: int | None = None
    tags: list[str] = None
    material: str | None = None
    weight: str | None = None
    dimensions: str | None = None
    care_instructions: str | None = None
    is_featured: bool = None
    is_trending: bool = None
    is_best_seller: bool = None
    is_new_arrival: bool = None
    is_published: bool = None
    meta_title: str | None = None
    meta_description: str | None = None
    alt_text: str | None = None
    # When provided, each replaces the product's whole list. Options are only read
    # together with the variants, which are their combinations.
    details: list[Detail] | None = None
    images: list[ProductImageIn] | None = None
    options: list[OptionList] | None = None
    variants: list[ProductVariantIn] | None = None


class ProductOut(ProductBase):
    model_config = ConfigDict(from_attributes=True)
    id: int
    category: CategoryMini | None = None
    images: list[ProductImageOut] = []
    variants: list[ProductVariantOut] = []


class ProductListOut(BaseModel):
    """Lightweight shape for grids."""
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    slug: str
    price: Decimal
    discount_percent: int
    short_description: str | None = None
    stock: int
    tags: list[str] | None = None  # also says which gift pages a piece was added to
    is_featured: bool
    is_trending: bool
    is_best_seller: bool
    is_new_arrival: bool
    category: CategoryMini | None = None
    images: list[ProductImageOut] = []
    options: list[dict] | None = None
    variants: list[ProductVariantOut] = []


class AdminProductOut(ProductListOut):
    """The admin panel also needs to know which pieces are hidden from the shop."""
    is_published: bool
    sku: str | None = None


class Paginated(BaseModel):
    items: list[ProductListOut]
    total: int
    page: int
    page_size: int
