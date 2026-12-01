from fastapi import Depends, HTTPException, status
from dependencies.auth import get_current_user


def student_required(current_user=Depends(get_current_user)):

    if current_user["role"] != "student":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Student access required"
        )

    return current_user


def teacher_required(current_user=Depends(get_current_user)):

    if current_user["role"] != "teacher":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Teacher access required"
        )

    return current_user


def admin_required(current_user=Depends(get_current_user)):

    if current_user["role"] != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required"
        )

    return current_user


def teacher_or_admin_required(current_user=Depends(get_current_user)):

    if current_user["role"] not in ("teacher", "admin"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Teacher or Admin access required"
        )

    return current_user


def student_or_admin_required(current_user=Depends(get_current_user)):

    if current_user["role"] not in ("student", "admin"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Student or Admin access required"
        )

    return current_user


def any_authenticated(current_user=Depends(get_current_user)):

    # Any logged-in user (student, teacher, admin) is allowed
    return current_user