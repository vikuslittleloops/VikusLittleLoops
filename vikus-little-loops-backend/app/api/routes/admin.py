from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.api.deps import get_current_admin
from app.api.routes.misc import check_coupon
from app.api.routes.orders import return_stock_and_coupon, use_stock_and_coupon
from app.core.database import get_db
from app.models.admin import Admin
from app.models.catalog import Category, Product
from app.models.commerce import Coupon, CustomOrder, Customer, Order
from app.models.content import Newsletter, Review
from app.schemas.admin import CustomerOut, CustomOrderStatusUpdate, OrderOut, PaymentUpdate, StatusUpdate
from app.schemas.catalog import AdminProductOut
from app.schemas.misc import AdminReviewOut, CouponOut, CouponUpdate, ReviewCreate, ReviewOut, SubscriberOut

router = APIRouter(prefix="/admin", tags=["admin"])

IST = timezone(timedelta(hours=5, minutes=30))  # the shop's days start at midnight in India


def _in_india(moment: datetime) -> datetime:
    return (moment if moment.tzinfo else moment.replace(tzinfo=timezone.utc)).astimezone(IST)


# ---------------- Dashboard stats ----------------
@router.get("/stats")
def stats(db: Session = Depends(get_db), _: Admin = Depends(get_current_admin)):
    def count(model, *where) -> int:
        return db.scalar(select(func.count(model.id)).where(*where)) or 0

    # Orders exist from the moment the payment window opens; only paid ones earned money.
    paid = Order.payment_status == "paid"
    earned = (paid, Order.status != "cancelled")
    in_shop = Product.is_published.is_(True)
    revenue = db.scalar(select(func.coalesce(func.sum(Order.total), 0)).where(*earned)) or 0

    # Revenue series — last 7 days, in India's days
    midnight = datetime.now(IST).replace(hour=0, minute=0, second=0, microsecond=0)
    week = {(midnight - timedelta(days=i)).date(): [0.0, 0] for i in range(6, -1, -1)}
    since = (midnight - timedelta(days=6)).astimezone(timezone.utc)
    for when, total in db.execute(select(Order.created_at, Order.total).where(*earned, Order.created_at >= since)):
        day = week.get(_in_india(when).date())
        if day:
            day[0] += float(total)
            day[1] += 1

    # What stage the paid orders are at
    rows = db.execute(select(Order.status, func.count(Order.id)).where(paid).group_by(Order.status)).all()

    recent_orders = db.scalars(select(Order).order_by(Order.created_at.desc()).limit(5)).all()
    recent_custom = db.scalars(select(CustomOrder).order_by(CustomOrder.created_at.desc()).limit(5)).all()

    return {
        "cards": {
            "products": count(Product),
            "published_products": count(Product, in_shop),
            "orders": count(Order),
            "paid_orders": count(Order, *earned),
            "unpaid_orders": count(Order, Order.payment_status != "paid", Order.status != "cancelled"),
            "to_make": count(Order, *earned, Order.status.in_(("pending", "confirmed", "crafting"))),
            "customers": count(Customer),
            "categories": count(Category),
            "revenue": float(revenue),
            "low_stock": count(Product, in_shop, Product.stock <= 3),
            "new_custom_orders": count(CustomOrder, CustomOrder.status == "new"),
            "pending_reviews": count(Review, Review.is_approved.is_(False)),
        },
        "revenue_series": [
            {"date": day.strftime("%b %d"), "day": day.isoformat(), "revenue": round(money, 2), "orders": orders}
            for day, (money, orders) in week.items()
        ],
        "status_breakdown": [{"status": s, "count": c} for s, c in rows],
        "recent_orders": [
            {"id": o.id, "order_number": o.order_number, "name": o.ship_name, "total": float(o.total),
             "status": o.status, "payment_status": o.payment_status, "created_at": o.created_at.isoformat()}
            for o in recent_orders
        ],
        "recent_custom_orders": [
            {"id": c.id, "name": c.name, "status": c.status,
             "created_at": c.created_at.isoformat()}
            for c in recent_custom
        ],
    }


# ---------------- Admin product list (incl. hidden ones) ----------------
@router.get("/products", response_model=list[AdminProductOut])
def admin_products(db: Session = Depends(get_db), _: Admin = Depends(get_current_admin)):
    return db.scalars(
        select(Product)
        .options(selectinload(Product.images), selectinload(Product.category), selectinload(Product.variants))
        .order_by(Product.created_at.desc(), Product.id.desc())
    ).all()


# ---------------- Orders ----------------
@router.get("/orders", response_model=list[OrderOut])
def admin_orders(db: Session = Depends(get_db), _: Admin = Depends(get_current_admin)):
    return db.scalars(
        select(Order).options(selectinload(Order.items)).order_by(Order.created_at.desc())
    ).all()


def _change_order(db: Session, order_id: int, field: str, value: str) -> Order:
    """A paid order that isn't cancelled keeps its pieces out of stock and its coupon
    counted. Any change that starts or ends that takes or returns them, once."""
    order = db.get(Order, order_id, with_for_update=True)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    def holds() -> bool:
        return order.payment_status == "paid" and order.status != "cancelled"

    before = holds()
    setattr(order, field, value)
    # Confirm the order automatically once payment is verified.
    if field == "payment_status" and value == "paid" and order.status == "pending":
        order.status = "confirmed"
    if holds() and not before:
        use_stock_and_coupon(db, order)
    elif before and not holds():
        return_stock_and_coupon(db, order)
    db.commit()
    return db.scalar(select(Order).options(selectinload(Order.items)).where(Order.id == order_id))


@router.patch("/orders/{order_id}/status", response_model=OrderOut)
def update_order_status(
    order_id: int, payload: StatusUpdate,
    db: Session = Depends(get_db), _: Admin = Depends(get_current_admin),
):
    return _change_order(db, order_id, "status", payload.status)


@router.patch("/orders/{order_id}/payment", response_model=OrderOut)
def update_order_payment(
    order_id: int, payload: PaymentUpdate,
    db: Session = Depends(get_db), _: Admin = Depends(get_current_admin),
):
    return _change_order(db, order_id, "payment_status", payload.payment_status)


# ---------------- Customers ----------------
@router.get("/customers", response_model=list[CustomerOut])
def admin_customers(db: Session = Depends(get_db), _: Admin = Depends(get_current_admin)):
    return db.scalars(select(Customer).order_by(Customer.created_at.desc())).all()


@router.get("/newsletter", response_model=list[SubscriberOut])
def admin_newsletter(db: Session = Depends(get_db), _: Admin = Depends(get_current_admin)):
    return db.scalars(
        select(Newsletter).where(Newsletter.is_subscribed.is_(True)).order_by(Newsletter.created_at.desc(), Newsletter.id.desc())
    ).all()


# ---------------- Coupons (new ones: POST /coupons) ----------------
@router.get("/coupons", response_model=list[CouponOut])
def admin_coupons(db: Session = Depends(get_db), _: Admin = Depends(get_current_admin)):
    return db.scalars(select(Coupon).order_by(Coupon.created_at.desc(), Coupon.id.desc())).all()


@router.patch("/coupons/{coupon_id}", response_model=CouponOut)
def update_coupon(
    coupon_id: int, payload: CouponUpdate,
    db: Session = Depends(get_db), _: Admin = Depends(get_current_admin),
):
    coupon = db.get(Coupon, coupon_id)
    if not coupon:
        raise HTTPException(status_code=404, detail="Coupon not found")
    data = payload.model_dump(exclude_unset=True)
    for field, value in data.items():
        setattr(coupon, field, value)
    if data.keys() - {"is_active"}:  # an old, odd coupon can always be switched off
        check_coupon(db, coupon)
    db.commit()
    db.refresh(coupon)
    return coupon


@router.delete("/coupons/{coupon_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_coupon(coupon_id: int, db: Session = Depends(get_db), _: Admin = Depends(get_current_admin)):
    coupon = db.get(Coupon, coupon_id)
    if not coupon:
        raise HTTPException(status_code=404, detail="Coupon not found")
    db.delete(coupon)
    db.commit()


# ---------------- Reviews moderation ----------------
@router.get("/reviews", response_model=list[AdminReviewOut])
def admin_reviews(db: Session = Depends(get_db), _: Admin = Depends(get_current_admin)):
    return db.scalars(
        select(Review).options(selectinload(Review.product)).order_by(Review.created_at.desc())
    ).all()


@router.post("/reviews", response_model=ReviewOut, status_code=status.HTTP_201_CREATED)
def create_review_as_admin(
    payload: ReviewCreate, db: Session = Depends(get_db), _: Admin = Depends(get_current_admin)
):
    """Admin-created review — approved immediately, shows on the storefront."""
    if not (1 <= payload.rating <= 5):
        raise HTTPException(status_code=422, detail="Rating must be 1–5")
    if payload.product_id is not None and not db.get(Product, payload.product_id):
        raise HTTPException(status_code=404, detail="Product not found")
    obj = Review(**payload.model_dump(), is_approved=True)
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return obj


@router.patch("/reviews/{review_id}/approve", response_model=ReviewOut)
def approve_review(
    review_id: int, db: Session = Depends(get_db), _: Admin = Depends(get_current_admin)
):
    review = db.get(Review, review_id)
    if not review:
        raise HTTPException(status_code=404, detail="Review not found")
    review.is_approved = not review.is_approved
    db.commit()
    db.refresh(review)
    return review


@router.delete("/reviews/{review_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_review(review_id: int, db: Session = Depends(get_db), _: Admin = Depends(get_current_admin)):
    review = db.get(Review, review_id)
    if not review:
        raise HTTPException(status_code=404, detail="Review not found")
    db.delete(review)
    db.commit()


# ---------------- Custom order status ----------------
@router.patch("/custom-orders/{co_id}/status")
def update_custom_order_status(
    co_id: int, payload: CustomOrderStatusUpdate,
    db: Session = Depends(get_db), _: Admin = Depends(get_current_admin),
):
    co = db.get(CustomOrder, co_id)
    if not co:
        raise HTTPException(status_code=404, detail="Custom order not found")
    co.status = payload.status
    db.commit()
    return {"id": co.id, "status": co.status}
