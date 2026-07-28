"""add_customer_verification_and_address

Revision ID: 1f3f4b65761f
Revises: b2e83f5a9c11
Create Date: 2026-07-18 00:00:00.000000
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '1f3f4b65761f'
down_revision: Union[str, None] = 'b2e83f5a9c11'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('customers', sa.Column('is_email_verified', sa.Boolean(), nullable=False, server_default=sa.false()))
    op.add_column('customers', sa.Column('email_verification_token', sa.String(length=64), nullable=True))
    op.create_index(op.f('ix_customers_email_verification_token'), 'customers', ['email_verification_token'], unique=False)
    op.add_column('customers', sa.Column('email_verification_expires', sa.DateTime(timezone=True), nullable=True))
    op.add_column('customers', sa.Column('password_reset_token', sa.String(length=64), nullable=True))
    op.create_index(op.f('ix_customers_password_reset_token'), 'customers', ['password_reset_token'], unique=False)
    op.add_column('customers', sa.Column('password_reset_expires', sa.DateTime(timezone=True), nullable=True))
    op.add_column('customers', sa.Column('address', sa.Text(), nullable=True))
    op.add_column('customers', sa.Column('city', sa.String(length=80), nullable=True))
    op.add_column('customers', sa.Column('state', sa.String(length=80), nullable=True))
    op.add_column('customers', sa.Column('pincode', sa.String(length=16), nullable=True))


def downgrade() -> None:
    op.drop_column('customers', 'pincode')
    op.drop_column('customers', 'state')
    op.drop_column('customers', 'city')
    op.drop_column('customers', 'address')
    op.drop_index(op.f('ix_customers_password_reset_token'), table_name='customers')
    op.drop_column('customers', 'password_reset_expires')
    op.drop_column('customers', 'password_reset_token')
    op.drop_index(op.f('ix_customers_email_verification_token'), table_name='customers')
    op.drop_column('customers', 'email_verification_expires')
    op.drop_column('customers', 'email_verification_token')
    op.drop_column('customers', 'is_email_verified')
