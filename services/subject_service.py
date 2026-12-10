import logging
from fastapi import HTTPException
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from database.session import sort_and_paginate
from dependencies.permissions import get_teacher_assignments
from models.department import DepartmentModel
from models.marks import MarksModel
from models.subject import SubjectModel
from models.teacher import TeacherModel
from models.timetable import TimetableModel
from schemas.subject import SearchSubject, Subject, SubjectResponse, UpdateSubject

logger = logging.getLogger("college_erp.security")


def create_subject_service(subjects: list[Subject], db: Session):
    created_subjects = 0
    skipped_subjects = []

    for subject in subjects:
        existing_subject = db.query(SubjectModel).filter(SubjectModel.subject_id == subject.subject_id).first()
        if existing_subject:
            skipped_subjects.append(subject.subject_id)
            continue

        if not db.query(DepartmentModel).filter(DepartmentModel.department_id == subject.department_id).first():
            raise HTTPException(status_code=404, detail=f"Department {subject.department_id} not found")
        if not db.query(TeacherModel).filter(TeacherModel.teacher_id == subject.teacher_id).first():
            raise HTTPException(status_code=404, detail=f"Teacher {subject.teacher_id} not found")
        if db.query(SubjectModel).filter(SubjectModel.subject_code == subject.subject_code).first():
            raise HTTPException(status_code=409, detail=f"Subject code {subject.subject_code} already exists")

        new_subject = SubjectModel(
            subject_id=subject.subject_id,
            subject_name=subject.subject_name,
            subject_code=subject.subject_code,
            department_id=subject.department_id,
            semester=subject.semester,
            credits=subject.credits,
            subject_type=subject.subject_type,
            teacher_id=subject.teacher_id,
            description=subject.description,
            is_active=subject.is_active,
        )
        db.add(new_subject)
        created_subjects += 1

    db.commit()
    logger.info("Subjects created: count=%s skipped=%s", created_subjects, skipped_subjects)
    return {
        "message": "Subjects inserted successfully.",
        "created_subjects": created_subjects,
        "skipped_subjects": skipped_subjects,
    }


def _scope_subject_query(query, current_user: dict, db: Session):
    role = current_user["role"]
    user = current_user["user"]
    if role == "admin":
        return query, None
    if role == "teacher":
        subject_ids, _, _ = get_teacher_assignments(user.teacher_id, db)
        if not subject_ids:
            return query.filter(SubjectModel.subject_id == None), set()  # noqa: E711
        return query.filter(SubjectModel.subject_id.in_(subject_ids)), subject_ids
    if role == "student":
        return query.filter(
            SubjectModel.department_id == user.department_id,
            SubjectModel.semester == user.semester,
        ), None
    raise HTTPException(status_code=403, detail="Insufficient permissions")


def view_all_subject_service(db: Session, current_user: dict):
    query, _ = _scope_subject_query(db.query(SubjectModel), current_user, db)
    return query.all()


def view_particular_subject_service(subject_id: str, db: Session, current_user: dict):
    role = current_user["role"]
    user = current_user["user"]

    if role == "teacher":
        subject_ids, _, _ = get_teacher_assignments(user.teacher_id, db)
        if subject_id not in subject_ids:
            raise HTTPException(status_code=403, detail="Access denied: subject is not assigned to you")

    existing_subject = db.query(SubjectModel).filter(SubjectModel.subject_id == subject_id).first()
    if not existing_subject:
        raise HTTPException(status_code=404, detail="Subject not found")

    if role == "student" and (
        existing_subject.department_id != user.department_id or existing_subject.semester != user.semester
    ):
        raise HTTPException(status_code=403, detail="Access denied: not enrolled in this subject")

    return existing_subject


def update_subject_info_service(subject_id: str, updatesubject: UpdateSubject, db: Session):
    existing_subject = db.query(SubjectModel).filter(SubjectModel.subject_id == subject_id).first()
    if not existing_subject:
        raise HTTPException(status_code=404, detail="Subject not found")

    updated_data = updatesubject.model_dump(exclude_unset=True)
    if "department_id" in updated_data and updated_data["department_id"]:
        if not db.query(DepartmentModel).filter(DepartmentModel.department_id == updated_data["department_id"]).first():
            raise HTTPException(status_code=404, detail="Department not found")
    if "teacher_id" in updated_data and updated_data["teacher_id"]:
        if not db.query(TeacherModel).filter(TeacherModel.teacher_id == updated_data["teacher_id"]).first():
            raise HTTPException(status_code=404, detail="Teacher not found")

    for key, value in updated_data.items():
        setattr(existing_subject, key, value)

    db.commit()
    db.refresh(existing_subject)
    logger.info("Subject updated: subject_id=%s", subject_id)
    return JSONResponse(status_code=200, content={"message": "Subject updated successfully"})


def search_subject_service(filters: SearchSubject, db: Session, current_user: dict):
    role = current_user["role"]
    user = current_user["user"]

    query, subject_ids = _scope_subject_query(db.query(SubjectModel), current_user, db)

    if role == "teacher":
        if filters.subject_id and filters.subject_id not in subject_ids:
            raise HTTPException(status_code=403, detail="Access denied: subject is not assigned to you")
        if filters.teacher_id and filters.teacher_id != user.teacher_id:
            raise HTTPException(status_code=403, detail="Access denied: cannot search another teacher's subjects")
    elif role == "student":
        if filters.department_id and filters.department_id != user.department_id:
            raise HTTPException(status_code=403, detail="Access denied: cannot view other department subjects")
        if filters.semester is not None and filters.semester != user.semester:
            raise HTTPException(status_code=403, detail="Access denied: cannot view other semester subjects")
        if filters.subject_id:
            subj = db.query(SubjectModel).filter(SubjectModel.subject_id == filters.subject_id).first()
            if subj and (subj.department_id != user.department_id or subj.semester != user.semester):
                raise HTTPException(status_code=403, detail="Access denied: not enrolled in this subject")

    total_subjects = query.count()

    if filters.subject_id is not None:
        query = query.filter(SubjectModel.subject_id == filters.subject_id)
    if filters.subject_name is not None:
        query = query.filter(SubjectModel.subject_name.ilike(f"%{filters.subject_name}%"))
    if filters.subject_code is not None:
        query = query.filter(SubjectModel.subject_code.ilike(f"%{filters.subject_code}%"))
    if filters.department_id is not None:
        query = query.filter(SubjectModel.department_id == filters.department_id)
    if filters.semester is not None:
        query = query.filter(SubjectModel.semester == filters.semester)
    if filters.credits is not None:
        query = query.filter(SubjectModel.credits == filters.credits)
    if filters.subject_type is not None:
        query = query.filter(SubjectModel.subject_type == filters.subject_type)
    if filters.teacher_id is not None:
        query = query.filter(SubjectModel.teacher_id == filters.teacher_id)
    if filters.is_active is not None:
        query = query.filter(SubjectModel.is_active == filters.is_active)

    filtered_subjects, subjects = sort_and_paginate(query, SubjectModel, filters)

    return {
        "total_subjects": total_subjects,
        "filtered_subjects": filtered_subjects,
        "page": filters.page,
        "limit": filters.limit,
        "subjects": [SubjectResponse.model_validate(s) for s in subjects],
    }


def delete_subject_service(subject_id: str, db: Session):
    subject = db.query(SubjectModel).filter(SubjectModel.subject_id == subject_id).first()
    if not subject:
        raise HTTPException(status_code=404, detail="Subject not found")

    has_refs = (
        db.query(MarksModel).filter(MarksModel.subject_id == subject_id).first()
        or db.query(TimetableModel).filter(TimetableModel.subject_id == subject_id).first()
    )
    if has_refs:
        subject.is_active = False
        db.commit()
        logger.info("Subject deactivated (has linked records): subject_id=%s", subject_id)
        return JSONResponse(status_code=200, content={"message": "Subject deactivated"})

    db.delete(subject)
    db.commit()
    logger.info("Subject deleted: subject_id=%s", subject_id)
    return JSONResponse(status_code=200, content={"message": "Subject deleted"})
