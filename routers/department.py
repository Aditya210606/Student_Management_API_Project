from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from database.session import get_db
from dependencies.permissions import admin_required, any_authenticated
from schemas.departments import Department, DepartmentResponse, SearchDepartment, UpdateDepartment
from services.department_service import (
    create_department_service,
    delete_department_service,
    search_department_service,
    update_department_info_service,
    view_all_department_service,
    view_particular_department_service,
)


router = APIRouter(prefix="/departments", tags=["Departments"])


@router.post("/create")
def create_department(department: Department, db: Session = Depends(get_db), current_user=Depends(admin_required)):
    return create_department_service(department, db)


@router.get("/", response_model=List[DepartmentResponse])
def view_all_department(db: Session = Depends(get_db), current_user=Depends(any_authenticated)):
    return view_all_department_service(db, current_user)


@router.get("/search")
def search_department(filters: SearchDepartment = Depends(), db: Session = Depends(get_db), current_user=Depends(any_authenticated)):
    return search_department_service(filters, db, current_user)


@router.get("/{department_id}", response_model=DepartmentResponse)
def view_particular_department(department_id: str, db: Session = Depends(get_db), current_user=Depends(any_authenticated)):
    return view_particular_department_service(department_id, db, current_user)


@router.put("/{department_id}")
def update_department_info(department_id: str, update_department: UpdateDepartment, db: Session = Depends(get_db), current_user=Depends(admin_required)):
    return update_department_info_service(department_id, update_department, db)


@router.delete("/{department_id}")
def delete_department(department_id: str, db: Session = Depends(get_db), current_user=Depends(admin_required)):
    return delete_department_service(department_id, db)
