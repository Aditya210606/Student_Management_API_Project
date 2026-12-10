import logging
from fastapi import Depends, HTTPException, status
from sqlalchemy.orm import Session

from dependencies.auth import get_current_user
from models.subject import SubjectModel
from models.timetable import TimetableModel
from models.student import Student as StudentModel

logger = logging.getLogger("college_erp.security")


ROLE_ERROR_MESSAGES = {
    frozenset({"student"}): "Student access required",
    frozenset({"teacher"}): "Teacher access required",
    frozenset({"admin"}): "Admin access required",
    frozenset({"teacher", "admin"}): "Teacher or Admin access required",
    frozenset({"student", "admin"}): "Student or Admin access required",
}


def role_required(*allowed_roles: str):
    # Reusable RBAC dependency checking that current_user['role'] is in allowed_roles
    allowed_set = frozenset(allowed_roles)

    def checker(current_user=Depends(get_current_user)):
        if current_user["role"] not in allowed_set:
            actor = (
                getattr(current_user["user"], "student_id", None)
                or getattr(current_user["user"], "teacher_id", None)
                or getattr(current_user["user"], "admin_id", None)
            )

            logger.warning("Authorization denied for actor=%s role=%s; required=%s",
                           actor,
                           current_user["role"],
                           allowed_roles,
                           )
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=ROLE_ERROR_MESSAGES.get(allowed_set, "Insufficient permissions"),
                )
        return current_user

    return checker


def student_required(current_user=Depends(role_required("student"))):
    return current_user


def teacher_required(current_user=Depends(role_required("teacher"))):
    return current_user


def admin_required(current_user=Depends(role_required("admin"))):
    return current_user


def teacher_or_admin_required(current_user=Depends(role_required("teacher", "admin"))):
    return current_user


def student_or_admin_required(current_user=Depends(role_required("student", "admin"))):
    return current_user


def any_authenticated(current_user=Depends(get_current_user)):
    return current_user  # Any active logged in user is allowed

def super_admin_required(current_user=Depends(admin_required)):
    if current_user["user"].role != "Super Admin":
        logger.warning(
            "Super Admin access denied for admin_id=%s role=%s",
            current_user["user"].admin_id,
            current_user["user"].role,
        )
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Super Admin access required",
        )
    return current_user


# ─── Resource Level Relationship Helpers ────────────────────────────────────────

def get_teacher_assignments(teacher_id: str, db: Session) -> tuple[set[str], set[tuple[str, int]], set[str]]:
    
    # Returns (assigned_subject_ids, assigned_dept_semester_pairs, assigned_department_ids)
    # derived from SubjectModel and TimetableModel assignments for teacher_id.
    
    subj_rows = db.query(
        SubjectModel.subject_id, SubjectModel.department_id, SubjectModel.semester
    ).filter(SubjectModel.teacher_id == teacher_id).all()

    tt_rows = db.query(
        TimetableModel.subject_id, TimetableModel.department_id, TimetableModel.semester
    ).filter(TimetableModel.teacher_id == teacher_id).all()

    subject_ids: set[str] = set()
    dept_sem_pairs: set[tuple[str, int]] = set()
    dept_ids: set[str] = set()

    for sub_id, dept_id, sem in list(subj_rows) + list(tt_rows):
        subject_ids.add(sub_id)
        dept_sem_pairs.add((dept_id, sem))
        dept_ids.add(dept_id)

    return subject_ids, dept_sem_pairs, dept_ids


def get_student_assigned_teacher_ids(student: StudentModel, db: Session) -> set[str]:
    #  Returns teacher_ids teaching subjects/timetable slots for the student's dept + semester
    subj_teachers = db.query(SubjectModel.teacher_id).filter(
        SubjectModel.department_id == student.department_id,
        SubjectModel.semester == student.semester,
    ).all()
    tt_teachers = db.query(TimetableModel.teacher_id).filter(
        TimetableModel.department_id == student.department_id,
        TimetableModel.semester == student.semester,
    ).all()
    return {row[0] for row in subj_teachers} | {row[0] for row in tt_teachers}


def verify_teacher_student_access(teacher_id: str, student: StudentModel, db: Session) -> None:
    _, dept_sem_pairs, _ = get_teacher_assignments(teacher_id, db)
    if (student.department_id, student.semester) not in dept_sem_pairs:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied: student is not assigned to you",
        )


def verify_teacher_subject_access(teacher_id: str, subject_id: str, db: Session) -> None:
    subject_ids, _, _ = get_teacher_assignments(teacher_id, db)
    if subject_id not in subject_ids:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied: subject is not assigned to you",
        )


def verify_academic_write_scope(current_user: dict, payload_teacher_id: str, student: StudentModel, subject, db: Session) -> None:
    # Shared validation for marks & attendance creation: teacher identity, subject assignment, enrollment
    if current_user["role"] == "teacher":
        actor_teacher_id = current_user["user"].teacher_id
        if payload_teacher_id != actor_teacher_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied: cannot act on behalf of another teacher",
            )
        verify_teacher_subject_access(actor_teacher_id, subject.subject_id, db)

    if student.department_id != subject.department_id or student.semester != subject.semester:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Student is not enrolled in the specified subject's department/semester",
        )


def scope_academic_query(model, pk_col, query, current_user: dict, db: Session):
    """Scopes marks/attendance queries to admin (all), teacher (assigned subjects), or student (own)."""
    role = current_user["role"]
    user = current_user["user"]
    if role == "admin":
        return query, None
    if role == "student":
        return query.filter(model.student_id == user.student_id), None
    if role == "teacher":
        subject_ids, _, _ = get_teacher_assignments(user.teacher_id, db)
        if not subject_ids:
            return query.filter(pk_col == None), set()  # noqa: E711
        return query.filter(model.subject_id.in_(subject_ids)), subject_ids
    raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions")


def validate_academic_search_filters(filters, current_user: dict, db: Session, subject_ids: set[str] | None) -> None:
    """Prevents student/teacher IDOR via explicit search query parameters on marks/attendance."""
    role = current_user["role"]
    user = current_user["user"]
    if role == "student":
        if filters.student_id and filters.student_id != user.student_id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied: cannot view another student's records")
    elif role == "teacher":
        if filters.subject_id and filters.subject_id not in (subject_ids or set()):
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied: subject is not assigned to you")
        if filters.student_id:
            target = db.query(StudentModel).filter(StudentModel.student_id == filters.student_id).first()
            if target:
                verify_teacher_student_access(user.teacher_id, target, db)
            elif not subject_ids:
                raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied: no assigned students")
