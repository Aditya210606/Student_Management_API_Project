import logging
from fastapi import HTTPException
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from core.security import hash_password
from database.session import sort_and_paginate
from dependencies.permissions import get_student_assigned_teacher_ids
from models.department import DepartmentModel
from models.teacher import TeacherModel
from schemas.teachers import Teacher, TeacherBasicResponse, TeacherResponse, TeacherSearch, UpdateTeacher

logger = logging.getLogger("college_erp.security")


def create_teacher_service(teacher: Teacher, db: Session):
    if db.query(TeacherModel).filter(TeacherModel.teacher_id == teacher.teacher_id).first():
        raise HTTPException(status_code=409, detail="Teacher already exists")

    if db.query(TeacherModel).filter(TeacherModel.email == teacher.email).first():
        raise HTTPException(status_code=409, detail="Email already registered")

    if db.query(TeacherModel).filter(TeacherModel.phone_number == teacher.phone_number).first():
        raise HTTPException(status_code=409, detail="Phone number already registered")

    if not db.query(DepartmentModel).filter(DepartmentModel.department_id == teacher.department_id).first():
        raise HTTPException(status_code=404, detail="Department not found")

    new_teacher = TeacherModel(
        teacher_id=teacher.teacher_id,
        first_name=teacher.first_name,
        last_name=teacher.last_name,
        email=teacher.email,
        phone_number=teacher.phone_number,
        password_hash=hash_password(teacher.password_hash),
        age=teacher.age,
        gender=teacher.gender,
        date_of_birth=teacher.date_of_birth,
        city=teacher.city,
        address=teacher.address,
        department_id=teacher.department_id,
        designation=teacher.designation,
        qualification=teacher.qualification,
        experience=teacher.experience,
        salary=teacher.salary,
        date_of_joining=teacher.date_of_joining,
        is_verified=teacher.is_verified,
        is_active=teacher.is_active,
        token_version=1,
        profile_image=teacher.profile_image,
    )

    db.add(new_teacher)
    db.commit()
    db.refresh(new_teacher)

    logger.info("Teacher created: teacher_id=%s", new_teacher.teacher_id)
    return JSONResponse(status_code=201, content={"message": "Teacher added successfully"})


def view_all_teacher_service(db: Session, current_user: dict):
    role = current_user["role"]
    user = current_user["user"]

    if role == "admin":
        teachers = db.query(TeacherModel).all()
        return [TeacherResponse.model_validate(t) for t in teachers]

    if role == "teacher":
        teachers = db.query(TeacherModel).filter(TeacherModel.teacher_id == user.teacher_id).all()
        return [TeacherResponse.model_validate(t) for t in teachers]

    if role == "student":
        assigned_ids = get_student_assigned_teacher_ids(user, db)
        if not assigned_ids:
            return []
        teachers = db.query(TeacherModel).filter(TeacherModel.teacher_id.in_(assigned_ids)).all()
        return [TeacherBasicResponse.model_validate(t) for t in teachers]

    raise HTTPException(status_code=403, detail="Insufficient permissions")


def search_teacher_service(filters: TeacherSearch, db: Session, current_user: dict):
    role = current_user["role"]
    user = current_user["user"]

    query = db.query(TeacherModel)

    if role == "teacher":
        if filters.teacher_id and filters.teacher_id != user.teacher_id:
            raise HTTPException(status_code=403, detail="Access denied: cannot view other teachers' profiles")
        query = query.filter(TeacherModel.teacher_id == user.teacher_id)
    elif role == "student":
        assigned_ids = get_student_assigned_teacher_ids(user, db)
        if filters.teacher_id and filters.teacher_id not in assigned_ids:
            raise HTTPException(status_code=403, detail="Access denied: teacher is not assigned to you")
        if not assigned_ids:
            return {"total_teacher": 0, "filtered_teacher": 0, "page": filters.page, "limit": filters.limit, "teachers": []}
        query = query.filter(TeacherModel.teacher_id.in_(assigned_ids))

    total_teacher = query.count()

    if filters.teacher_id:
        query = query.filter(TeacherModel.teacher_id == filters.teacher_id)
    if filters.first_name:
        query = query.filter(TeacherModel.first_name.ilike(f"%{filters.first_name}%"))
    if filters.last_name:
        query = query.filter(TeacherModel.last_name.ilike(f"%{filters.last_name}%"))
    if filters.email:
        query = query.filter(TeacherModel.email.ilike(f"%{filters.email}%"))
    if filters.phone_number and role != "student":
        query = query.filter(TeacherModel.phone_number == filters.phone_number)
    if filters.age is not None and role != "student":
        query = query.filter(TeacherModel.age == filters.age)
    if filters.gender and role != "student":
        query = query.filter(TeacherModel.gender == filters.gender)
    if filters.city and role != "student":
        query = query.filter(TeacherModel.city.ilike(f"%{filters.city}%"))
    if filters.department_id:
        query = query.filter(TeacherModel.department_id == filters.department_id)
    if filters.designation:
        query = query.filter(TeacherModel.designation == filters.designation)
    if filters.qualification is not None:
        query = query.filter(TeacherModel.qualification == filters.qualification)
    if role != "student":
        if filters.experience is not None:
            query = query.filter(TeacherModel.experience == filters.experience)
        if filters.min_experience is not None:
            query = query.filter(TeacherModel.experience >= filters.min_experience)
        if filters.max_experience is not None:
            query = query.filter(TeacherModel.experience <= filters.max_experience)
        if filters.salary is not None:
            query = query.filter(TeacherModel.salary == filters.salary)
        if filters.min_salary is not None:
            query = query.filter(TeacherModel.salary >= filters.min_salary)
        if filters.max_salary is not None:
            query = query.filter(TeacherModel.salary <= filters.max_salary)
        if filters.joined_after:
            query = query.filter(TeacherModel.date_of_joining >= filters.joined_after)
        if filters.joined_before:
            query = query.filter(TeacherModel.date_of_joining <= filters.joined_before)
    if filters.is_active is not None:
        query = query.filter(TeacherModel.is_active == filters.is_active)
    if filters.is_verified is not None:
        query = query.filter(TeacherModel.is_verified == filters.is_verified)

    filtered_teacher, teachers = sort_and_paginate(query, TeacherModel, filters)

    serializer = TeacherBasicResponse if role == "student" else TeacherResponse
    return {
        "total_teacher": total_teacher,
        "filtered_teacher": filtered_teacher,
        "page": filters.page,
        "limit": filters.limit,
        "teachers": [serializer.model_validate(t) for t in teachers],
    }


def view_particular_teacher_service(teacher_id: str, db: Session, current_user: dict):
    role = current_user["role"]
    user = current_user["user"]

    if role == "teacher" and teacher_id != user.teacher_id:
        raise HTTPException(status_code=403, detail="Access denied: cannot view another teacher's profile")

    if role == "student":
        assigned_ids = get_student_assigned_teacher_ids(user, db)
        if teacher_id not in assigned_ids:
            raise HTTPException(status_code=403, detail="Access denied: teacher is not assigned to you")

    teacher = db.query(TeacherModel).filter(TeacherModel.teacher_id == teacher_id).first()
    if not teacher:
        raise HTTPException(status_code=404, detail="Teacher not found")

    if role == "student":
        return TeacherBasicResponse.model_validate(teacher)
    return TeacherResponse.model_validate(teacher)


def update_teacher_info_service(teacher_id: str, update_teacher: UpdateTeacher, db: Session):
    existing_teacher = db.query(TeacherModel).filter(TeacherModel.teacher_id == teacher_id).first()
    if not existing_teacher:
        raise HTTPException(status_code=404, detail="Teacher not found")

    update_data = update_teacher.model_dump(exclude_unset=True)

    if "department_id" in update_data and update_data["department_id"]:
        if not db.query(DepartmentModel).filter(DepartmentModel.department_id == update_data["department_id"]).first():
            raise HTTPException(status_code=404, detail="Department not found")

    if "password_hash" in update_data and update_data["password_hash"]:
        update_data["password_hash"] = hash_password(update_data["password_hash"])
        existing_teacher.token_version = (existing_teacher.token_version or 1) + 1
    else:
        update_data.pop("password_hash", None)

    for key, value in update_data.items():
        setattr(existing_teacher, key, value)

    if update_data.get("is_active") is False:
        existing_teacher.token_version = (existing_teacher.token_version or 1) + 1

    db.commit()
    db.refresh(existing_teacher)
    logger.info("Teacher updated: teacher_id=%s", teacher_id)
    return JSONResponse(status_code=200, content={"message": "Teacher updated successfully"})


def delete_teacher_service(teacher_id: str, db: Session):
    teacher = db.query(TeacherModel).filter(TeacherModel.teacher_id == teacher_id).first()
    if not teacher:
        raise HTTPException(status_code=404, detail="Teacher not found")

    # Soft deactivation preserves subjects, timetable, marks, and attendance history
    teacher.is_active = False
    teacher.token_version = (teacher.token_version or 1) + 1
    db.commit()

    logger.info("Teacher deactivated: teacher_id=%s", teacher_id)
    return JSONResponse(status_code=200, content={"message": f"Teacher {teacher_id} deactivated successfully"})
