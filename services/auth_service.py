import logging
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from models.admin import AdminModel
from models.student import Student as StudentModel
from models.teacher import TeacherModel
from core.security import verify_password, hash_password, create_access_token

logger = logging.getLogger("college_erp.security")


def authenticate_record(model, id_field: str, email: str, password: str, role_label: str, db: Session):
    user = db.query(model).filter(model.email == email).first()
    if not user or not verify_password(password, user.password_hash):
        return None
    if not user.is_active:
        logger.warning("Login blocked for deactivated %s account: %s", role_label, email)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Account is deactivated",
            headers={"WWW-Authenticate": "Bearer"},
        )
    user_id = getattr(user, id_field)
    token = create_access_token({"sub": user_id, "role": role_label, "tv": user.token_version})
    return token


def student_login_service(form_data, db: Session):
    token = authenticate_record(StudentModel, "student_id", form_data.username, form_data.password, "student", db)
    if not token:
        logger.warning("Failed student login attempt for email=%s", form_data.username)
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")
    return {"access_token": token, "token_type": "bearer"}


def teacher_login_service(form_data, db: Session):
    token = authenticate_record(TeacherModel, "teacher_id", form_data.username, form_data.password, "teacher", db)
    if not token:
        logger.warning("Failed teacher login attempt for email=%s", form_data.username)
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")
    return {"access_token": token, "token_type": "bearer"}


def admin_login_service(form_data, db: Session):
    token = authenticate_record(AdminModel, "admin_id", form_data.username, form_data.password, "admin", db)
    if not token:
        logger.warning("Failed admin login attempt for email=%s", form_data.username)
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")
    return {"access_token": token, "token_type": "bearer"}


def universal_login_service(form_data, db: Session):
    """
    Universal login — tries student, then teacher, then admin.
    Use this endpoint in Swagger's Authorize dialog.
    """
    for model, id_field, role_label in (
        (StudentModel, "student_id", "student"),
        (TeacherModel, "teacher_id", "teacher"),
        (AdminModel, "admin_id", "admin"),
    ):
        token = authenticate_record(model, id_field, form_data.username, form_data.password, role_label, db)
        if token:
            return {"access_token": token, "token_type": "bearer", "role": role_label}

    logger.warning("Failed universal login attempt for email=%s", form_data.username)
    raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid credentials")


def change_password_service(current_user: dict, current_password: str, new_password: str, db: Session):
    user = current_user["user"]
    role = current_user["role"]

    if not verify_password(current_password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Current password is incorrect")

    if current_password == new_password:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="New password must differ from current password")

    user.password_hash = hash_password(new_password)
    user.token_version = (user.token_version or 1) + 1
    db.commit()

    actor_id = getattr(user, "student_id", None) or getattr(user, "teacher_id", None) or getattr(user, "admin_id", None)
    logger.info("Password changed and tokens revoked for actor=%s role=%s", actor_id, role)
    return {"message": "Password changed successfully. Existing sessions have been invalidated."}


def admin_reset_password_service(current_user: dict, target_role: str, target_id: str, new_password: str, db: Session):
    actor = current_user["user"]

    if target_role == "admin" and actor.role != "Super Admin":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only Super Admin can reset admin passwords")

    model_map = {
        "student": (StudentModel, StudentModel.student_id),
        "teacher": (TeacherModel, TeacherModel.teacher_id),
        "admin": (AdminModel, AdminModel.admin_id),
    }
    model, id_col = model_map[target_role]
    target = db.query(model).filter(id_col == target_id).first()
    if not target:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"{target_role.title()} not found")

    target.password_hash = hash_password(new_password)
    target.token_version = (target.token_version or 1) + 1
    db.commit()

    logger.info(
        "Admin password reset initiated by admin=%s for target_role=%s target_id=%s",
        actor.admin_id,
        target_role,
        target_id,
    )
    return {"message": f"Password reset successfully for {target_role} {target_id}. Existing sessions invalidated."}
