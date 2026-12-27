from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import get_current_admin
from app.core.database import get_db
from app.models.admin import Admin
from app.models.catalog import Inventory, Product, ProductImage, ProductVariant
from app.schemas.catalog import (
    OptionList,
    Paginated,
    ProductCreate,
    ProductOut,
    ProductUpdate,
    ProductVariantIn,
)

router = APIRouter(prefix="/products", tags=["products"])

_loaders = (
    selectinload(Product.images),
    selectinload(Product.variants),
    selectinload(Product.category),
)


# ---------------- Public ----------------
@router.get("", response_model=Paginated)
def list_products(
    db: Session = Depends(get_db),
    page: int = Query(1, ge=1),
    page_size: int = Query(12, ge=1, le=100),
    category_id: int | None = None,
    collection_id: int | None = None,
    search: str | None = None,
    featured: bool | None = None,
    trending: bool | None = None,
    best_seller: bool | None = None,
    new_arrival: bool | None = None,
    in_stock: bool | None = None,
    min_price: float | None = None,
    max_price: float | None = None,
    sort: str = Query("featured", pattern="^(featured|newest|price_asc|price_desc|best_selling)$"),
):
    stmt = select(Product).where(Product.is_published.is_(True))
    if category_id:
        stmt = stmt.where(Product.category_id == category_id)
    if collection_id:
        stmt = stmt.where(Product.collection_id == collection_id)
    if search:
        stmt = stmt.where(Product.name.ilike(f"%{search}%"))
    if featured is not None:
        stmt = stmt.where(Product.is_featured.is_(featured))
    if trending is not None:
        stmt = stmt.where(Product.is_trending.is_(trending))
    if best_seller is not None:
        stmt = stmt.where(Product.is_best_seller.is_(best_seller))
    if new_arrival is not None:
        stmt = stmt.where(Product.is_new_arrival.is_(new_arrival))
    if in_stock:
        stmt = stmt.where(Product.stock > 0)
    if min_price is not None:
        stmt = stmt.where(Product.price >= min_price)
    if max_price is not None:
        stmt = stmt.where(Product.price <= max_price)

    if sort == "price_asc":
        stmt = stmt.order_by(Product.price.asc())
    elif sort == "price_desc":
        stmt = stmt.order_by(Product.price.desc())
    elif sort == "newest":
        stmt = stmt.order_by(Product.created_at.desc())
    elif sort == "best_selling":
        stmt = stmt.order_by(Product.is_best_seller.desc(), Product.created_at.desc())
    else:  # featured
        stmt = stmt.order_by(Product.is_featured.desc(), Product.created_at.desc())
    # Tiebreaker: many products share a created_at (bulk imports), and without a
    # unique last key Postgres may return the same row on two pages.
    stmt = stmt.order_by(Product.id.desc())

    total = db.scalar(select(func.count()).select_from(stmt.subquery())) or 0
    rows = db.scalars(
        stmt.options(selectinload(Product.images), selectinload(Product.category),
                     selectinload(Product.variants))
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()
    return Paginated(items=rows, total=total, page=page, page_size=page_size)


@router.get("/{slug}", response_model=ProductOut)
def get_product(slug: str, db: Session = Depends(get_db)):
    product = db.scalar(select(Product).options(*_loaders).where(Product.slug == slug))
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product


# ---------------- Admin ----------------
def _check(db: Session, product: Product) -> None:
    """Say what is wrong in plain words instead of letting the database refuse it."""
    for column, value, text in (
        (Product.slug, product.slug, "Another piece (maybe a hidden one) already uses this web address. Please change it a little."),
        (Product.sku, product.sku, "Another piece already uses this SKU. Each piece needs its own, or none."),
    ):
        if value and db.scalar(select(Product.id).where(column == value, Product.id != (product.id or 0))):
            raise HTTPException(status_code=409, detail=text)
    if product.is_published and not product.price:
        raise HTTPException(status_code=422, detail="Set a price first, or hide the piece from the shop until it has one.")


def _save_options(db: Session, product: Product, lists: list[OptionList] | None, wanted: list[ProductVariantIn]) -> None:
    """Make what shoppers can choose exactly this: the lists on the product page (none: one
    list, made of the variants themselves) and every combination that can be bought.
    Variants that stay keep their id, because shoppers' carts and past orders point at it."""
    names = [w.variant_name.casefold() for w in wanted]
    if len(set(names)) < len(names):
        raise HTTPException(status_code=422, detail="Two options have the same name. Please give each one its own name.")
    lists = lists if wanted and lists else []
    answers = [{value.name for value in one.values} for one in lists]
    for w in wanted:
        picks = (w.picks or []) if lists else []
        if len(picks) != len(lists) or any(pick not in known for pick, known in zip(picks, answers)):
            raise HTTPException(status_code=422, detail=f"The option “{w.variant_name}” doesn't match the lists. Please reload this page and try again.")
    product.options = [one.model_dump(exclude_none=True) for one in lists] or None
    sent = {w.id for w in wanted}
    stay = {}
    for option in list(product.variants):
        if option.id in sent:
            stay[option.id] = option
            option.variant_name = f"~{option.id}"  # frees the old names, so two options can swap theirs
        else:
            product.variants.remove(option)
    db.flush()
    for w in wanted:
        data = w.model_dump(exclude_unset=True, exclude={"id", "quantity"}) | {"picks": w.picks if lists else None}
        option = stay.pop(w.id, None)
        if option:
            for field, value in data.items():
                setattr(option, field, value)
        else:
            product.variants.append(ProductVariant(**data, inventory=Inventory(quantity=w.quantity)))


@router.post("", response_model=ProductOut, status_code=status.HTTP_201_CREATED)
def create_product(
    payload: ProductCreate,
    db: Session = Depends(get_db),
    _: Admin = Depends(get_current_admin),
):
    data = payload.model_dump(exclude={"images", "options", "variants"})
    product = Product(**data)
    _check(db, product)
    db.add(product)
    db.flush()  # get product.id

    for img in payload.images:
        db.add(ProductImage(product_id=product.id, **img.model_dump()))
    _save_options(db, product, payload.options, payload.variants)

    db.commit()
    product = db.scalar(select(Product).options(*_loaders).where(Product.id == product.id))
    return product


@router.patch("/{product_id}", response_model=ProductOut)
def update_product(
    product_id: int,
    payload: ProductUpdate,
    db: Session = Depends(get_db),
    _: Admin = Depends(get_current_admin),
):
    product = db.get(Product, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    data = payload.model_dump(exclude_unset=True, exclude={"options", "variants"})
    new_images = data.pop("images", None)
    for field, value in data.items():
        setattr(product, field, value)
    _check(db, product)

    # Replace the full image set when provided.
    if new_images is not None:
        for img in list(product.images):
            db.delete(img)
        db.flush()
        for i, img in enumerate(new_images):
            payload_img = {**img, "sort_order": img.get("sort_order", i)}
            db.add(ProductImage(product_id=product.id, **payload_img))
    if payload.variants is not None:
        _save_options(db, product, payload.options, payload.variants)

    db.commit()
    product = db.scalar(select(Product).options(*_loaders).where(Product.id == product_id))
    return product


@router.delete("/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_product(
    product_id: int,
    db: Session = Depends(get_db),
    _: Admin = Depends(get_current_admin),
):
    product = db.get(Product, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    db.delete(product)
    db.commit()
