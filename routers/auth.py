from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from fastapi.security import OAuth2PasswordRequestForm
from datetime import date, datetime

from database.session import get_db
from services.auth_service import student_login_service, teacher_login_service, admin_login_service, universal_login_service
from dependencies.auth import get_current_user
from models.admin import AdminModel
from core.security import hash_password


router = APIRouter(prefix="/auth", tags=["Authentication"])


# ─── Universal Login (used by Swagger Authorize button) ──────────────────────

@router.post("/login")
def universal_login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    """
    Universal login for all roles - enter your email as username.
    Works for student, teacher, and admin accounts.
    This is the endpoint Swagger's Authorize button uses.
    """
    return universal_login_service(form_data, db)


# ─── Student Auth ────────────────────────────────────────────────────────────

@router.post("/student/login")
def student_login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    return student_login_service(form_data, db)


@router.get("/student/me")
def get_student_profile(current_user=Depends(get_current_user)):
    student = current_user["user"]
    return {
        "student_id": student.student_id,
        "first_name": student.first_name,
        "last_name": student.last_name,
        "email": student.email,
        "role": current_user["role"]
    }


# ─── Teacher Auth ─────────────────────────────────────────────────────────────

@router.post("/teacher/login")
def teacher_login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    return teacher_login_service(form_data, db)


@router.get("/teacher/me")
def get_teacher_profile(current_user=Depends(get_current_user)):
    teacher = current_user["user"]
    return {
        "teacher_id": teacher.teacher_id,
        "first_name": teacher.first_name,
        "last_name": teacher.last_name,
        "email": teacher.email,
        "role": current_user["role"]
    }


# ─── Admin Auth ───────────────────────────────────────────────────────────────

@router.post("/admin/login")
def admin_login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    return admin_login_service(form_data, db)


@router.get("/admin/me")
def get_admin_profile(current_user=Depends(get_current_user)):
    admin = current_user["user"]
    return {
        "admin_id": admin.admin_id,
        "first_name": admin.first_name,
        "last_name": admin.last_name,
        "email": admin.email,
        "role": current_user["role"]
    }


# ─── First-Time Setup ─────────────────────────────────────────────────────────

@router.post("/setup", tags=["Setup"])
def seed_first_admin(db: Session = Depends(get_db)):
    """
    One-time setup endpoint to create the first Super Admin.
    This endpoint disables itself once any admin exists in the database.
    """
    existing = db.query(AdminModel).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Setup already done. An admin already exists."
        )

    admin = AdminModel(
        admin_id="A001",
        first_name="Super",
        last_name="Admin",
        email="admin@college.com",
        phone_number="9000000001",
        password_hash=hash_password("Admin@1234"),
        role="admin",
        date_of_joining=date.today(),
        is_active=True,
        profile_image="default_admin.png",
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow()
    )

    db.add(admin)
    db.commit()
    db.refresh(admin)

    return {
        "message": "First admin created successfully! Please login now.",
        "email": admin.email,
        "password": "Admin@1234",
        "note": "Change your password after first login."
    }