from typing import Union
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database.session import get_db
from dependencies.permissions import admin_required, any_authenticated
from schemas.teachers import Teacher, TeacherBasicResponse, TeacherResponse, TeacherSearch, UpdateTeacher
from services.teachers_service import (
    create_teacher_service,
    delete_teacher_service,
    search_teacher_service,
    update_teacher_info_service,
    view_all_teacher_service,
    view_particular_teacher_service,
)


router = APIRouter(prefix="/teachers", tags=["Teachers"])


@router.post("/create")
def create_teacher(teacher: Teacher, db: Session = Depends(get_db), current_user=Depends(admin_required)):
    return create_teacher_service(teacher, db)


@router.get("/", response_model=list[Union[TeacherResponse, TeacherBasicResponse]])
def view_all_teacher(db: Session = Depends(get_db), current_user=Depends(any_authenticated)):
    return view_all_teacher_service(db, current_user)


@router.get("/search")
def search_teacher(filters: TeacherSearch = Depends(), db: Session = Depends(get_db), current_user=Depends(any_authenticated)):
    return search_teacher_service(filters, db, current_user)


@router.get("/{teacher_id}", response_model=Union[TeacherResponse, TeacherBasicResponse])
def view_particular_teacher(teacher_id: str, db: Session = Depends(get_db), current_user=Depends(any_authenticated)):
    return view_particular_teacher_service(teacher_id, db, current_user)


@router.put("/{teacher_id}")
def update_teacher_info(teacher_id: str, update_teacher: UpdateTeacher, db: Session = Depends(get_db), current_user=Depends(admin_required)):
    return update_teacher_info_service(teacher_id, update_teacher, db)


@router.delete("/{teacher_id}")
def delete_teacher(teacher_id: str, db: Session = Depends(get_db), current_user=Depends(admin_required)):
    return delete_teacher_service(teacher_id, db)
