from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database.session import get_db
from dependencies.permissions import admin_required, any_authenticated, teacher_or_admin_required
from schemas.marks import Marks, MarksResponse, SearchMarks, UpdateMarks
from services.marks_service import (
    create_marks_service,
    delete_marks_service,
    search_marks_service,
    update_marks_info_service,
    view_all_marks_service,
    view_particular_marks_service,
)


router = APIRouter(prefix="/marks", tags=["Marks"])


@router.post("/create")
def create_marks(marks: Marks, db: Session = Depends(get_db), current_user=Depends(teacher_or_admin_required)):
    return create_marks_service(marks, db, current_user)


@router.get("/", response_model=List[MarksResponse])
def view_all_marks(db: Session = Depends(get_db), current_user=Depends(any_authenticated)):
    return view_all_marks_service(db, current_user)


@router.get("/search")
def search_marks(filters: SearchMarks = Depends(), db: Session = Depends(get_db), current_user=Depends(any_authenticated)):
    return search_marks_service(filters, db, current_user)


@router.get("/{marks_id}", response_model=MarksResponse)
def view_particular_marks(marks_id: str, db: Session = Depends(get_db), current_user=Depends(any_authenticated)):
    return view_particular_marks_service(marks_id, db, current_user)


@router.put("/{marks_id}")
def update_marks_info(marks_id: str, update_marks: UpdateMarks, db: Session = Depends(get_db), current_user=Depends(teacher_or_admin_required)):
    return update_marks_info_service(marks_id, update_marks, db, current_user)


@router.delete("/{marks_id}")
def delete_marks(marks_id: str, db: Session = Depends(get_db), current_user=Depends(admin_required)):
    return delete_marks_service(marks_id, db)
