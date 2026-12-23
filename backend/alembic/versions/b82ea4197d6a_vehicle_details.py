"""Add optional registration details without rebuilding the cars table."""

from alembic import op
import sqlalchemy as sa

revision = "b82ea4197d6a"
down_revision = "571b2316cebd"
branch_labels = None
depends_on = None


def rename_category(old, new):
    # Keep feature IDs and all car_features references intact.
    features = sa.table("features", sa.column("category"), sa.column("name"))
    existing = sa.select(features.c.name).where(features.c.category == new)
    op.execute(features.update().where(
        features.c.category == old, ~features.c.name.in_(existing)
    ).values(category=new))


def upgrade():
    op.add_column("cars", sa.Column("first_registration", sa.String(7), nullable=True))
    op.add_column("cars", sa.Column("owner_count", sa.Integer(), nullable=True))
    op.add_column("cars", sa.Column("country_of_origin", sa.String(80), nullable=True))
    op.add_column("cars", sa.Column("registered", sa.Boolean(), nullable=True))
    rename_category("Multimedia", "Audio și conectivitate")


def downgrade():
    # Native DROP COLUMN avoids cascading deletes on related SQLite tables.
    rename_category("Audio și conectivitate", "Multimedia")
    for name in ("registered", "country_of_origin", "owner_count", "first_registration"):
        op.execute(f"ALTER TABLE cars DROP COLUMN {name}")
