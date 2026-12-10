from sqlalchemy.orm import sessionmaker
from database.connection import engine

SessionLocal = sessionmaker(
    bind=engine,
    autoflush=False,
    autocommit=False,
)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def sort_and_paginate(query, model, filters):
    
    filtered_count = query.count()

    if getattr(filters, "sort_by", None):
        
        column = getattr(model, filters.sort_by)

        query = query.order_by(column.desc() if filters.sort_order == "desc" else column.asc())

    offset = (filters.page - 1) * filters.limit

    return filtered_count, query.offset(offset).limit(filters.limit).all()
