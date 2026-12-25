import secrets
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select, update
from sqlalchemy.orm import Session, selectinload

from app.api.deps import get_current_customer
from app.core.config import settings
from app.core.database import get_db
from app.core.email import send_password_reset_email, send_verification_email
from app.core.security import create_access_token, hash_password, verify_password
from app.models.commerce import Customer, Order
from app.schemas.customer import (
    CustomerLogin,
    CustomerProfile,
    CustomerRegister,
    CustomerToken,
    CustomerUpdate,
    EmailVerifyIn,
    ForgotPasswordIn,
    GoogleAuthRequest,
    ResetPasswordIn,
)
from app.schemas.order import OrderPublic

router = APIRouter(prefix="/customer", tags=["customer"])

VERIFICATION_EXPIRE_HOURS = 24
RESET_EXPIRE_HOURS = 1


def _new_token() -> str:
    return secrets.token_urlsafe(32)


def _claim_guest_orders(db: Session, customer: Customer):
    """Attach any guest orders placed with this email to the account, once the
    customer has proved the address is theirs (else anyone could sign up with it)."""
    if not customer.is_email_verified:
        return
    db.execute(
        update(Order)
        .where(Order.customer_id.is_(None), func.lower(Order.ship_email) == customer.email.lower())
        .values(customer_id=customer.id)
    )
    db.commit()


def _token_for(customer: Customer) -> CustomerToken:
    token = create_access_token(customer.id, extra={"role": "customer"})
    return CustomerToken(access_token=token)


@router.post("/register", response_model=CustomerToken, status_code=status.HTTP_201_CREATED)
def register(payload: CustomerRegister, db: Session = Depends(get_db)):
    if db.scalar(select(Customer).where(Customer.email == payload.email)):
        raise HTTPException(status_code=409, detail="An account with this email already exists")
    customer = Customer(
        name=payload.name,
        email=payload.email,
        phone=payload.phone,
        hashed_password=hash_password(payload.password),
        email_verification_token=_new_token(),
        email_verification_expires=datetime.now(timezone.utc) + timedelta(hours=VERIFICATION_EXPIRE_HOURS),
    )
    db.add(customer)
    db.commit()
    db.refresh(customer)
    try:
        send_verification_email(customer.email, customer.name, customer.email_verification_token)
    except Exception:
        pass  # never block signup on an email-delivery failure
    return _token_for(customer)


@router.post("/login", response_model=CustomerToken)
def login(payload: CustomerLogin, db: Session = Depends(get_db)):
    customer = db.scalar(select(Customer).where(Customer.email == payload.email))
    if not customer or not customer.hashed_password or not verify_password(payload.password, customer.hashed_password):
        raise HTTPException(status_code=401, detail="Incorrect email or password")
    if not customer.is_active:
        raise HTTPException(status_code=403, detail="Account disabled")
    _claim_guest_orders(db, customer)
    return _token_for(customer)


@router.post("/google", response_model=CustomerToken)
def google_login(payload: GoogleAuthRequest, db: Session = Depends(get_db)):
    if not settings.GOOGLE_CLIENT_ID:
        raise HTTPException(status_code=400, detail="Google sign-in is not configured")
    try:
        from google.auth.transport import requests as g_requests
        from google.oauth2 import id_token as g_id_token

        info = g_id_token.verify_oauth2_token(
            payload.credential, g_requests.Request(), settings.GOOGLE_CLIENT_ID
        )
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid Google token")

    email = info.get("email")
    if not email:
        raise HTTPException(status_code=401, detail="Google token missing email")

    customer = db.scalar(select(Customer).where(Customer.email == email))
    if not customer:
        customer = Customer(
            name=info.get("name") or email.split("@")[0],
            email=email,
            google_id=info.get("sub"),
            avatar_url=info.get("picture"),
            is_email_verified=True,  # Google already confirmed this address
        )
        db.add(customer)
        db.commit()
        db.refresh(customer)
    else:
        # link google id / avatar if first time via Google
        if not customer.google_id:
            customer.google_id = info.get("sub")
        if not customer.avatar_url:
            customer.avatar_url = info.get("picture")
        if not customer.is_email_verified:
            customer.hashed_password = None  # set by someone who never proved the address is theirs
        customer.is_email_verified = True
        db.commit()

    _claim_guest_orders(db, customer)
    return _token_for(customer)


@router.get("/me", response_model=CustomerProfile)
def me(current: Customer = Depends(get_current_customer)):
    return current


@router.patch("/me", response_model=CustomerProfile)
def update_me(
    payload: CustomerUpdate,
    db: Session = Depends(get_db),
    current: Customer = Depends(get_current_customer),
):
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(current, field, value)
    db.commit()
    db.refresh(current)
    return current


@router.get("/orders", response_model=list[OrderPublic])
def my_orders(
    db: Session = Depends(get_db),
    current: Customer = Depends(get_current_customer),
):
    return db.scalars(
        select(Order)
        .options(selectinload(Order.items))
        .where(Order.customer_id == current.id)
        .order_by(Order.created_at.desc())
    ).all()


# ---------------- Email verification ----------------
@router.post("/verify-email")
def verify_email(payload: EmailVerifyIn, db: Session = Depends(get_db)):
    customer = db.scalar(select(Customer).where(Customer.email_verification_token == payload.token))
    if (
        not customer
        or not customer.email_verification_expires
        or customer.email_verification_expires < datetime.now(timezone.utc)
    ):
        raise HTTPException(status_code=400, detail="This verification link is invalid or has expired")
    customer.is_email_verified = True
    customer.email_verification_token = None
    customer.email_verification_expires = None
    db.commit()
    _claim_guest_orders(db, customer)
    return {"detail": "Email verified"}


@router.post("/resend-verification")
def resend_verification(
    db: Session = Depends(get_db),
    current: Customer = Depends(get_current_customer),
):
    if current.is_email_verified:
        return {"detail": "Email already verified"}
    current.email_verification_token = _new_token()
    current.email_verification_expires = datetime.now(timezone.utc) + timedelta(hours=VERIFICATION_EXPIRE_HOURS)
    db.commit()
    send_verification_email(current.email, current.name, current.email_verification_token)
    return {"detail": "Verification email sent"}


# ---------------- Password reset ----------------
@router.post("/forgot-password")
def forgot_password(payload: ForgotPasswordIn, db: Session = Depends(get_db)):
    customer = db.scalar(select(Customer).where(Customer.email == payload.email))
    if customer:
        customer.password_reset_token = _new_token()
        customer.password_reset_expires = datetime.now(timezone.utc) + timedelta(hours=RESET_EXPIRE_HOURS)
        db.commit()
        send_password_reset_email(customer.email, customer.name, customer.password_reset_token)
    # Same response whether or not the email exists, to avoid account enumeration.
    return {"detail": "If an account exists for that email, a reset link has been sent"}


@router.post("/reset-password")
def reset_password(payload: ResetPasswordIn, db: Session = Depends(get_db)):
    customer = db.scalar(select(Customer).where(Customer.password_reset_token == payload.token))
    if (
        not customer
        or not customer.password_reset_expires
        or customer.password_reset_expires < datetime.now(timezone.utc)
    ):
        raise HTTPException(status_code=400, detail="This reset link is invalid or has expired")
    customer.hashed_password = hash_password(payload.new_password)
    customer.password_reset_token = None
    customer.password_reset_expires = None
    customer.is_email_verified = True
    db.commit()
    _claim_guest_orders(db, customer)
    return {"detail": "Password reset — you can now sign in"}
