import hashlib
import hmac
import json
import logging
import secrets
from datetime import datetime, timezone
from decimal import ROUND_HALF_UP, Decimal

import razorpay
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request, status
from sqlalchemy import case, select, update
from sqlalchemy.orm import Session, selectinload

from app.api.deps import get_optional_customer
from app.core.config import settings
from app.core.database import get_db
from app.core.email import order_snapshot, send_order_emails
from app.models.catalog import Product, ProductVariant
from app.models.commerce import Coupon, Customer, Order, OrderItem
from app.schemas.order import (
    CheckoutRequest,
    OrderPublic,
    PaymentRefIn,
    RazorpayVerifyIn,
)

router = APIRouter(prefix="/orders", tags=["orders"])
log = logging.getLogger(__name__)

FREE_DELIVERY_THRESHOLD = Decimal("499")
DELIVERY_CHARGE = Decimal("99")  # applied when order subtotal is below the free-delivery threshold


def _order_number() -> str:
    return "VLL-" + secrets.token_hex(3).upper()


def use_stock_and_coupon(db: Session, order: Order) -> None:
    """Take a paid order's pieces out of stock and count its coupon. Called once per
    order, when it is paid: a checkout nobody finished must not use anything up."""
    for item in order.items:
        db.execute(
            update(Product)
            .where(Product.id == item.product_id)
            .values(stock=case((Product.stock > item.quantity, Product.stock - item.quantity), else_=0))
        )
    if order.coupon_id and order.discount_amount > 0:
        db.execute(update(Coupon).where(Coupon.id == order.coupon_id).values(used_count=Coupon.used_count + 1))


def return_stock_and_coupon(db: Session, order: Order) -> None:
    """The reverse, when a paid order is cancelled or its payment turns out to be a mistake."""
    for item in order.items:
        db.execute(update(Product).where(Product.id == item.product_id).values(stock=Product.stock + item.quantity))
    if order.coupon_id and order.discount_amount > 0:
        db.execute(update(Coupon).where(Coupon.id == order.coupon_id, Coupon.used_count > 0)
                   .values(used_count=Coupon.used_count - 1))


def coupon_problem(coupon: Coupon | None, amount: Decimal) -> str | None:
    """Why a coupon can't be used on an order of this size, in words for the shopper. None: it can."""
    if not coupon or not coupon.is_active:
        return "This coupon code isn't valid. Please check the spelling, or leave the box empty."
    ends = coupon.expires_at
    if ends and (ends if ends.tzinfo else ends.replace(tzinfo=timezone.utc)) < datetime.now(timezone.utc):
        return "This coupon code has expired. Please try another one, or leave the box empty."
    if coupon.usage_limit is not None and coupon.used_count >= coupon.usage_limit:
        return "This coupon code has already been used up. Please try another one, or leave the box empty."
    least = Decimal(str(coupon.min_order_amount))
    if amount < least:
        return f"This coupon code works on orders of ₹{least:,.0f} or more."
    return None


def _mark_paid(db: Session, order: Order, payment_id: str | None, background: BackgroundTasks) -> bool:
    """Flip an order to paid exactly once (safe if the browser and the webhook
    race) and queue the confirmation emails. Returns False if it was already paid."""
    res = db.execute(
        update(Order)
        .where(Order.id == order.id, Order.payment_status != "paid")
        .values(payment_status="paid", status="confirmed",
                payment_reference=payment_id or Order.payment_reference)
    )
    if res.rowcount != 1:
        db.commit()
        return False
    use_stock_and_coupon(db, order)
    db.commit()
    fresh = db.scalar(select(Order).options(selectinload(Order.items)).where(Order.id == order.id))
    background.add_task(send_order_emails, order_snapshot(fresh))
    return True


def _razorpay_client() -> razorpay.Client:
    return razorpay.Client(
        auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET)
    )


@router.post("", response_model=OrderPublic, status_code=status.HTTP_201_CREATED)
def create_order(
    payload: CheckoutRequest,
    db: Session = Depends(get_db),
    customer: Customer | None = Depends(get_optional_customer),
):
    if not payload.items:
        raise HTTPException(status_code=422, detail="Cart is empty")

    # Server-authoritative pricing.
    subtotal = Decimal("0")
    order_items: list[OrderItem] = []
    for item in payload.items:
        product = db.get(Product, item.product_id)
        if not product or not product.is_published:
            raise HTTPException(status_code=404, detail=f"Product {item.product_id} unavailable")
        if product.stock < item.quantity:
            raise HTTPException(
                status_code=409,
                detail=f"Only {product.stock} left of {product.name}. Please update your cart.",
            )
        # Products sold in options (size, flower count, ...) must name one, and
        # that option's own price is what the customer pays.
        variant = None
        if item.variant_id is not None:
            variant = db.get(ProductVariant, item.variant_id)
            if not variant or variant.product_id != product.id:
                raise HTTPException(status_code=422, detail=f"That option of {product.name} is no longer available")
        elif product.variants:
            raise HTTPException(status_code=422, detail=f"Please choose an option for {product.name}")
        base = variant.price_override if variant and variant.price_override is not None else product.price
        unit = Decimal(str(base))
        if product.discount_percent:
            # Whole rupees, rounded like the website does, so shoppers pay what they saw.
            unit = (unit * (Decimal(100) - product.discount_percent) / Decimal(100)).quantize(Decimal(1), ROUND_HALF_UP)
        subtotal += unit * item.quantity
        order_items.append(OrderItem(
            product_id=product.id,
            variant_id=variant.id if variant else None,
            product_name=(f"{product.name} — {variant.variant_name}" if variant else product.name)[:200],
            unit_price=unit,
            quantity=item.quantity,
        ))

    shipping = Decimal("0") if subtotal >= FREE_DELIVERY_THRESHOLD else DELIVERY_CHARGE

    # Coupon. A code that doesn't work stops the checkout with the reason, so
    # nobody pays the full price thinking they got a discount.
    discount = Decimal("0")
    coupon_obj = None
    code = (payload.coupon_code or "").strip().upper()
    if code:
        coupon_obj = db.scalar(select(Coupon).where(Coupon.code == code))
        problem = coupon_problem(coupon_obj, subtotal)
        if problem:
            raise HTTPException(status_code=422, detail=problem)
        if coupon_obj.discount_type == "percent":
            discount = (subtotal * Decimal(str(coupon_obj.value)) / Decimal(100)).quantize(Decimal("0.01"))
        else:
            discount = Decimal(str(coupon_obj.value))
        # Leave at least ₹1 to pay: Razorpay can't take a payment of nothing.
        discount = max(min(discount, subtotal, subtotal + shipping - 1), Decimal("0"))

    total = subtotal - discount + shipping

    # Create a Razorpay order (amount in paise = total * 100)
    rzp_client = _razorpay_client()
    amount_paise = int(total * 100)
    order_number = _order_number()
    try:
        rzp_order = rzp_client.order.create({
            "amount": amount_paise,
            "currency": "INR",
            "receipt": order_number,
            "notes": {
                "customer_name": payload.name,
                "customer_email": payload.email,
            },
        })
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Payment gateway error: {exc}") from exc

    order = Order(
        order_number=order_number,
        status="pending",
        payment_status="unpaid",
        subtotal=subtotal,
        discount_amount=discount,
        shipping_amount=shipping,
        total=total,
        coupon_id=coupon_obj.id if coupon_obj else None,
        customer_id=customer.id if customer else None,
        ship_name=payload.name,
        ship_email=payload.email,
        ship_phone=payload.phone,
        ship_address=payload.address,
        ship_city=payload.city,
        ship_state=payload.state,
        ship_pincode=payload.pincode,
        notes=payload.notes,
        razorpay_order_id=rzp_order["id"],
        items=order_items,
    )
    db.add(order)
    db.commit()

    order = db.scalar(select(Order).options(selectinload(Order.items)).where(Order.id == order.id))

    # Attach the public key transiently so the frontend can open the widget.
    result = OrderPublic.model_validate(order)
    result.razorpay_key_id = settings.RAZORPAY_KEY_ID
    return result


@router.post("/razorpay/webhook", include_in_schema=False)
async def razorpay_webhook(request: Request, background: BackgroundTasks, db: Session = Depends(get_db)):
    """Razorpay calls this on payment events, so an order is marked paid even
    if the customer closed the browser before the site could confirm it."""
    secret = settings.RAZORPAY_WEBHOOK_SECRET
    if not secret:
        raise HTTPException(status_code=503, detail="Webhook not configured")

    body = await request.body()
    expected = hmac.new(secret.encode(), body, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected, request.headers.get("X-Razorpay-Signature", "")):
        raise HTTPException(status_code=400, detail="Invalid webhook signature")

    try:
        event = json.loads(body)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid JSON")
    if event.get("event") not in ("payment.captured", "order.paid"):
        return {"status": "ignored"}

    payment = (event.get("payload", {}).get("payment") or {}).get("entity") or {}
    rzp_order_id = payment.get("order_id") or (
        (event.get("payload", {}).get("order") or {}).get("entity") or {}
    ).get("id")
    if not rzp_order_id:
        return {"status": "ignored"}

    order = db.scalar(select(Order).where(Order.razorpay_order_id == rzp_order_id))
    if not order:
        return {"status": "unknown order"}  # not ours; 200 so Razorpay stops retrying
    if order.payment_status == "paid":
        return {"status": "already paid"}

    if payment.get("amount") is not None and int(payment["amount"]) != int(Decimal(str(order.total)) * 100):
        log.warning("Webhook amount mismatch for %s: got %s paise", order.order_number, payment["amount"])
        return {"status": "amount mismatch"}

    if not _mark_paid(db, order, payment.get("id"), background):
        return {"status": "already paid"}
    log.info("Webhook marked %s paid", order.order_number)
    return {"status": "paid"}


@router.post("/{order_number}/payment/verify", response_model=OrderPublic)
def verify_payment(
    order_number: str,
    payload: RazorpayVerifyIn,
    background: BackgroundTasks,
    db: Session = Depends(get_db),
):
    """Verify the Razorpay payment signature returned by the frontend widget.
    On success marks the order as paid and confirmed."""
    order = db.scalar(
        select(Order).options(selectinload(Order.items)).where(Order.order_number == order_number)
    )
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    if order.payment_status == "paid":
        return order  # idempotent

    # The signature below only proves that a payment to this shop is real, so
    # make sure it is the payment for this order and not for a cheaper one.
    if payload.razorpay_order_id != order.razorpay_order_id:
        raise HTTPException(status_code=400, detail="Payment verification failed — this payment is for another order")

    # HMAC-SHA256 signature check
    msg = f"{payload.razorpay_order_id}|{payload.razorpay_payment_id}"
    expected = hmac.new(
        settings.RAZORPAY_KEY_SECRET.encode(),
        msg.encode(),
        hashlib.sha256,
    ).hexdigest()

    if not hmac.compare_digest(expected, payload.razorpay_signature):
        raise HTTPException(status_code=400, detail="Payment verification failed — invalid signature")

    _mark_paid(db, order, payload.razorpay_payment_id, background)

    order = db.scalar(
        select(Order).options(selectinload(Order.items)).where(Order.id == order.id)
    )
    return order


@router.post("/{order_number}/payment", response_model=OrderPublic)
def submit_payment_reference(
    order_number: str, payload: PaymentRefIn, db: Session = Depends(get_db)
):
    """Legacy: customer submits a UPI UTR reference manually.
    Kept for admin/fallback use. Marks the order as 'verifying'."""
    order = db.scalar(select(Order).where(Order.order_number == order_number))
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if order.payment_status != "paid":  # never undo a finished payment
        order.payment_reference = payload.reference.strip()
        order.payment_status = "verifying"
        db.commit()
    order = db.scalar(
        select(Order).options(selectinload(Order.items)).where(Order.id == order.id)
    )
    return order


@router.get("/{order_number}", response_model=OrderPublic)
def get_order(order_number: str, db: Session = Depends(get_db)):
    order = db.scalar(
        select(Order).options(selectinload(Order.items)).where(Order.order_number == order_number)
    )
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    return order
