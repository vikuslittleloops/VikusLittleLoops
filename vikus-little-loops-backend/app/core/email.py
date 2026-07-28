import logging

import requests

from app.core.config import settings

logger = logging.getLogger(__name__)

RESEND_URL = "https://api.resend.com/emails"


def _send(to_email: str, subject: str, html: str) -> None:
    if not settings.RESEND_API_KEY:
        # No API key configured (e.g. local dev) — log instead of sending so
        # signup/reset flows still work without a Resend account.
        logger.warning("RESEND_API_KEY not set — logging email instead of sending.\nTo: %s\nSubject: %s\n%s", to_email, subject, html)
        return
    try:
        resp = requests.post(
            RESEND_URL,
            headers={"Authorization": f"Bearer {settings.RESEND_API_KEY}"},
            json={"from": settings.EMAIL_FROM, "to": [to_email], "subject": subject, "html": html},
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
