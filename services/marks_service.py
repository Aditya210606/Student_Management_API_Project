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
from models.marks import MarksModel
from models.student import Student as StudentModel
from models.subject import SubjectModel
from models.teacher import TeacherModel
from schemas.marks import Marks, MarksResponse, SearchMarks, UpdateMarks

logger = logging.getLogger("college_erp.security")


def create_marks_service(marks: Marks, db: Session, current_user: dict):
    if db.query(MarksModel).filter(MarksModel.mark_id == marks.mark_id).first():
        raise HTTPException(status_code=409, detail="Marks already exist")

    student = db.query(StudentModel).filter(StudentModel.student_id == marks.student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    subject = db.query(SubjectModel).filter(SubjectModel.subject_id == marks.subject_id).first()
    if not subject:
        raise HTTPException(status_code=404, detail="Subject not found")

    teacher = db.query(TeacherModel).filter(TeacherModel.teacher_id == marks.teacher_id).first()
    if not teacher:
        raise HTTPException(status_code=404, detail="Teacher not found")

    role = current_user["role"]
    verify_academic_write_scope(current_user, marks.teacher_id, student, subject, db)

    duplicate = (
        db.query(MarksModel)
        .filter(MarksModel.student_id == marks.student_id, MarksModel.subject_id == marks.subject_id)
        .first()
    )
    if duplicate:
        raise HTTPException(status_code=409, detail="Marks for this student and subject already exist")

    new_marks = MarksModel(
        mark_id=marks.mark_id,
        student_id=marks.student_id,
        subject_id=marks.subject_id,
        teacher_id=marks.teacher_id,
        internal_marks=marks.internal_marks,
        external_marks=marks.external_marks,
        practical_marks=marks.practical_marks,
        total_marks=marks.total_marks,
        grade=marks.grade,
        result=marks.result,
        remarks=marks.remarks,
    )

    db.add(new_marks)
    db.commit()
    db.refresh(new_marks)
    logger.info("Marks created: mark_id=%s actor_role=%s", new_marks.mark_id, role)
    return JSONResponse(status_code=201, content={"message": "Marks created successfully"})


def view_all_marks_service(db: Session, current_user: dict):
    query, _ = scope_academic_query(MarksModel, MarksModel.mark_id, db.query(MarksModel), current_user, db)
    return query.all()


def search_marks_service(filters: SearchMarks, db: Session, current_user: dict):
    query, subject_ids = scope_academic_query(MarksModel, MarksModel.mark_id, db.query(MarksModel), current_user, db)
    validate_academic_search_filters(filters, current_user, db, subject_ids)

    total_marks = query.count()

    if filters.mark_id:
        query = query.filter(MarksModel.mark_id == filters.mark_id)
    if filters.student_id:
        query = query.filter(MarksModel.student_id == filters.student_id)
    if filters.subject_id:
        query = query.filter(MarksModel.subject_id == filters.subject_id)
    if filters.teacher_id:
        query = query.filter(MarksModel.teacher_id == filters.teacher_id)
    if filters.internal_marks is not None:
        query = query.filter(MarksModel.internal_marks == filters.internal_marks)
    if filters.external_marks is not None:
        query = query.filter(MarksModel.external_marks == filters.external_marks)
    if filters.practical_marks is not None:
        query = query.filter(MarksModel.practical_marks == filters.practical_marks)
    if filters.total_marks is not None:
        query = query.filter(MarksModel.total_marks == filters.total_marks)
    if filters.grade:
        query = query.filter(MarksModel.grade == filters.grade)
    if filters.result:
        query = query.filter(MarksModel.result == filters.result)

    filtered_marks, marks = sort_and_paginate(query, MarksModel, filters)

    return {
        "total_marks": total_marks,
        "filtered_marks": filtered_marks,
        "page": filters.page,
        "limit": filters.limit,
        "marks": [MarksResponse.model_validate(m) for m in marks],
    }


def view_particular_marks_service(mark_id: str, db: Session, current_user: dict):
    role = current_user["role"]
    user = current_user["user"]

    particular_marks = db.query(MarksModel).filter(MarksModel.mark_id == mark_id).first()
    if not particular_marks:
        raise HTTPException(status_code=404, detail="Marks not found")

    if role == "student" and particular_marks.student_id != user.student_id:
        raise HTTPException(status_code=403, detail="Access denied: cannot view another student's marks")
    if role == "teacher":
        verify_teacher_subject_access(user.teacher_id, particular_marks.subject_id, db)

    return particular_marks


def update_marks_info_service(mark_id: str, update_marks: UpdateMarks, db: Session, current_user: dict):
    existing_marks = db.query(MarksModel).filter(MarksModel.mark_id == mark_id).first()
    if not existing_marks:
        raise HTTPException(status_code=404, detail="Marks not found")

    role = current_user["role"]
    user = current_user["user"]
    if role == "teacher":
        if existing_marks.teacher_id != user.teacher_id:
            raise HTTPException(status_code=403, detail="Access denied: cannot modify another teacher's marks record")
        verify_teacher_subject_access(user.teacher_id, existing_marks.subject_id, db)

    update_data = update_marks.model_dump(exclude_unset=True)

    new_internal = update_data.get("internal_marks", existing_marks.internal_marks)
    new_external = update_data.get("external_marks", existing_marks.external_marks)
    new_practical = update_data.get("practical_marks", existing_marks.practical_marks)
    new_total = update_data.get("total_marks", existing_marks.total_marks)
    new_grade = update_data.get("grade", existing_marks.grade)
    new_result = update_data.get("result", existing_marks.result)

    expected_total = new_internal + new_external + (new_practical or 0)
    if abs(new_total - expected_total) > 1e-6:
        raise HTTPException(status_code=422, detail="total_marks must equal internal_marks + external_marks + practical_marks")
    if (new_grade == "F" and new_result != "Fail") or (new_grade != "F" and new_result != "Pass"):
        raise HTTPException(status_code=422, detail="Grade and result values are inconsistent")

    for key, value in update_data.items():
        setattr(existing_marks, key, value)

    db.commit()
    db.refresh(existing_marks)
    logger.info("Marks updated: mark_id=%s actor_role=%s", mark_id, role)
    return JSONResponse(status_code=200, content={"message": "Marks updated successfully"})


def delete_marks_service(mark_id: str, db: Session):
    marks = db.query(MarksModel).filter(MarksModel.mark_id == mark_id).first()
    if not marks:
        raise HTTPException(status_code=404, detail="Marks not found")

    db.delete(marks)
    db.commit()
    logger.info("Marks deleted: mark_id=%s", mark_id)
    return JSONResponse(status_code=200, content={"message": f"{mark_id} marks deleted successfully"})
