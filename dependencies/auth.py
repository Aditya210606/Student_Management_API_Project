import logging
from fastapi import Depends, HTTPException, status
from sqlalchemy.orm import Session

from core.security import decode_access_token, oauth2_scheme
from database.session import get_db
from models.student import Student as StudentModel
from models.teacher import TeacherModel
from models.admin import AdminModel

logger = logging.getLogger("college_erp.security")

VALID_ADMIN_DB_ROLES = {"Super Admin", "Admin", "Academic Admin", "Accounts Admin", "admin"}


def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid authentication credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )

    payload = decode_access_token(token)
    user_id: str = payload.get("sub")
    role: str = payload.get("role")
    token_version = payload.get("tv")

    if user_id is None or role is None:
        raise credentials_exception

    if role == "student":
        user = db.query(StudentModel).filter(StudentModel.student_id == user_id).first()
    elif role == "teacher":
        user = db.query(TeacherModel).filter(TeacherModel.teacher_id == user_id).first()
    elif role == "admin":
        user = db.query(AdminModel).filter(AdminModel.admin_id == user_id).first()
        if user is not None and user.role not in VALID_ADMIN_DB_ROLES:
            logger.warning("Auth rejected: admin %s has unexpected DB role %s", user_id, user.role)
            raise credentials_exception
    else:
        logger.warning("Auth rejected: unknown JWT role %s", role)
        raise credentials_exception

    if user is None:
        logger.warning("Auth rejected: nonexistent user %s (%s)", user_id, role)
        raise credentials_exception

    if not user.is_active:
        logger.warning("Auth rejected: deactivated user %s (%s)", user_id, role)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Account is deactivated",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Enforce token revocation on password change/reset or deactivation
    if token_version is None or token_version != user.token_version:
        logger.warning("Auth rejected: revoked/stale token version for %s (%s)", user_id, role)
        raise credentials_exception

    return {"user": user, "role": role}
