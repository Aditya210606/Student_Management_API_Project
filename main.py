from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware

from routers.student import router as studentrouter
from routers.teacher import router as teacherrouter
from routers.department import router as departmentrouter
from routers.subject import router as subjectrouter
from routers.attendance import router as attendancerouter
from routers.marks import router as marksrouter
from routers.fees import router as feesrouter
from routers.timetable import router as timetablerouter
from routers.admin import router as adminrouter
from routers.auth import router as authrouter

from exceptions.handlers import http_exception_handler, request_validatorError_handler, generic_exception_handler
from middleware.logging import log_request
from core.config import settings
from database.connection import engine
from database.base import Base
from database.database import ensure_security_columns


# App
app = FastAPI(title=settings.APP_NAME, version=settings.APP_VERSION)

# Exception handlers
app.add_exception_handler(HTTPException, http_exception_handler)
app.add_exception_handler(RequestValidationError, request_validatorError_handler)
app.add_exception_handler(Exception, generic_exception_handler)

# Middleware (registered inner -> outer; CORS must be last so it wraps all responses)
app.middleware("http")(log_request)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(authrouter)
app.include_router(studentrouter)
app.include_router(teacherrouter)
app.include_router(departmentrouter)
app.include_router(subjectrouter)
app.include_router(attendancerouter)
app.include_router(marksrouter)
app.include_router(feesrouter)
app.include_router(timetablerouter)
app.include_router(adminrouter)

# Create tables and ensure additive security columns exist
Base.metadata.create_all(bind=engine)
ensure_security_columns(bind_engine=engine)
