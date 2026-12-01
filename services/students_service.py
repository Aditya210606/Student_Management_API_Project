from fastapi import HTTPException
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from schemas.students import Student, StudentSearch, UpdateStudent
from models.student import Student as StudentModel
from models.department import DepartmentModel
from core.security import hash_password


def create_student_service(student: Student, db: Session):

    existing_student = db.query(StudentModel).filter(StudentModel.student_id == student.student_id).first()

    if existing_student:
        raise HTTPException(status_code=409, detail="Student already exists")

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
    )

    db.add(new_student)
    db.commit()
    db.refresh(new_student)

    return JSONResponse(status_code=201, content={"message": "Student created successfully"})


def view_all_students_service(db: Session):

    students = db.query(StudentModel).all()

    if not students:
        raise HTTPException(status_code=404, detail="Students not found")

    return students


def view_particular_student_service(student_id: str, db: Session):

    student = db.query(StudentModel).filter(StudentModel.student_id == student_id).first()

    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    return student


def update_student_info_service(student_id: str, update_student: UpdateStudent, db: Session):

    student = db.query(StudentModel).filter(StudentModel.student_id == student_id).first()

    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    updated_data = update_student.model_dump(exclude_unset=True)

    # If password is being updated, hash it
    if "password" in updated_data and updated_data["password"]:
        updated_data["password_hash"] = hash_password(updated_data.pop("password"))

    for key, value in updated_data.items():
        setattr(student, key, value)

    db.commit()
    db.refresh(student)

    return JSONResponse(status_code=200, content={"message": "Student updated successfully"})


def search_students_service(filters: StudentSearch, db: Session):

    total_students = db.query(StudentModel).count()

    query = db.query(StudentModel)

    # ---------------- Filtering ----------------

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

    # Count after filtering
    filtered_students = query.count()

    # ---------------- Sorting ----------------

    if filters.sort_by:
        column = getattr(StudentModel, filters.sort_by)
        if filters.sort_order == "desc":
            query = query.order_by(column.desc())
        else:
            query = query.order_by(column.asc())

    # ---------------- Pagination ----------------

    page = filters.page
    limit = filters.limit
    offset = (page - 1) * limit
    query = query.offset(offset).limit(limit)

    students = query.all()

    return {
        "total_students": total_students,
        "filtered_students": filtered_students,
        "page": page,
        "limit": limit,
        "students": students,
    }


def delete_student_service(student_id: str, db: Session):

    student = db.query(StudentModel).filter(StudentModel.student_id == student_id).first()

    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    db.delete(student)
    db.commit()

    return JSONResponse(status_code=200, content={"message": "Student deleted"})


def student_department_info(db: Session):

    student = db.query(
        StudentModel.first_name,
        StudentModel.last_name,
        DepartmentModel.department_name,
    ).join(DepartmentModel).all()

    return student
