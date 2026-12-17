"""store the interface language in users.preferences

Revision ID: 025
Revises: 024
Create Date: 2026-12-18

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "025"
down_revision: str | Sequence[str] | None = "024"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

# An empty object still means defaults, so it stays empty.
UPGRADE_SQL = (
    "UPDATE users SET preferences = preferences || jsonb_build_object('language', 'en') "
    "WHERE preferences <> '{}'::jsonb AND NOT preferences ? 'language'"
)
DOWNGRADE_SQL = (
    "UPDATE users SET preferences = preferences - 'language' WHERE preferences ? 'language'"
)


def upgrade() -> None:
    op.execute(sa.text(UPGRADE_SQL))


def downgrade() -> None:
    op.execute(sa.text(DOWNGRADE_SQL))
