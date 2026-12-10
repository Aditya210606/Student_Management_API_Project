import logging
from fastapi import HTTPException
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from database.session import sort_and_paginate
from dependencies.permissions import (
    scope_academic_query,
    validate_academic_search_filters,
    verify_academic_write_scope,
    verify_teacher_subject_access,
)
from models.attendance import AttendanceModel
from models.student import Student as StudentModel
from models.subject import SubjectModel
from models.teacher import TeacherModel
from schemas.attendance import Attendance, AttendanceResponse, SearchAttendance, UpdateAttendance

logger = logging.getLogger("college_erp.security")


def create_attendance_service(attendance: Attendance, db: Session, current_user: dict):
    
    if db.query(AttendanceModel).filter(AttendanceModel.attendance_id == attendance.attendance_id).first():
        raise HTTPException(status_code=409, detail="Attendance already exists")

    student = db.query(StudentModel).filter(StudentModel.student_id == attendance.student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    subject = db.query(SubjectModel).filter(SubjectModel.subject_id == attendance.subject_id).first()
    if not subject:
        raise HTTPException(status_code=404, detail="Subject not found")

    teacher = db.query(TeacherModel).filter(TeacherModel.teacher_id == attendance.teacher_id).first()
    if not teacher:
        raise HTTPException(status_code=404, detail="Teacher not found")

    role = current_user["role"]
    verify_academic_write_scope(current_user, attendance.teacher_id, student, subject, db)

    duplicate = (
        db.query(AttendanceModel)
        .filter(
            AttendanceModel.student_id == attendance.student_id,
            AttendanceModel.subject_id == attendance.subject_id,
            AttendanceModel.attendance_date == attendance.attendance_date,
            AttendanceModel.lecture_number == attendance.lecture_number,
        )
        .first()
    )
    if duplicate:
        raise HTTPException(status_code=409, detail="Duplicate attendance record for this student, subject, date, and lecture")

    new_attendance = AttendanceModel(
        attendance_id=attendance.attendance_id,
        student_id=attendance.student_id,
        subject_id=attendance.subject_id,
        teacher_id=attendance.teacher_id,
        attendance_date=attendance.attendance_date,
        lecture_number=attendance.lecture_number,
        status=attendance.status,
        remarks=attendance.remarks,
    )

    db.add(new_attendance)
    db.commit()
    db.refresh(new_attendance)
    logger.info("Attendance created: attendance_id=%s actor_role=%s", new_attendance.attendance_id, role)
    return JSONResponse(status_code=201, content={"message": "Attendance created successfully"})


def view_all_attendance_service(db: Session, current_user: dict):
    query, _ = scope_academic_query(AttendanceModel, AttendanceModel.attendance_id, db.query(AttendanceModel), current_user, db)
    return query.all()


def search_attendance_service(filters: SearchAttendance, db: Session, current_user: dict):
    query, subject_ids = scope_academic_query(AttendanceModel, AttendanceModel.attendance_id, db.query(AttendanceModel), current_user, db)
    validate_academic_search_filters(filters, current_user, db, subject_ids)

    total_attendance = query.count()

    if filters.attendance_id:
        query = query.filter(AttendanceModel.attendance_id == filters.attendance_id)
    if filters.student_id:
        query = query.filter(AttendanceModel.student_id == filters.student_id)
    if filters.subject_id:
        query = query.filter(AttendanceModel.subject_id == filters.subject_id)
    if filters.teacher_id:
        query = query.filter(AttendanceModel.teacher_id == filters.teacher_id)
    if filters.attendance_date:
        query = query.filter(AttendanceModel.attendance_date == filters.attendance_date)
    if filters.lecture_number:
        query = query.filter(AttendanceModel.lecture_number == filters.lecture_number)
    if filters.status:
        query = query.filter(AttendanceModel.status == filters.status)

    filtered_attendance, attendance = sort_and_paginate(query, AttendanceModel, filters)

    return {
        "total_attendance": total_attendance,
        "filtered_attendance": filtered_attendance,
        "page": filters.page,
        "limit": filters.limit,
        "attendance": [AttendanceResponse.model_validate(a) for a in attendance],
    }


def view_particular_attendance_service(attendance_id: str, db: Session, current_user: dict):
    role = current_user["role"]
    user = current_user["user"]

    particular_attendance = db.query(AttendanceModel).filter(AttendanceModel.attendance_id == attendance_id).first()
    if not particular_attendance:
        raise HTTPException(status_code=404, detail="Attendance not found")

    if role == "student" and particular_attendance.student_id != user.student_id:
        raise HTTPException(status_code=403, detail="Access denied: cannot view another student's attendance")
    if role == "teacher":
        verify_teacher_subject_access(user.teacher_id, particular_attendance.subject_id, db)

    return particular_attendance


def update_attendance_info_service(attendance_id: str, update_attendance: UpdateAttendance, db: Session, current_user: dict):
    existing_attendance = db.query(AttendanceModel).filter(AttendanceModel.attendance_id == attendance_id).first()
    if not existing_attendance:
        raise HTTPException(status_code=404, detail="Attendance not found")

    role = current_user["role"]
    user = current_user["user"]
    if role == "teacher":
        if existing_attendance.teacher_id != user.teacher_id:
            raise HTTPException(status_code=403, detail="Access denied: cannot modify another teacher's attendance record")
        verify_teacher_subject_access(user.teacher_id, existing_attendance.subject_id, db)

    update_data = update_attendance.model_dump(exclude_unset=True)
    new_date = update_data.get("attendance_date", existing_attendance.attendance_date)
    new_lecture = update_data.get("lecture_number", existing_attendance.lecture_number)
    if new_date != existing_attendance.attendance_date or new_lecture != existing_attendance.lecture_number:
        duplicate = (
            db.query(AttendanceModel)
            .filter(
                AttendanceModel.student_id == existing_attendance.student_id,
                AttendanceModel.subject_id == existing_attendance.subject_id,
                AttendanceModel.attendance_date == new_date,
                AttendanceModel.lecture_number == new_lecture,
                AttendanceModel.attendance_id != attendance_id,
            )
            .first()
        )
        if duplicate:
            raise HTTPException(status_code=409, detail="Duplicate attendance record for this student, subject, date, and lecture")

    for key, value in update_data.items():
        setattr(existing_attendance, key, value)

    db.commit()
    db.refresh(existing_attendance)
    logger.info("Attendance updated: attendance_id=%s actor_role=%s", attendance_id, role)
    return JSONResponse(status_code=200, content={"message": "Attendance updated successfully"})


def delete_attendance_service(attendance_id: str, db: Session):
    attendance = db.query(AttendanceModel).filter(AttendanceModel.attendance_id == attendance_id).first()
    if not attendance:
        raise HTTPException(status_code=404, detail="Attendance not found")

    db.delete(attendance)
    db.commit()
    logger.info("Attendance deleted: attendance_id=%s", attendance_id)
    return JSONResponse(status_code=200, content={"message": f"{attendance_id} attendance deleted successfully"})
