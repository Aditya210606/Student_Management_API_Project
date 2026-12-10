from datetime import date, datetime
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from core.security import hash_password
from database.session import get_db
from dependencies.permissions import (
    admin_required,
    any_authenticated,
    student_required,
    teacher_required,
)
from models.admin import AdminModel
from schemas.admin import AdminPasswordResetRequest, ChangePasswordRequest
from services.auth_service import (
    admin_login_service,
    admin_reset_password_service,
    change_password_service,
    student_login_service,
    teacher_login_service,
    universal_login_service,
)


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
def get_student_profile(current_user=Depends(student_required)):
    student = current_user["user"]
    return {
        "student_id": student.student_id,
        "first_name": student.first_name,
        "last_name": student.last_name,
        "email": student.email,
        "department_id": student.department_id,
        "semester": student.semester,
        "role": current_user["role"],
    }


# ─── Teacher Auth ─────────────────────────────────────────────────────────────

@router.post("/teacher/login")
def teacher_login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    return teacher_login_service(form_data, db)


@router.get("/teacher/me")
def get_teacher_profile(current_user=Depends(teacher_required)):
    teacher = current_user["user"]
    return {
        "teacher_id": teacher.teacher_id,
        "first_name": teacher.first_name,
        "last_name": teacher.last_name,
        "email": teacher.email,
        "department_id": teacher.department_id,
        "designation": teacher.designation,
        "role": current_user["role"],
    }


# ─── Admin Auth ───────────────────────────────────────────────────────────────

@router.post("/admin/login")
def admin_login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    return admin_login_service(form_data, db)


@router.get("/admin/me")
def get_admin_profile(current_user=Depends(admin_required)):
    admin = current_user["user"]
    return {
        "admin_id": admin.admin_id,
        "first_name": admin.first_name,
        "last_name": admin.last_name,
        "email": admin.email,
        "admin_role": admin.role,
        "role": current_user["role"],
    }


# ─── Password Management ──────────────────────────────────────────────────────

@router.post("/change-password")
def change_password(
    payload: ChangePasswordRequest,
    db: Session = Depends(get_db),
    current_user=Depends(any_authenticated),
):
    return change_password_service(current_user, payload.current_password, payload.new_password, db)


@router.post("/admin/reset-password")
def admin_reset_password(
    payload: AdminPasswordResetRequest,
    db: Session = Depends(get_db),
    current_user=Depends(admin_required),
):
    return admin_reset_password_service(
        current_user, payload.target_role, payload.target_id, payload.new_password, db
    )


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
            detail="Setup already done. An admin already exists.",
        )

    admin = AdminModel(
        admin_id="A001",
        first_name="Super",
        last_name="Admin",
        email="admin@college.com",
        phone_number="9000000001",
        password_hash=hash_password("Admin@1234"),
        role="Super Admin",
        date_of_joining=date.today(),
        is_active=True,
        token_version=1,
        profile_image="default_admin.png",
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow(),
    )

    db.add(admin)
    db.commit()
    db.refresh(admin)

    return {
        "message": "First admin created successfully! Please login now.",
        "email": admin.email,
        "note": "Change your password after first login.",
    }
