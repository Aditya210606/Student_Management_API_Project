import logging
from fastapi import HTTPException
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from database.session import sort_and_paginate
from models.department import DepartmentModel
from models.subject import SubjectModel
from models.teacher import TeacherModel
from models.timetable import TimetableModel
from schemas.timetable import SearchTimetable, Timetable, TimetableResponse, UpdateTimetable

logger = logging.getLogger("college_erp.security")


def create_timetable_service(timetable: Timetable, db: Session):
    
    if db.query(TimetableModel).filter(TimetableModel.timetable_id == timetable.timetable_id).first():
        raise HTTPException(status_code=409, detail="Timetable already exists")

    if not db.query(DepartmentModel).filter(DepartmentModel.department_id == timetable.department_id).first():
        raise HTTPException(status_code=404, detail="Department not found")
    if not db.query(SubjectModel).filter(SubjectModel.subject_id == timetable.subject_id).first():
        raise HTTPException(status_code=404, detail="Subject not found")
    if not db.query(TeacherModel).filter(TeacherModel.teacher_id == timetable.teacher_id).first():
        raise HTTPException(status_code=404, detail="Teacher not found")

    new_timetable = TimetableModel(
        timetable_id=timetable.timetable_id,
        department_id=timetable.department_id,
        semester=timetable.semester,
        section=timetable.section,
        subject_id=timetable.subject_id,
        teacher_id=timetable.teacher_id,
        day=timetable.day,
        lecture_number=timetable.lecture_number,
        start_time=timetable.start_time,
        end_time=timetable.end_time,
        classroom=timetable.classroom,
        academic_year=timetable.academic_year,
        is_active=timetable.is_active,
    )

    db.add(new_timetable)
    db.commit()
    db.refresh(new_timetable)
    logger.info("Timetable created: timetable_id=%s", new_timetable.timetable_id)
    return JSONResponse(status_code=201, content={"message": "Timetable created successfully"})


def _scope_timetable_query(query, current_user: dict):
    role = current_user["role"]
    user = current_user["user"]
    if role == "admin":
        return query
    if role == "teacher":
        return query.filter(TimetableModel.teacher_id == user.teacher_id)
    if role == "student":
        return query.filter(
            TimetableModel.department_id == user.department_id,
            TimetableModel.semester == user.semester,
        )
    raise HTTPException(status_code=403, detail="Insufficient permissions")


def view_all_timetable_service(db: Session, current_user: dict):
    return _scope_timetable_query(db.query(TimetableModel), current_user).all()


def search_timetable_service(filters: SearchTimetable, db: Session, current_user: dict):
    role = current_user["role"]
    user = current_user["user"]

    if role == "teacher":
        if filters.teacher_id and filters.teacher_id != user.teacher_id:
            raise HTTPException(status_code=403, detail="Access denied: cannot view another teacher's timetable")
    elif role == "student":
        if filters.department_id and filters.department_id != user.department_id:
            raise HTTPException(status_code=403, detail="Access denied: cannot view another department's timetable")
        if filters.semester is not None and filters.semester != user.semester:
            raise HTTPException(status_code=403, detail="Access denied: cannot view another semester's timetable")

    query = _scope_timetable_query(db.query(TimetableModel), current_user)
    total_timetable = query.count()

    if filters.timetable_id:
        query = query.filter(TimetableModel.timetable_id == filters.timetable_id)
    if filters.department_id:
        query = query.filter(TimetableModel.department_id == filters.department_id)
    if filters.semester is not None:
        query = query.filter(TimetableModel.semester == filters.semester)
    if filters.section:
        query = query.filter(TimetableModel.section == filters.section)
    if filters.subject_id:
        query = query.filter(TimetableModel.subject_id == filters.subject_id)
    if filters.teacher_id:
        query = query.filter(TimetableModel.teacher_id == filters.teacher_id)
    if filters.day:
        query = query.filter(TimetableModel.day == filters.day)
    if filters.lecture_number is not None:
        query = query.filter(TimetableModel.lecture_number == filters.lecture_number)
    if filters.start_time:
        query = query.filter(TimetableModel.start_time == filters.start_time)
    if filters.end_time:
        query = query.filter(TimetableModel.end_time == filters.end_time)
    if filters.classroom:
        query = query.filter(TimetableModel.classroom == filters.classroom)
    if filters.academic_year:
        query = query.filter(TimetableModel.academic_year == filters.academic_year)
    if filters.is_active is not None:
        query = query.filter(TimetableModel.is_active == filters.is_active)

    filtered_timetable, timetable = sort_and_paginate(query, TimetableModel, filters)

    return {
        "total_timetable": total_timetable,
        "filtered_timetable": filtered_timetable,
        "page": filters.page,
        "limit": filters.limit,
        "timetable": [TimetableResponse.model_validate(t) for t in timetable],
    }


def view_particular_timetable_service(timetable_id: str, db: Session, current_user: dict):
    role = current_user["role"]
    user = current_user["user"]

    particular_timetable = db.query(TimetableModel).filter(TimetableModel.timetable_id == timetable_id).first()
    if not particular_timetable:
        raise HTTPException(status_code=404, detail="Timetable not found")
    
    print("Department object:", particular_timetable.department)
    print("Subject object:", particular_timetable.subject)
    print("Teacher object:", particular_timetable.teacher)

    print("Department name:", particular_timetable.department.department_name)
    print("Subject name:", particular_timetable.subject.subject_name)
    print("Teacher name:", particular_timetable.teacher.first_name)

    return particular_timetable


def update_timetable_info_service(timetable_id: str, update_timetable: UpdateTimetable, db: Session):
    existing_timetable = db.query(TimetableModel).filter(TimetableModel.timetable_id == timetable_id).first()
    if not existing_timetable:
        raise HTTPException(status_code=404, detail="Timetable not found")

    update_data = update_timetable.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(existing_timetable, key, value)

    db.commit()
    db.refresh(existing_timetable)
    logger.info("Timetable updated: timetable_id=%s", timetable_id)
    return JSONResponse(status_code=200, content={"message": "Timetable updated successfully"})


def delete_timetable_service(timetable_id: str, db: Session):
    timetable = db.query(TimetableModel).filter(TimetableModel.timetable_id == timetable_id).first()
    if not timetable:
        raise HTTPException(status_code=404, detail="Timetable not found")

    db.delete(timetable)
    db.commit()
    logger.info("Timetable deleted: timetable_id=%s", timetable_id)
    return JSONResponse(status_code=200, content={"message": f"{timetable_id} timetable deleted successfully"})
