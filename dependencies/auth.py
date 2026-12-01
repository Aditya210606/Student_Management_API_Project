from fastapi import Depends, HTTPException, status
from jose import JWTError, jwt
from sqlalchemy.orm import Session

from core.config import settings
from core.security import oauth2_scheme
from database.session import get_db
from models.student import Student as StudentModel
from models.teacher import TeacherModel
from models.admin import AdminModel


def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):

    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid authentication credentials",
        headers={"WWW-Authenticate": "Bearer"})

    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        user_id: str = payload.get("sub")
        role: str = payload.get("role")

        if user_id is None or role is None:
            raise credentials_exception

    except JWTError:
        raise credentials_exception

    # Fetch the correct user from db based on role
    if role == "student":
        user = db.query(StudentModel).filter(StudentModel.student_id == user_id).first()

    elif role == "teacher":
        user = db.query(TeacherModel).filter(TeacherModel.teacher_id == user_id).first()

    elif role == "admin":
        user = db.query(AdminModel).filter(AdminModel.admin_id == user_id).first()

    else:
        raise credentials_exception

    if user is None:
        raise credentials_exception

    return {"user": user, "role": role}