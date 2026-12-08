"""Prepare the database on every deploy, whether it is brand new or existing.

- Brand-new database (no alembic_version table): create every table from the
  current models, then mark migrations as applied ("stamp head"). The existing
  migrations only ALTER tables, so they cannot run against an empty database.
- Existing database: apply any pending migrations ("upgrade head").
- Then make sure the admin login from FIRST_ADMIN_EMAIL / FIRST_ADMIN_PASSWORD exists.

Usage (start command):
    python -m scripts.bootstrap_db && uvicorn app.main:app --host 0.0.0.0 --port $PORT
"""
from pathlib import Path

from alembic import command
from alembic.config import Config
from sqlalchemy import inspect

from app.core.database import Base, engine
import app.models  # noqa: F401  (register every table on Base.metadata)
from scripts import ensure_admin, import_instagram, merge_variants

BACKEND_ROOT = Path(__file__).resolve().parent.parent


def main() -> None:
    cfg = Config(str(BACKEND_ROOT / "alembic.ini"))
    cfg.set_main_option("script_location", str(BACKEND_ROOT / "alembic"))

    if not inspect(engine).has_table("alembic_version"):
        print("Fresh database: creating tables and stamping migrations.")
        Base.metadata.create_all(bind=engine)
        command.stamp(cfg, "head")
    else:
        print("Existing database: applying pending migrations.")
        command.upgrade(cfg, "head")

    ensure_admin.main()
    import_instagram.main()
    merge_variants.main()


if __name__ == "__main__":
    main()
