import logging
from fastapi import HTTPException, status
from fastapi.responses import JSONResponse
from sqlalchemy import tuple_
from sqlalchemy.orm import Session

from core.security import hash_password
from database.session import sort_and_paginate
from dependencies.permissions import get_teacher_assignments, verify_teacher_student_access
from models.department import DepartmentModel
from models.student import Student as StudentModel
from schemas.students import Student, StudentResponse, StudentSearch, UpdateStudent

logger = logging.getLogger("college_erp.security")


def create_student_service(student: Student, db: Session):
    if db.query(StudentModel).filter(StudentModel.student_id == student.student_id).first():
        raise HTTPException(status_code=409, detail="Student already exists")

    if db.query(StudentModel).filter(StudentModel.email == student.email).first():
        raise HTTPException(status_code=409, detail="Email already registered")

    if db.query(StudentModel).filter(StudentModel.phone_number == student.phone_number).first():
        raise HTTPException(status_code=409, detail="Phone number already registered")

    if not db.query(DepartmentModel).filter(DepartmentModel.department_id == student.department_id).first():
        raise HTTPException(status_code=404, detail="Department not found")

    new_student = StudentModel(
        student_id=student.student_id,
        first_name=student.first_name,
        last_name=student.last_name,
        email=student.email,
        phone_number=student.phone_number,
        age=student.age,
        gender=student.gender,
        admission_year=student.admission_year,
        year=student.year,
        cgpa=student.cgpa,
        city=student.city,
        department_id=student.department_id,
        password_hash=hash_password(student.password),
        date_of_birth=student.date_of_birth,
        address=student.address,
        semester=student.semester,
        is_active=True,
        token_version=1,
    )

    db.add(new_student)
    db.commit()
    db.refresh(new_student)

    logger.info("Student created: student_id=%s", new_student.student_id)
    return JSONResponse(status_code=201, content={"message": "Student created successfully"})


def view_all_students_service(db: Session, current_user: dict):
    role = current_user["role"]
    user = current_user["user"]

    if role == "admin":
        return db.query(StudentModel).all()

    if role == "student":
        return db.query(StudentModel).filter(StudentModel.student_id == user.student_id).all()

    if role == "teacher":
        _, dept_sem_pairs, _ = get_teacher_assignments(user.teacher_id, db)
        if not dept_sem_pairs:
            return []
        return (
            db.query(StudentModel)
            .filter(tuple_(StudentModel.department_id, StudentModel.semester).in_(dept_sem_pairs))
            .all()
        )

    raise HTTPException(status_code=403, detail="Insufficient permissions")


def view_particular_student_service(student_id: str, db: Session, current_user: dict):
    role = current_user["role"]
    user = current_user["user"]

    if role == "student" and student_id != user.student_id:
        raise HTTPException(status_code=403, detail="Access denied: cannot view another student's profile")

    student = db.query(StudentModel).filter(StudentModel.student_id == student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    if role == "teacher":
        verify_teacher_student_access(user.teacher_id, student, db)

    return student


def update_student_info_service(student_id: str, update_student: UpdateStudent, db: Session):
    student = db.query(StudentModel).filter(StudentModel.student_id == student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    updated_data = update_student.model_dump(exclude_unset=True)

    if "department_id" in updated_data and updated_data["department_id"]:
        if not db.query(DepartmentModel).filter(DepartmentModel.department_id == updated_data["department_id"]).first():
            raise HTTPException(status_code=404, detail="Department not found")

    if "password" in updated_data and updated_data["password"]:
        updated_data["password_hash"] = hash_password(updated_data.pop("password"))
        student.token_version = (student.token_version or 1) + 1
    else:
        updated_data.pop("password", None)

    for key, value in updated_data.items():
        setattr(student, key, value)

    if updated_data.get("is_active") is False:
        student.token_version = (student.token_version or 1) + 1

    db.commit()
    db.refresh(student)
    logger.info("Student updated: student_id=%s fields=%s", student_id, sorted(updated_data.keys() - {"password_hash"}))
    return JSONResponse(status_code=200, content={"message": "Student updated successfully"})


def search_students_service(filters: StudentSearch, db: Session, current_user: dict):
    role = current_user["role"]
    user = current_user["user"]

    query = db.query(StudentModel)

    if role == "student":
        if filters.student_id and filters.student_id != user.student_id:
            raise HTTPException(status_code=403, detail="Access denied: cannot search other students")
        
        query = query.filter(StudentModel.student_id == user.student_id)

    elif role == "teacher":
        _, dept_sem_pairs, _ = get_teacher_assignments(user.teacher_id, db)

        if filters.student_id:
            target = db.query(StudentModel).filter(StudentModel.student_id == filters.student_id).first()
            if target:
                verify_teacher_student_access(user.teacher_id, target, db)
            elif not dept_sem_pairs:
                raise HTTPException(status_code=403, detail="Access denied: no assigned students")
        if not dept_sem_pairs:
            return {"total_students": 0, "filtered_students": 0, "page": filters.page, "limit": filters.limit, "students": []}
        query = query.filter(tuple_(StudentModel.department_id, StudentModel.semester).in_(dept_sem_pairs))

    total_students = query.count()

    if filters.student_id:
        query = query.filter(StudentModel.student_id == filters.student_id)
    if filters.first_name:
        query = query.filter(StudentModel.first_name.ilike(f"%{filters.first_name}%"))
    if filters.last_name:
        query = query.filter(StudentModel.last_name.ilike(f"%{filters.last_name}%"))
    if filters.email:
        query = query.filter(StudentModel.email.ilike(f"%{filters.email}%"))
    if filters.phone_number:
        query = query.filter(StudentModel.phone_number == filters.phone_number)
    if filters.age is not None:
        query = query.filter(StudentModel.age == filters.age)
    if filters.gender:
        query = query.filter(StudentModel.gender == filters.gender)
    if filters.city:
        query = query.filter(StudentModel.city.ilike(f"%{filters.city}%"))
    if filters.department_id:
        query = query.filter(StudentModel.department_id == filters.department_id)
    if filters.year is not None:
        query = query.filter(StudentModel.year == filters.year)
    if filters.semester is not None:
        query = query.filter(StudentModel.semester == filters.semester)
    if filters.admission_year is not None:
        query = query.filter(StudentModel.admission_year == filters.admission_year)
    if filters.cgpa is not None:
        query = query.filter(StudentModel.cgpa == filters.cgpa)
    if filters.min_cgpa is not None:
        query = query.filter(StudentModel.cgpa >= filters.min_cgpa)
    if filters.max_cgpa is not None:
        query = query.filter(StudentModel.cgpa <= filters.max_cgpa)

    filtered_students, students = sort_and_paginate(query, StudentModel, filters)

    return {
        "total_students": total_students,
        "filtered_students": filtered_students,
        "page": filters.page,
        "limit": filters.limit,
        "students": [StudentResponse.model_validate(s) for s in students],
    }


def delete_student_service(student_id: str, db: Session):
    student = db.query(StudentModel).filter(StudentModel.student_id == student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    # Soft deactivation preserves academic, attendance, marks, and fee records
    student.is_active = False
    student.token_version = (student.token_version or 1) + 1
    db.commit()

    logger.info("Student deactivated: student_id=%s", student_id)
    return JSONResponse(status_code=200, content={"message": "Student deactivated"})


def student_department_info(db: Session):
    rows = (
        db.query(
            StudentModel.student_id,
            StudentModel.first_name,
            StudentModel.last_name,
            DepartmentModel.department_name,
        )
        .join(DepartmentModel)
        .all()
    )
    return [
        {
            "student_id": r[0],
            "first_name": r[1],
            "last_name": r[2],
            "department_name": r[3],
        }
        for r in rows
    ]
