from sqlalchemy import inspect, text
from database.base import Base
from database.connection import engine

#import all the database models here
import models.student
import models.teacher
import models.department
import models.subject
import models.attendance
import models.marks
import models.fees
import models.timetable
import models.admin
import models.payment


def ensure_security_columns(bind_engine=engine):
    """Safely add additive RBAC/token-revocation columns without dropping data."""
    inspector = inspect(bind_engine)
    existing_tables = set(inspector.get_table_names())
    target_tables = ("students", "teachers", "admin")

    with bind_engine.begin() as conn:
        for table in target_tables:
            if table not in existing_tables:
                continue
            cols = {col["name"] for col in inspector.get_columns(table)}
            if "token_version" not in cols:
                conn.execute(
                    text(f"ALTER TABLE {table} ADD COLUMN token_version INTEGER NOT NULL DEFAULT 1")
                )