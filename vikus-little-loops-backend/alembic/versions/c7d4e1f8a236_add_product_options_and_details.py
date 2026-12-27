"""add options and details to products, picks to product_variants

Revision ID: c7d4e1f8a236
Revises: 1f3f4b65761f
Create Date: 2026-12-27 18:00:00.000000
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = 'c7d4e1f8a236'
down_revision: Union[str, None] = '1f3f4b65761f'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # All may stay empty, so the version before this one keeps running on the same tables.
    op.add_column('products', sa.Column('options', sa.JSON(), nullable=True))
    op.add_column('products', sa.Column('details', sa.JSON(), nullable=True))
    op.add_column('product_variants', sa.Column('picks', sa.JSON(), nullable=True))


def downgrade() -> None:
    op.drop_column('product_variants', 'picks')
    op.drop_column('products', 'details')
    op.drop_column('products', 'options')
