import logging
from fastapi import HTTPException
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from core.security import hash_password
from database.session import sort_and_paginate
from models.admin import AdminModel
from schemas.admin import Admin, AdminResponse, SearchAdmin, UpdateAdmin

logger = logging.getLogger("college_erp.security")


def create_admin_service(admin: Admin, db: Session):
    
    if db.query(AdminModel).filter(AdminModel.admin_id == admin.admin_id).first():
        raise HTTPException(status_code=409, detail="Admin already exists")
    if db.query(AdminModel).filter(AdminModel.email == admin.email).first():
        raise HTTPException(status_code=409, detail="Email already registered")
    if db.query(AdminModel).filter(AdminModel.phone_number == admin.phone_number).first():
        raise HTTPException(status_code=409, detail="Phone number already registered")

    new_admin = AdminModel(
        admin_id=admin.admin_id,
        first_name=admin.first_name,
        last_name=admin.last_name,
        email=admin.email,
        phone_number=admin.phone_number,
        password_hash=hash_password(admin.password),
        role=admin.role,
        date_of_joining=admin.date_of_joining,
        is_active=admin.is_active,
        token_version=1,
        profile_image=admin.profile_image,
    )

    db.add(new_admin)
    db.commit()
    db.refresh(new_admin)

    logger.info("Admin created: admin_id=%s role=%s", new_admin.admin_id, new_admin.role)
    return JSONResponse(status_code=201, content={"message": "Admin created successfully"})


def view_all_admin_service(db: Session, current_user: dict):
    actor = current_user["user"]
    if actor.role == "Super Admin":
        return db.query(AdminModel).all()
    # Non-Super Admins may only read their own profile
    return [actor]


def search_admin_service(filters: SearchAdmin, db: Session, current_user: dict):
    actor = current_user["user"]
    query = db.query(AdminModel)

    if actor.role != "Super Admin":
        if filters.admin_id and filters.admin_id != actor.admin_id:
            raise HTTPException(status_code=403, detail="Access denied: admins can only read their own profile")
        query = query.filter(AdminModel.admin_id == actor.admin_id)

    total_admin = query.count()

    if filters.admin_id:
        query = query.filter(AdminModel.admin_id == filters.admin_id)
    if filters.first_name:
        query = query.filter(AdminModel.first_name.ilike(f"%{filters.first_name}%"))
    if filters.last_name:
        query = query.filter(AdminModel.last_name.ilike(f"%{filters.last_name}%"))
    if filters.email:
        query = query.filter(AdminModel.email == filters.email)
    if filters.phone_number:
        query = query.filter(AdminModel.phone_number == filters.phone_number)
    if filters.role:
        query = query.filter(AdminModel.role == filters.role)
    if filters.date_of_joining:
        query = query.filter(AdminModel.date_of_joining == filters.date_of_joining)
    if filters.is_active is not None:
        query = query.filter(AdminModel.is_active == filters.is_active)

    filtered_admin, admins = sort_and_paginate(query, AdminModel, filters)

    return {
        "total_admin": total_admin,
        "filtered_admin": filtered_admin,
        "page": filters.page,
        "limit": filters.limit,
        "admin": [AdminResponse.model_validate(a) for a in admins],
    }


def view_particular_admin_service(admin_id: str, db: Session, current_user: dict):
    actor = current_user["user"]
    if actor.role != "Super Admin" and admin_id != actor.admin_id:
        raise HTTPException(status_code=403, detail="Access denied: admins can only read their own profile")

    particular_admin = db.query(AdminModel).filter(AdminModel.admin_id == admin_id).first()
    if not particular_admin:
        raise HTTPException(status_code=404, detail="Admin not found")
    return particular_admin


def update_admin_info_service(admin_id: str, update_admin: UpdateAdmin, db: Session):
    existing_admin = db.query(AdminModel).filter(AdminModel.admin_id == admin_id).first()
    if not existing_admin:
        raise HTTPException(status_code=404, detail="Admin not found")

    update_data = update_admin.model_dump(exclude_unset=True)

    if "password" in update_data and update_data["password"]:
        update_data["password_hash"] = hash_password(update_data.pop("password"))
        existing_admin.token_version = (existing_admin.token_version or 1) + 1
    else:
        update_data.pop("password", None)

    for key, value in update_data.items():
        setattr(existing_admin, key, value)

    if update_data.get("is_active") is False:
        existing_admin.token_version = (existing_admin.token_version or 1) + 1

    db.commit()
    db.refresh(existing_admin)
    logger.info("Admin updated: admin_id=%s", admin_id)
    return JSONResponse(status_code=200, content={"message": "Admin updated successfully"})


def delete_admin_service(admin_id: str, db: Session, current_user: dict):
    actor = current_user["user"]
    if admin_id == actor.admin_id:
        raise HTTPException(status_code=400, detail="Cannot deactivate your own admin account")

    admin = db.query(AdminModel).filter(AdminModel.admin_id == admin_id).first()
    if not admin:
        raise HTTPException(status_code=404, detail="Admin not found")

    admin.is_active = False
    admin.token_version = (admin.token_version or 1) + 1
    db.commit()

    logger.info("Admin deactivated: admin_id=%s by=%s", admin_id, actor.admin_id)
    return JSONResponse(status_code=200, content={"message": f"{admin_id} admin deactivated successfully"})
