from fastapi import HTTPException
from sqlalchemy.orm import Session
from models.admin import AdminModel
from models.student import Student as StudentModel
from models.teacher import TeacherModel
from core.security import verify_password, create_access_token


def student_login_service(form_data, db: Session):

    student = db.query(StudentModel).filter(StudentModel.email == form_data.username).first()

    if not student:
        raise HTTPException(status_code=401, detail="Invalid credentials")

    if not verify_password(form_data.password, student.password_hash):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    access_token = create_access_token({"sub": student.student_id, "role": "student"})

    return {
        "access_token": access_token,
        "token_type": "bearer"
    }


def teacher_login_service(form_data, db: Session):

    teacher = db.query(TeacherModel).filter(TeacherModel.email == form_data.username).first()

    if not teacher:
        raise HTTPException(status_code=401, detail="Invalid credentials")

    if not verify_password(form_data.password, teacher.password_hash):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    access_token = create_access_token({"sub": teacher.teacher_id, "role": "teacher"})

    return {
        "access_token": access_token,
        "token_type": "bearer"
    }


def universal_login_service(form_data, db: Session):
    """
    Universal login — tries student, then teacher, then admin.
    Use this endpoint in Swagger's Authorize dialog.
    """
    # Try student first
    student = db.query(StudentModel).filter(StudentModel.email == form_data.username).first()
    if student and verify_password(form_data.password, student.password_hash):
        access_token = create_access_token({"sub": student.student_id, "role": "student"})
        return {"access_token": access_token, "token_type": "bearer", "role": "student"}

    # Try teacher
    teacher = db.query(TeacherModel).filter(TeacherModel.email == form_data.username).first()
    if teacher and verify_password(form_data.password, teacher.password_hash):
        access_token = create_access_token({"sub": teacher.teacher_id, "role": "teacher"})
        return {"access_token": access_token, "token_type": "bearer", "role": "teacher"}

    # Try admin
    admin = db.query(AdminModel).filter(AdminModel.email == form_data.username).first()
    if admin and verify_password(form_data.password, admin.password_hash):
        access_token = create_access_token({"sub": admin.admin_id, "role": "admin"})
        return {"access_token": access_token, "token_type": "bearer", "role": "admin"}

    raise HTTPException(status_code=401, detail="Invalid credentials")


def admin_login_service(form_data, db: Session):

    admin = db.query(AdminModel).filter(AdminModel.email == form_data.username).first()

    if not admin:
        raise HTTPException(status_code=401, detail="Invalid credentials")

    if not verify_password(form_data.password, admin.password_hash):
        raise HTTPException(status_code=401, detail="Invalid credentials")

    access_token = create_access_token({"sub": admin.admin_id, "role": "admin"})

    return {
        "access_token": access_token,
        "token_type": "bearer"
    }