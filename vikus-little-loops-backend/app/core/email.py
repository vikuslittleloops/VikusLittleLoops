import logging
from html import escape

import requests

from app.core.config import settings

logger = logging.getLogger(__name__)

RESEND_URL = "https://api.resend.com/emails"


def _send(to_email: str, subject: str, html: str, reply_to: str | None = None) -> None:
    if not settings.RESEND_API_KEY:
        # No API key configured (e.g. local dev) — log instead of sending so
        # signup/reset flows still work without a Resend account.
        logger.warning("RESEND_API_KEY not set — logging email instead of sending.\nTo: %s\nSubject: %s\n%s", to_email, subject, html)
        return
    try:
        resp = requests.post(
            RESEND_URL,
            headers={"Authorization": f"Bearer {settings.RESEND_API_KEY}"},
            json={"from": settings.EMAIL_FROM, "to": [to_email], "subject": subject, "html": html,
                  **({"reply_to": reply_to} if reply_to else {})},
            timeout=10,
        )
        if not resp.ok:
            # Resend returns 4xx/5xx without raising — surface it, and log the
            # link itself so it isn't lost if delivery is genuinely blocked
            # (e.g. sandbox sender restricted to the account's own address).
            logger.error(
                "Resend rejected email to %s (status %s): %s\n%s",
                to_email, resp.status_code, resp.text, html,
            )
    except Exception:
        logger.exception("Failed to send email to %s", to_email)


def send_verification_email(to_email: str, name: str, token: str) -> None:
    link = f"{settings.FRONTEND_URL}/verify-email?token={token}"
    _send(
        to_email,
        "Verify your email — Viku's Little Loops",
        f"""
        <div style="font-family: sans-serif; max-width: 480px; margin: auto;">
          <h2>Hi {name} 🌷</h2>
          <p>Thanks for joining Viku's Little Loops! Please verify your email address:</p>
          <p><a href="{link}" style="display:inline-block;padding:12px 24px;background:#d97b8f;color:#fff;
             border-radius:24px;text-decoration:none;">Verify my email</a></p>
          <p>Or copy this link: {link}</p>
          <p>This link expires in 24 hours.</p>
        </div>
        """,
    )


def order_snapshot(order) -> dict:
    """Plain copy of an order, safe to use after the DB session closes."""
    return {
        "number": order.order_number,
        "name": order.ship_name or "",
        "email": order.ship_email or "",
        "phone": order.ship_phone or "",
        "address": ", ".join(x for x in [order.ship_address, order.ship_city, order.ship_state,
                                          order.ship_pincode] if x),
        "notes": order.notes or "",
        "payment_ref": order.payment_reference or "",
        "subtotal": float(order.subtotal or 0),
        "discount": float(order.discount_amount or 0),
        "shipping": float(order.shipping_amount or 0),
        "total": float(order.total or 0),
        "items": [(i.product_name, i.quantity, float(i.unit_price)) for i in order.items],
    }


def _inr(v: float) -> str:
    return f"₹{v:,.2f}".replace(".00", "")


def _order_table(o: dict) -> str:
    rows = "".join(
        f'<tr><td style="padding:6px 0">{escape(n)} × {q}</td>'
        f'<td style="padding:6px 0;text-align:right">{_inr(p * q)}</td></tr>'
        for n, q, p in o["items"]
    )
    extra = ""
    if o["discount"]:
        extra += f'<tr><td>Discount</td><td style="text-align:right">−{_inr(o["discount"])}</td></tr>'
    extra += (f'<tr><td>Delivery</td><td style="text-align:right">'
              f'{_inr(o["shipping"]) if o["shipping"] else "Free"}</td></tr>')
    return (
        '<table style="width:100%;border-collapse:collapse;font-size:14px">'
        f"{rows}"
        '<tr><td colspan="2" style="border-top:1px solid #f3c7d4;padding-top:6px"></td></tr>'
        f'<tr><td>Subtotal</td><td style="text-align:right">{_inr(o["subtotal"])}</td></tr>'
        f"{extra}"
        f'<tr><td style="padding-top:6px"><b>Total paid</b></td>'
        f'<td style="padding-top:6px;text-align:right"><b>{_inr(o["total"])}</b></td></tr>'
        "</table>"
    )


def send_order_emails(o: dict) -> None:
    """Customer confirmation + shop-owner alert for a paid order."""
    wrap = '<div style="font-family:sans-serif;max-width:520px;margin:auto;color:#3b2a30">{}</div>'
    if o["email"]:
        _send(
            o["email"],
            f"Order confirmed {o['number']} — Viku's Little Loops",
            wrap.format(
                f"<h2>Thank you, {escape(o['name'] or 'lovely')} 🌷</h2>"
                f"<p>Your payment went through and order <b>{o['number']}</b> is confirmed. "
                "Viku will start crocheting it with love and let you know when it ships.</p>"
                f"{_order_table(o)}"
                f"<p style='margin-top:16px'><b>Delivering to:</b><br>{escape(o['name'])}<br>"
                f"{escape(o['address'])}<br>{escape(o['phone'])}</p>"
                f"<p>Keep your order number <b>{o['number']}</b> handy. If you have an account, "
                f"you can see it under <a href='{settings.FRONTEND_URL}/account'>My Account</a>.</p>"
                "<p>Questions? Just reply to this email or DM us on Instagram @vikuslittleloops.</p>"
            ),
            reply_to=settings.ORDER_ALERT_EMAIL or None,
        )
    owner = settings.ORDER_ALERT_EMAIL or settings.FIRST_ADMIN_EMAIL
    if owner:
        _send(
            owner,
            f"🧶 New paid order {o['number']} — {_inr(o['total'])}",
            wrap.format(
                f"<h2>New order {o['number']}</h2>"
                f"{_order_table(o)}"
                f"<p style='margin-top:16px'><b>Customer:</b> {escape(o['name'])}<br>"
                f"{escape(o['email'])} · {escape(o['phone'])}<br>{escape(o['address'])}</p>"
                + (f"<p><b>Notes:</b> {escape(o['notes'])}</p>" if o["notes"] else "")
                + f"<p><b>Razorpay payment:</b> {escape(o['payment_ref'])}</p>"
                f"<p><a href='{settings.FRONTEND_URL}/admin/orders'>Open in admin</a></p>"
            ),
            reply_to=o["email"] or None,
        )


def send_password_reset_email(to_email: str, name: str, token: str) -> None:
    link = f"{settings.FRONTEND_URL}/reset-password?token={token}"
    _send(
        to_email,
        "Reset your password — Viku's Little Loops",
        f"""
        <div style="font-family: sans-serif; max-width: 480px; margin: auto;">
          <h2>Hi {name} 🌷</h2>
          <p>We received a request to reset your password. Click below to choose a new one:</p>
          <p><a href="{link}" style="display:inline-block;padding:12px 24px;background:#d97b8f;color:#fff;
             border-radius:24px;text-decoration:none;">Reset my password</a></p>
          <p>Or copy this link: {link}</p>
          <p>This link expires in 1 hour. If you didn't request this, you can ignore this email.</p>
        </div>
        """,
    )


def _owner() -> str:
    return settings.ORDER_ALERT_EMAIL or settings.FIRST_ADMIN_EMAIL


def _rows(pairs) -> str:
    return "".join(
        f"<p style='margin:4px 0'><b>{escape(k)}:</b> {escape(str(v))}</p>" for k, v in pairs if v
    )


def send_contact_email(name: str, email: str, message: str) -> None:
    """Website contact form -> shop inbox. Reply goes straight to the customer."""
    _send(
        _owner(),
        f"💌 New message from {name} — Viku's Little Loops",
        '<div style="font-family:sans-serif;max-width:520px;margin:auto;color:#3b2a30">'
        "<h2>New contact form message</h2>"
        + _rows([("Name", name), ("Email", email)])
        + "<p style='white-space:pre-wrap;background:#fff7f9;padding:12px;border-radius:12px'>"
        f"{escape(message)}</p><p>Just hit reply to answer {escape(name)}.</p></div>",
        reply_to=email,
    )


def send_custom_order_email(c: dict) -> None:
    """Custom order request -> shop inbox."""
    _send(
        _owner(),
        f"🧶 New custom order request from {c.get('name')}",
        '<div style="font-family:sans-serif;max-width:520px;margin:auto;color:#3b2a30">'
        "<h2>New custom order request</h2>"
        + _rows([
            ("Name", c.get("name")), ("Email", c.get("email")), ("Phone", c.get("phone")),
            ("Colour", c.get("color")), ("Size", c.get("size")), ("Yarn", c.get("yarn")),
            ("Budget", c.get("budget")), ("Needed by", c.get("delivery_date")),
            ("Inspiration image", c.get("inspiration_image_url")),
        ])
        + "<p style='white-space:pre-wrap;background:#fff7f9;padding:12px;border-radius:12px'>"
        f"{escape(c.get('details') or '')}</p>"
        f"<p><a href='{settings.FRONTEND_URL}/admin'>Open admin</a> · reply to this email to answer.</p></div>",
        reply_to=c.get("email"),
    )