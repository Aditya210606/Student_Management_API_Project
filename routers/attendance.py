from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database.session import get_db
from dependencies.permissions import admin_required, any_authenticated, teacher_or_admin_required
from schemas.attendance import Attendance, AttendanceResponse, SearchAttendance, UpdateAttendance
from services.attendance_service import (
    create_attendance_service,
    delete_attendance_service,
    search_attendance_service,
    update_attendance_info_service,
    view_all_attendance_service,
    view_particular_attendance_service,
)


router = APIRouter(prefix="/attendance", tags=["Attendance"])


@router.post("/create")
def create_attendance(attendance: Attendance, db: Session = Depends(get_db), current_user=Depends(teacher_or_admin_required)):
    return create_attendance_service(attendance, db, current_user)


@router.get("/", response_model=List[AttendanceResponse])
def view_all_attendance(db: Session = Depends(get_db), current_user=Depends(any_authenticated)):
    return view_all_attendance_service(db, current_user)


@router.get("/search")
def search_attendance(filters: SearchAttendance = Depends(), db: Session = Depends(get_db), current_user=Depends(any_authenticated)):
    return search_attendance_service(filters, db, current_user)


@router.get("/{attendance_id}", response_model=AttendanceResponse)
def view_particular_attendance(attendance_id: str, db: Session = Depends(get_db), current_user=Depends(any_authenticated)):
    return view_particular_attendance_service(attendance_id, db, current_user)


@router.put("/{attendance_id}")
def update_attendance_info(attendance_id: str, update_attendance: UpdateAttendance, db: Session = Depends(get_db), current_user=Depends(teacher_or_admin_required)):
    return update_attendance_info_service(attendance_id, update_attendance, db, current_user)


@router.delete("/{attendance_id}")
def delete_attendance(attendance_id: str, db: Session = Depends(get_db), current_user=Depends(admin_required)):
    return delete_attendance_service(attendance_id, db)
