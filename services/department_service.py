import logging
from fastapi import HTTPException
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from database.session import sort_and_paginate
from dependencies.permissions import get_teacher_assignments
from models.department import DepartmentModel
from models.student import Student as StudentModel
from models.subject import SubjectModel
from models.teacher import TeacherModel
from schemas.departments import Department, DepartmentResponse, SearchDepartment, UpdateDepartment

logger = logging.getLogger("college_erp.security")


def create_department_service(department: Department, db: Session):
    if db.query(DepartmentModel).filter(DepartmentModel.department_id == department.department_id).first():
        raise HTTPException(status_code=409, detail="Department already exists")
    if db.query(DepartmentModel).filter(DepartmentModel.department_code == department.department_code).first():
        raise HTTPException(status_code=409, detail="Department code already exists")
    if db.query(DepartmentModel).filter(DepartmentModel.office_email == department.office_email).first():
        raise HTTPException(status_code=409, detail="Department office email already exists")

    new_department = DepartmentModel(
        department_id=department.department_id,
        department_name=department.department_name,
        department_code=department.department_code,
        hod_id=department.hod_id,
        hod_name=department.hod_name,
        building=department.building,
        floor=department.floor,
        office_room=department.office_room,
        office_email=department.office_email,
        office_phone=department.office_phone,
        description=department.description,
        established_year=department.established_year,
        is_active=department.is_active,
    )

    db.add(new_department)
    db.commit()
    db.refresh(new_department)
    logger.info("Department created: department_id=%s", new_department.department_id)
    return JSONResponse(status_code=201, content={"message": "Department created successfully"})


def allowed_dept_ids_for_user(current_user: dict, db: Session) -> set[str] | None:
    role = current_user["role"]
    user = current_user["user"]
    if role == "admin":
        return None
    if role == "student":
        return {user.department_id}
    if role == "teacher":
        _, _, taught_dept_ids = get_teacher_assignments(user.teacher_id, db)
        return {user.department_id} | taught_dept_ids
    return set()


def view_all_department_service(db: Session, current_user: dict):
    allowed = allowed_dept_ids_for_user(current_user, db)
    query = db.query(DepartmentModel)
    if allowed is not None:
        query = query.filter(DepartmentModel.department_id.in_(allowed))
    return query.all()


def search_department_service(filters: SearchDepartment, db: Session, current_user: dict):
    allowed = allowed_dept_ids_for_user(current_user, db)
    query = db.query(DepartmentModel)

    if allowed is not None:
        if filters.department_id and filters.department_id not in allowed:
            raise HTTPException(status_code=403, detail="Access denied: cannot view unassigned department")
        query = query.filter(DepartmentModel.department_id.in_(allowed))

    total_department = query.count()

    if filters.department_id:
        query = query.filter(DepartmentModel.department_id == filters.department_id)
    if filters.department_name:
        query = query.filter(DepartmentModel.department_name.ilike(f"%{filters.department_name}%"))
    if filters.department_code:
        query = query.filter(DepartmentModel.department_code == filters.department_code)
    if filters.hod_id:
        query = query.filter(DepartmentModel.hod_id == filters.hod_id)
    if filters.hod_name:
        query = query.filter(DepartmentModel.hod_name.ilike(f"%{filters.hod_name}%"))
    if filters.building:
        query = query.filter(DepartmentModel.building == filters.building)
    if filters.floor is not None:
        query = query.filter(DepartmentModel.floor == filters.floor)
    if filters.office_email:
        query = query.filter(DepartmentModel.office_email == filters.office_email)
    if filters.office_phone:
        query = query.filter(DepartmentModel.office_phone == filters.office_phone)
    if filters.established_year is not None:
        query = query.filter(DepartmentModel.established_year == filters.established_year)
    if filters.is_active is not None:
        query = query.filter(DepartmentModel.is_active == filters.is_active)
    if filters.created_at:
        query = query.filter(DepartmentModel.created_at == filters.created_at)

    filtered_department, departments = sort_and_paginate(query, DepartmentModel, filters)

    return {
        "total_department": total_department,
        "filtered_department": filtered_department,
        "page": filters.page,
        "limit": filters.limit,
        "department": [DepartmentResponse.model_validate(d) for d in departments],
    }


def view_particular_department_service(department_id: str, db: Session, current_user: dict):
    allowed = allowed_dept_ids_for_user(current_user, db)
    if allowed is not None and department_id not in allowed:
        raise HTTPException(status_code=403, detail="Access denied: cannot view unassigned department")

    particular_department = db.query(DepartmentModel).filter(DepartmentModel.department_id == department_id).first()
    if not particular_department:
        raise HTTPException(status_code=404, detail="Department not found")
    return particular_department


def update_department_info_service(department_id: str, update_department: UpdateDepartment, db: Session):
    existing_department = db.query(DepartmentModel).filter(DepartmentModel.department_id == department_id).first()
    if not existing_department:
        raise HTTPException(status_code=404, detail="Department not found")

    update_data = update_department.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(existing_department, key, value)

    db.commit()
    db.refresh(existing_department)
    logger.info("Department updated: department_id=%s", department_id)
    return JSONResponse(status_code=200, content={"message": "Department updated successfully"})


def delete_department_service(department_id: str, db: Session):
    department = db.query(DepartmentModel).filter(DepartmentModel.department_id == department_id).first()
    if not department:
        raise HTTPException(status_code=404, detail="Department not found")

    has_refs = (
        db.query(StudentModel).filter(StudentModel.department_id == department_id).first()
        or db.query(TeacherModel).filter(TeacherModel.department_id == department_id).first()
        or db.query(SubjectModel).filter(SubjectModel.department_id == department_id).first()
    )
    if has_refs:
        department.is_active = False
        db.commit()
        logger.info("Department deactivated (has linked records): department_id=%s", department_id)
        return JSONResponse(status_code=200, content={"message": f"{department_id} department deactivated"})

    db.delete(department)
    db.commit()
    logger.info("Department deleted: department_id=%s", department_id)
    return JSONResponse(status_code=200, content={"message": f"{department_id} department deleted"})
