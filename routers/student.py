from fastapi import APIRouter, Depends
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from schemas.students import Student, StudentSearch, StudentResponse, UpdateStudent
from services.students_service import (
    create_student_service,
    view_all_students_service,
    search_students_service,
    view_particular_student_service,
    update_student_info_service,
    delete_student_service,
    student_department_info
)
from database.session import get_db
from dependencies.permissions import admin_required, any_authenticated


router = APIRouter(prefix="/students", tags=["Students"])


@router.post("/create")
def create_student(student: Student, db: Session = Depends(get_db), current_user=Depends(any_authenticated)):
    return create_student_service(student, db)


@router.get("/")
def view_all_students(db: Session = Depends(get_db), current_user=Depends(any_authenticated)):
    return view_all_students_service(db)


@router.get("/search")
def search_students(filters: StudentSearch = Depends(), db: Session = Depends(get_db), current_user=Depends(any_authenticated)):
    return search_students_service(filters, db)


@router.get("/report")
def student_report(db: Session = Depends(get_db), current_user=Depends(admin_required)):
    return student_department_info(db)


@router.get("/{student_id}", response_model=StudentResponse)
def view_particular_student(student_id: str, db: Session = Depends(get_db), current_user=Depends(any_authenticated)):
    return view_particular_student_service(student_id, db)


@router.put("/{student_id}")
def update_student_info(student_id: str, update_student: UpdateStudent, db: Session = Depends(get_db), current_user=Depends(admin_required)):
    return update_student_info_service(student_id, update_student, db)


@router.delete("/{student_id}")
def delete_student(student_id: str, db: Session = Depends(get_db), current_user=Depends(admin_required)):
    return delete_student_service(student_id, db)
