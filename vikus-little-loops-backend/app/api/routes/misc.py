from decimal import Decimal

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Response, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.deps import get_current_admin
from app.api.routes.orders import coupon_problem
from app.core.database import get_db
from app.core.email import send_contact_email, send_custom_order_email
from app.models.admin import Admin
from app.models.commerce import Coupon, CustomOrder
from app.models.content import FAQ, Newsletter, Policy, Review
from app.schemas.misc import (
    ContactIn,
    CouponCreate,
    CouponOut,
    CouponValidateOut,
    CustomOrderCreate,
    CustomOrderOut,
    FAQCreate,
    FAQOut,
    FAQUpdate,
    NewsletterIn,
    NewsletterOut,
    PolicyOut,
    ReviewCreate,
    ReviewOut,
)

router = APIRouter(tags=["misc"])


# ---------------- Reviews ----------------
@router.get("/reviews", response_model=list[ReviewOut])
def list_reviews(product_id: int, response: Response, db: Session = Depends(get_db)):
    response.headers["Cache-Control"] = "no-store"
    return db.scalars(
        select(Review)
        .where(Review.product_id == product_id, Review.is_approved.is_(True))
        .order_by(Review.created_at.desc())
    ).all()


@router.post("/reviews", response_model=ReviewOut, status_code=status.HTTP_201_CREATED)
def create_review(payload: ReviewCreate, db: Session = Depends(get_db)):
    if not (1 <= payload.rating <= 5):
        raise HTTPException(status_code=422, detail="Rating must be 1–5")
    obj = Review(**payload.model_dump())  # awaits admin approval
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return obj


@router.get("/reviews/featured", response_model=list[ReviewOut])
def featured_reviews(response: Response, limit: int = 8, db: Session = Depends(get_db)):
    """Public — approved general reviews (not tied to a product) for homepage testimonials.
    Product-specific reviews are shown on that product's page only, via GET /reviews."""
    response.headers["Cache-Control"] = "no-store"
    return db.scalars(
        select(Review)
        .where(Review.is_approved.is_(True), Review.product_id.is_(None))
        .order_by(Review.rating.desc(), Review.created_at.desc())
        .limit(min(limit, 20))
    ).all()


# ---------------- Custom orders ----------------
@router.post("/custom-orders", response_model=CustomOrderOut, status_code=status.HTTP_201_CREATED)
def submit_custom_order(payload: CustomOrderCreate, background: BackgroundTasks, db: Session = Depends(get_db)):
    obj = CustomOrder(**payload.model_dump())
    db.add(obj)
    db.commit()
    db.refresh(obj)
    background.add_task(send_custom_order_email, payload.model_dump())
    return obj


# ---------------- Contact form ----------------
@router.post("/contact", status_code=status.HTTP_202_ACCEPTED)
def contact(payload: ContactIn, background: BackgroundTasks):
    # Bots fill every field, including the hidden one; pretend it worked.
    if not payload.website:
        background.add_task(send_contact_email, payload.name.strip(), payload.email, payload.message.strip())
    return {"ok": True}


@router.get("/custom-orders", response_model=list[CustomOrderOut])
def list_custom_orders(db: Session = Depends(get_db), _: Admin = Depends(get_current_admin)):
    return db.scalars(select(CustomOrder).order_by(CustomOrder.created_at.desc())).all()


# ---------------- Newsletter ----------------
@router.post("/newsletter", response_model=NewsletterOut, status_code=status.HTTP_201_CREATED)
def subscribe(payload: NewsletterIn, db: Session = Depends(get_db)):
    existing = db.scalar(select(Newsletter).where(Newsletter.email == payload.email))
    if existing:
        existing.is_subscribed = True
        db.commit()
        db.refresh(existing)
        return existing
    obj = Newsletter(email=payload.email)
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return obj


# ---------------- Coupons ----------------
@router.get("/coupons/validate", response_model=CouponValidateOut)
def validate_coupon(code: str, order_amount: float = 0, db: Session = Depends(get_db)):
    c = db.scalar(select(Coupon).where(Coupon.code == code.strip().upper()))
    problem = coupon_problem(c, Decimal(str(order_amount)))
    if problem:
        return CouponValidateOut(valid=False, message=problem)
    return CouponValidateOut(valid=True, message="Applied!", discount_type=c.discount_type, value=c.value)


def check_coupon(db: Session, coupon: Coupon) -> None:
    if db.scalar(select(Coupon.id).where(Coupon.code == coupon.code, Coupon.id != (coupon.id or 0))):
        raise HTTPException(status_code=409, detail=f"There is already a coupon called {coupon.code}.")
    if coupon.discount_type == "percent" and coupon.value > 99:
        raise HTTPException(status_code=422, detail="A percentage coupon can take off 99% at most.")


@router.post("/coupons", response_model=CouponOut, status_code=status.HTTP_201_CREATED)
def create_coupon(payload: CouponCreate, db: Session = Depends(get_db), _: Admin = Depends(get_current_admin)):
    obj = Coupon(**payload.model_dump())
    check_coupon(db, obj)
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return obj


# ---------------- FAQs / Policies ----------------
@router.get("/faqs", response_model=list[FAQOut])
def list_faqs(db: Session = Depends(get_db)):
    return db.scalars(
        select(FAQ).where(FAQ.is_active.is_(True)).order_by(FAQ.sort_order, FAQ.id)
    ).all()


@router.post("/faqs", response_model=FAQOut, status_code=status.HTTP_201_CREATED)
def create_faq(payload: FAQCreate, db: Session = Depends(get_db), _: Admin = Depends(get_current_admin)):
    obj = FAQ(**payload.model_dump())
    if "sort_order" not in payload.model_fields_set:  # new questions go to the end
        obj.sort_order = (db.scalar(select(func.max(FAQ.sort_order))) or 0) + 1
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return obj


@router.patch("/faqs/{faq_id}", response_model=FAQOut)
def update_faq(
    faq_id: int,
    payload: FAQUpdate,
    db: Session = Depends(get_db),
    _: Admin = Depends(get_current_admin),
):
    obj = db.get(FAQ, faq_id)
    if not obj:
        raise HTTPException(status_code=404, detail="FAQ not found")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(obj, field, value)
    db.commit()
    db.refresh(obj)
    return obj


@router.delete("/faqs/{faq_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_faq(faq_id: int, db: Session = Depends(get_db), _: Admin = Depends(get_current_admin)):
    obj = db.get(FAQ, faq_id)
    if not obj:
        raise HTTPException(status_code=404, detail="FAQ not found")
    db.delete(obj)
    db.commit()


@router.get("/policies/{slug}", response_model=PolicyOut)
def get_policy(slug: str, db: Session = Depends(get_db)):
    obj = db.scalar(select(Policy).where(Policy.slug == slug, Policy.is_active.is_(True)))
    if not obj:
        raise HTTPException(status_code=404, detail="Policy not found")
    return obj
