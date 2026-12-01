"""
seed_data.py — Idempotent database seeder for College ERP API
Populates realistic mock data in FK-dependency order.
All passwords: Aditya@9028
Safe to re-run: skips records that already exist.
"""

import sys
sys.path.insert(0, ".")

from datetime import date, datetime, time
from database.session import SessionLocal
from core.security import hash_password

from models.admin import AdminModel
from models.department import DepartmentModel
from models.teacher import TeacherModel
from models.student import Student as StudentModel
from models.subject import SubjectModel
from models.timetable import TimetableModel
from models.attendance import AttendanceModel
from models.marks import MarksModel
from models.fees import FeesModel


PASSWORD = "Aditya@9028"
NOW = datetime.utcnow()
db = SessionLocal()
summary = {}


def seed(model, pk_field, records, label):
    """Generic idempotent insert: skip if PK already exists."""
    inserted = 0
    skipped = 0
    for rec in records:
        pk_val = rec[pk_field]
        exists = db.query(model).filter(getattr(model, pk_field) == pk_val).first()
        if exists:
            skipped += 1
            continue
        db.add(model(**rec))
        inserted += 1
    db.commit()
    summary[label] = {"inserted": inserted, "skipped": skipped, "total": len(records)}


# ═══════════════════════════════════════════════════════════════════════════════
#  1. ADMINS
# ═══════════════════════════════════════════════════════════════════════════════

admins = [
    {
        "admin_id": "A001", "first_name": "Super", "last_name": "Admin",
        "email": "admin@college.com", "phone_number": "9000000001",
        "password_hash": hash_password(PASSWORD), "role": "Super Admin",
        "date_of_joining": date(2020, 1, 15), "is_active": True,
        "profile_image": "default_admin.png",
        "created_at": NOW, "updated_at": NOW,
    },
    {
        "admin_id": "A002", "first_name": "Rohit", "last_name": "Sharma",
        "email": "rohit.admin@college.com", "phone_number": "9000000002",
        "password_hash": hash_password(PASSWORD), "role": "Academic Admin",
        "date_of_joining": date(2021, 6, 1), "is_active": True,
        "profile_image": "default_admin.png",
        "created_at": NOW, "updated_at": NOW,
    },
]
seed(AdminModel, "admin_id", admins, "Admins")


# ═══════════════════════════════════════════════════════════════════════════════
#  2. DEPARTMENTS
# ═══════════════════════════════════════════════════════════════════════════════

departments = [
    {
        "department_id": "D001", "department_name": "Computer Science & Engineering",
        "department_code": "CSE", "hod_id": "T001", "hod_name": "Dr. Rajesh Deshmukh",
        "building": "Engineering Block A", "floor": 3, "office_room": "301",
        "office_email": "cse@college.com", "office_phone": "9100000001",
        "description": "Department of Computer Science focuses on software engineering, AI, and data science.",
        "established_year": 1998, "is_active": True, "created_at": NOW, "updated_at": NOW,
    },
    {
        "department_id": "D002", "department_name": "Information Technology",
        "department_code": "IT", "hod_id": "T002", "hod_name": "Dr. Sanjay Kulkarni",
        "building": "Engineering Block A", "floor": 2, "office_room": "201",
        "office_email": "it@college.com", "office_phone": "9100000002",
        "description": "Department of IT focuses on networking, cloud computing, and information systems.",
        "established_year": 2002, "is_active": True, "created_at": NOW, "updated_at": NOW,
    },
    {
        "department_id": "D003", "department_name": "Electronics & Telecommunication",
        "department_code": "ENTC", "hod_id": "T003", "hod_name": "Dr. Meena Joshi",
        "building": "Engineering Block B", "floor": 1, "office_room": "105",
        "office_email": "entc@college.com", "office_phone": "9100000003",
        "description": "Department of ENTC focuses on embedded systems, VLSI design, and signal processing.",
        "established_year": 1995, "is_active": True, "created_at": NOW, "updated_at": NOW,
    },
    {
        "department_id": "D004", "department_name": "Mechanical Engineering",
        "department_code": "MECH", "hod_id": "T005", "hod_name": "Dr. Vikas Pawar",
        "building": "Engineering Block C", "floor": 0, "office_room": "G02",
        "office_email": "mech@college.com", "office_phone": "9100000004",
        "description": "Department of Mechanical Engineering covers thermodynamics, robotics, and manufacturing.",
        "established_year": 1990, "is_active": True, "created_at": NOW, "updated_at": NOW,
    },
]
seed(DepartmentModel, "department_id", departments, "Departments")


# ═══════════════════════════════════════════════════════════════════════════════
#  3. TEACHERS
# ═══════════════════════════════════════════════════════════════════════════════

teachers = [
    {
        "teacher_id": "T001", "first_name": "Rajesh", "last_name": "Deshmukh",
        "email": "rajesh.d@college.com", "phone_number": "9200000001",
        "password_hash": hash_password(PASSWORD), "age": 48, "gender": "Male",
        "date_of_birth": date(1978, 3, 12), "city": "Pune", "address": "123 FC Road, Shivajinagar, Pune",
        "department_id": "D001", "designation": "Head of Department",
        "qualification": "PhD", "experience": 22, "salary": 180000.0,
        "date_of_joining": date(2004, 7, 1), "is_verified": True, "is_active": True,
        "profile_image": "default_teacher.png", "created_at": NOW, "updated_at": NOW,
    },
    {
        "teacher_id": "T002", "first_name": "Sanjay", "last_name": "Kulkarni",
        "email": "sanjay.k@college.com", "phone_number": "9200000002",
        "password_hash": hash_password(PASSWORD), "age": 45, "gender": "Male",
        "date_of_birth": date(1981, 7, 22), "city": "Pune", "address": "45 Kothrud Main Road, Pune",
        "department_id": "D002", "designation": "Head of Department",
        "qualification": "PhD", "experience": 18, "salary": 165000.0,
        "date_of_joining": date(2008, 1, 10), "is_verified": True, "is_active": True,
        "profile_image": "default_teacher.png", "created_at": NOW, "updated_at": NOW,
    },
    {
        "teacher_id": "T003", "first_name": "Meena", "last_name": "Joshi",
        "email": "meena.j@college.com", "phone_number": "9200000003",
        "password_hash": hash_password(PASSWORD), "age": 50, "gender": "Female",
        "date_of_birth": date(1976, 11, 5), "city": "Pune", "address": "78 Aundh Road, Pune",
        "department_id": "D003", "designation": "Head of Department",
        "qualification": "PhD", "experience": 25, "salary": 190000.0,
        "date_of_joining": date(2001, 6, 15), "is_verified": True, "is_active": True,
        "profile_image": "default_teacher.png", "created_at": NOW, "updated_at": NOW,
    },
    {
        "teacher_id": "T004", "first_name": "Amit", "last_name": "Patil",
        "email": "amit.p@college.com", "phone_number": "9200000004",
        "password_hash": hash_password(PASSWORD), "age": 35, "gender": "Male",
        "date_of_birth": date(1991, 4, 18), "city": "Nashik", "address": "12 College Road, Nashik",
        "department_id": "D001", "designation": "Assistant Professor",
        "qualification": "M.Tech", "experience": 8, "salary": 75000.0,
        "date_of_joining": date(2018, 8, 1), "is_verified": True, "is_active": True,
        "profile_image": "default_teacher.png", "created_at": NOW, "updated_at": NOW,
    },
    {
        "teacher_id": "T005", "first_name": "Vikas", "last_name": "Pawar",
        "email": "vikas.p@college.com", "phone_number": "9200000005",
        "password_hash": hash_password(PASSWORD), "age": 52, "gender": "Male",
        "date_of_birth": date(1974, 9, 3), "city": "Pune", "address": "90 Hadapsar Road, Pune",
        "department_id": "D004", "designation": "Professor",
        "qualification": "PhD", "experience": 28, "salary": 200000.0,
        "date_of_joining": date(1998, 7, 1), "is_verified": True, "is_active": True,
        "profile_image": "default_teacher.png", "created_at": NOW, "updated_at": NOW,
    },
    {
        "teacher_id": "T006", "first_name": "Priya", "last_name": "Nair",
        "email": "priya.n@college.com", "phone_number": "9200000006",
        "password_hash": hash_password(PASSWORD), "age": 30, "gender": "Female",
        "date_of_birth": date(1996, 1, 25), "city": "Mumbai", "address": "55 Andheri West, Mumbai",
        "department_id": "D002", "designation": "Assistant Professor",
        "qualification": "M.Tech", "experience": 5, "salary": 60000.0,
        "date_of_joining": date(2021, 1, 10), "is_verified": True, "is_active": True,
        "profile_image": "default_teacher.png", "created_at": NOW, "updated_at": NOW,
    },
]
seed(TeacherModel, "teacher_id", teachers, "Teachers")


# ═══════════════════════════════════════════════════════════════════════════════
#  4. STUDENTS
# ═══════════════════════════════════════════════════════════════════════════════

students_data = [
    ("S001", "Aditya",  "Patil",   "aditya.p@college.com",  "8000000001", 20, "Male",   date(2006, 5, 14), "Pune",     "10 MG Road, Pune",          "D001", 2, 3, 2023, 8.5),
    ("S002", "Sneha",   "More",    "sneha.m@college.com",   "8000000002", 19, "Female", date(2007, 2, 20), "Mumbai",   "22 Bandra West, Mumbai",    "D001", 2, 3, 2023, 7.8),
    ("S003", "Rahul",   "Jadhav",  "rahul.j@college.com",   "8000000003", 21, "Male",   date(2005, 8, 10), "Nashik",   "45 College Road, Nashik",   "D001", 3, 5, 2022, 9.1),
    ("S004", "Pooja",   "Sharma",  "pooja.s@college.com",   "8000000004", 20, "Female", date(2006, 11, 2), "Pune",     "67 Kothrud, Pune",          "D002", 2, 3, 2023, 8.0),
    ("S005", "Vikram",  "Singh",   "vikram.s@college.com",  "8000000005", 20, "Male",   date(2006, 7, 30), "Nagpur",   "88 Civil Lines, Nagpur",    "D002", 2, 3, 2023, 7.5),
    ("S006", "Anjali",  "Desai",   "anjali.d@college.com",  "8000000006", 19, "Female", date(2007, 3, 18), "Pune",     "12 SB Road, Pune",          "D002", 1, 2, 2024, 8.2),
    ("S007", "Rohan",   "Ghate",   "rohan.g@college.com",   "8000000007", 21, "Male",   date(2005, 12, 5), "Kolhapur", "34 Rajarampuri, Kolhapur",  "D003", 3, 5, 2022, 7.0),
    ("S008", "Sakshi",  "Mane",    "sakshi.m@college.com",  "8000000008", 20, "Female", date(2006, 6, 22), "Pune",     "56 Hadapsar, Pune",         "D003", 2, 3, 2023, 8.8),
    ("S009", "Kunal",   "Bhosale", "kunal.b@college.com",   "8000000009", 19, "Male",   date(2007, 9, 15), "Solapur",  "78 Station Road, Solapur",  "D003", 1, 2, 2024, 6.5),
    ("S010", "Tanvi",   "Kulkarni","tanvi.k@college.com",   "8000000010", 20, "Female", date(2006, 4, 8),  "Pune",     "23 Baner Road, Pune",       "D004", 2, 3, 2023, 7.9),
    ("S011", "Omkar",   "Deshpande","omkar.d@college.com",  "8000000011", 21, "Male",   date(2005, 1, 29), "Aurangabad","90 CIDCO, Aurangabad",     "D004", 3, 5, 2022, 8.3),
    ("S012", "Riya",    "Wagh",    "riya.w@college.com",    "8000000012", 19, "Female", date(2007, 10, 12),"Mumbai",   "44 Dadar, Mumbai",          "D001", 1, 2, 2024, 9.0),
    ("S013", "Harsh",   "Jain",    "harsh.j@college.com",   "8000000013", 20, "Male",   date(2006, 6, 1),  "Pune",     "11 Viman Nagar, Pune",      "D002", 2, 3, 2023, 6.8),
    ("S014", "Neha",    "Gaikwad", "neha.g@college.com",    "8000000014", 18, "Female", date(2008, 3, 25), "Pune",     "77 Wakad, Pune",            "D003", 1, 1, 2025, 0.0),
    ("S015", "Arjun",   "Thorat",  "arjun.t@college.com",   "8000000015", 20, "Male",   date(2006, 8, 17), "Satara",   "55 Rajwada Road, Satara",   "D004", 2, 3, 2023, 7.2),
]

students = []
for s in students_data:
    students.append({
        "student_id": s[0], "first_name": s[1], "last_name": s[2],
        "email": s[3], "phone_number": s[4],
        "password_hash": hash_password(PASSWORD),
        "age": s[5], "gender": s[6], "date_of_birth": s[7],
        "city": s[8], "address": s[9], "department_id": s[10],
        "year": s[11], "semester": s[12], "admission_year": s[13], "cgpa": s[14],
        "attendance_percentage": 85.0,
        "profile_image": "default.png", "is_verified": True, "is_active": True,
        "created_at": NOW, "updated_at": NOW,
    })
seed(StudentModel, "student_id", students, "Students")


# ═══════════════════════════════════════════════════════════════════════════════
#  5. SUBJECTS
# ═══════════════════════════════════════════════════════════════════════════════

subjects = [
    {
        "subject_id": "SB001", "subject_name": "Data Structures & Algorithms",
        "subject_code": "CSE301", "department_id": "D001", "semester": 3,
        "credits": 4, "subject_type": "Theory", "teacher_id": "T001",
        "description": "Study of arrays, linked lists, trees, graphs, and algorithm design.", "is_active": True,
    },
    {
        "subject_id": "SB002", "subject_name": "Database Management Systems",
        "subject_code": "CSE302", "department_id": "D001", "semester": 3,
        "credits": 4, "subject_type": "Theory + Practical", "teacher_id": "T004",
        "description": "Relational databases, SQL, normalization, and transaction management.", "is_active": True,
    },
    {
        "subject_id": "SB003", "subject_name": "Computer Networks",
        "subject_code": "IT301", "department_id": "D002", "semester": 3,
        "credits": 3, "subject_type": "Theory", "teacher_id": "T002",
        "description": "OSI model, TCP/IP, routing algorithms, and network security.", "is_active": True,
    },
    {
        "subject_id": "SB004", "subject_name": "Web Development",
        "subject_code": "IT302", "department_id": "D002", "semester": 3,
        "credits": 3, "subject_type": "Practical", "teacher_id": "T006",
        "description": "HTML, CSS, JavaScript, React, and RESTful APIs.", "is_active": True,
    },
    {
        "subject_id": "SB005", "subject_name": "Digital Signal Processing",
        "subject_code": "ENTC301", "department_id": "D003", "semester": 5,
        "credits": 4, "subject_type": "Theory + Practical", "teacher_id": "T003",
        "description": "Discrete-time signals, Z-transform, FFT, and filter design.", "is_active": True,
    },
    {
        "subject_id": "SB006", "subject_name": "VLSI Design",
        "subject_code": "ENTC302", "department_id": "D003", "semester": 5,
        "credits": 3, "subject_type": "Theory", "teacher_id": "T003",
        "description": "MOS transistors, CMOS logic, layout design, and verification.", "is_active": True,
    },
    {
        "subject_id": "SB007", "subject_name": "Thermodynamics",
        "subject_code": "MECH301", "department_id": "D004", "semester": 3,
        "credits": 4, "subject_type": "Theory", "teacher_id": "T005",
        "description": "Laws of thermodynamics, heat engines, entropy, and energy systems.", "is_active": True,
    },
    {
        "subject_id": "SB008", "subject_name": "Machine Learning",
        "subject_code": "CSE501", "department_id": "D001", "semester": 5,
        "credits": 4, "subject_type": "Theory + Practical", "teacher_id": "T001",
        "description": "Supervised and unsupervised learning, neural networks, and deep learning.", "is_active": True,
    },
]
seed(SubjectModel, "subject_id", subjects, "Subjects")


# ═══════════════════════════════════════════════════════════════════════════════
#  6. TIMETABLE
# ═══════════════════════════════════════════════════════════════════════════════

timetable = [
    # CSE Sem 3 - Monday
    {"timetable_id": "TT001", "department_id": "D001", "semester": 3, "section": "A",
     "subject_id": "SB001", "teacher_id": "T001", "day": "Monday", "lecture_number": 1,
     "start_time": time(9, 0), "end_time": time(10, 0), "classroom": "CSE-301",
     "academic_year": "2025-2026", "is_active": True, "created_at": NOW, "updated_at": NOW},
    {"timetable_id": "TT002", "department_id": "D001", "semester": 3, "section": "A",
     "subject_id": "SB002", "teacher_id": "T004", "day": "Monday", "lecture_number": 2,
     "start_time": time(10, 0), "end_time": time(11, 0), "classroom": "CSE-302",
     "academic_year": "2025-2026", "is_active": True, "created_at": NOW, "updated_at": NOW},
    # CSE Sem 3 - Tuesday
    {"timetable_id": "TT003", "department_id": "D001", "semester": 3, "section": "A",
     "subject_id": "SB002", "teacher_id": "T004", "day": "Tuesday", "lecture_number": 1,
     "start_time": time(9, 0), "end_time": time(10, 0), "classroom": "Lab-1",
     "academic_year": "2025-2026", "is_active": True, "created_at": NOW, "updated_at": NOW},
    {"timetable_id": "TT004", "department_id": "D001", "semester": 3, "section": "A",
     "subject_id": "SB001", "teacher_id": "T001", "day": "Tuesday", "lecture_number": 3,
     "start_time": time(11, 0), "end_time": time(12, 0), "classroom": "CSE-301",
     "academic_year": "2025-2026", "is_active": True, "created_at": NOW, "updated_at": NOW},
    # IT Sem 3 - Monday
    {"timetable_id": "TT005", "department_id": "D002", "semester": 3, "section": "A",
     "subject_id": "SB003", "teacher_id": "T002", "day": "Monday", "lecture_number": 1,
     "start_time": time(9, 0), "end_time": time(10, 0), "classroom": "IT-201",
     "academic_year": "2025-2026", "is_active": True, "created_at": NOW, "updated_at": NOW},
    {"timetable_id": "TT006", "department_id": "D002", "semester": 3, "section": "A",
     "subject_id": "SB004", "teacher_id": "T006", "day": "Monday", "lecture_number": 2,
     "start_time": time(10, 0), "end_time": time(11, 0), "classroom": "Lab-3",
     "academic_year": "2025-2026", "is_active": True, "created_at": NOW, "updated_at": NOW},
    # IT Sem 3 - Wednesday
    {"timetable_id": "TT007", "department_id": "D002", "semester": 3, "section": "A",
     "subject_id": "SB004", "teacher_id": "T006", "day": "Wednesday", "lecture_number": 1,
     "start_time": time(9, 0), "end_time": time(10, 0), "classroom": "Lab-3",
     "academic_year": "2025-2026", "is_active": True, "created_at": NOW, "updated_at": NOW},
    # ENTC Sem 5 - Thursday
    {"timetable_id": "TT008", "department_id": "D003", "semester": 5, "section": "A",
     "subject_id": "SB005", "teacher_id": "T003", "day": "Thursday", "lecture_number": 1,
     "start_time": time(9, 0), "end_time": time(10, 0), "classroom": "ENTC-105",
     "academic_year": "2025-2026", "is_active": True, "created_at": NOW, "updated_at": NOW},
    {"timetable_id": "TT009", "department_id": "D003", "semester": 5, "section": "A",
     "subject_id": "SB006", "teacher_id": "T003", "day": "Thursday", "lecture_number": 2,
     "start_time": time(10, 0), "end_time": time(11, 0), "classroom": "ENTC-106",
     "academic_year": "2025-2026", "is_active": True, "created_at": NOW, "updated_at": NOW},
    # MECH Sem 3 - Friday
    {"timetable_id": "TT010", "department_id": "D004", "semester": 3, "section": "A",
     "subject_id": "SB007", "teacher_id": "T005", "day": "Friday", "lecture_number": 1,
     "start_time": time(9, 0), "end_time": time(10, 0), "classroom": "MECH-G02",
     "academic_year": "2025-2026", "is_active": True, "created_at": NOW, "updated_at": NOW},
]
seed(TimetableModel, "timetable_id", timetable, "Timetable")


# ═══════════════════════════════════════════════════════════════════════════════
#  7. ATTENDANCE  (Nov 2025 — a week of lectures)
# ═══════════════════════════════════════════════════════════════════════════════

att_records = []
att_id = 1
# Students in CSE sem 3: S001, S002
cse3_students = ["S001", "S002"]
statuses_pool = ["Present", "Present", "Present", "Present", "Absent", "Late", "Present", "Present"]

for day_offset, day_date in enumerate([date(2025, 11, 17), date(2025, 11, 18), date(2025, 11, 19)]):
    for sid in cse3_students:
        # DSA lecture
        att_records.append({
            "attendance_id": f"AT{att_id:03d}", "student_id": sid, "subject_id": "SB001",
            "teacher_id": "T001", "attendance_date": day_date, "lecture_number": 1,
            "status": statuses_pool[att_id % len(statuses_pool)], "remarks": None,
            "marked_at": NOW, "created_at": NOW, "updated_at": NOW,
        })
        att_id += 1
        # DBMS lecture
        att_records.append({
            "attendance_id": f"AT{att_id:03d}", "student_id": sid, "subject_id": "SB002",
            "teacher_id": "T004", "attendance_date": day_date, "lecture_number": 2,
            "status": statuses_pool[att_id % len(statuses_pool)], "remarks": None,
            "marked_at": NOW, "created_at": NOW, "updated_at": NOW,
        })
        att_id += 1

# IT students sem 3: S004, S005, S013
it3_students = ["S004", "S005", "S013"]
for sid in it3_students:
    att_records.append({
        "attendance_id": f"AT{att_id:03d}", "student_id": sid, "subject_id": "SB003",
        "teacher_id": "T002", "attendance_date": date(2025, 11, 17), "lecture_number": 1,
        "status": statuses_pool[att_id % len(statuses_pool)], "remarks": None,
        "marked_at": NOW, "created_at": NOW, "updated_at": NOW,
    })
    att_id += 1
    att_records.append({
        "attendance_id": f"AT{att_id:03d}", "student_id": sid, "subject_id": "SB004",
        "teacher_id": "T006", "attendance_date": date(2025, 11, 17), "lecture_number": 2,
        "status": statuses_pool[att_id % len(statuses_pool)], "remarks": None,
        "marked_at": NOW, "created_at": NOW, "updated_at": NOW,
    })
    att_id += 1

# ENTC sem 5: S007
att_records.append({
    "attendance_id": f"AT{att_id:03d}", "student_id": "S007", "subject_id": "SB005",
    "teacher_id": "T003", "attendance_date": date(2025, 11, 20), "lecture_number": 1,
    "status": "Present", "remarks": None, "marked_at": NOW, "created_at": NOW, "updated_at": NOW,
})
att_id += 1

# MECH sem 3: S010, S015
for sid in ["S010", "S015"]:
    att_records.append({
        "attendance_id": f"AT{att_id:03d}", "student_id": sid, "subject_id": "SB007",
        "teacher_id": "T005", "attendance_date": date(2025, 11, 21), "lecture_number": 1,
        "status": "Present", "remarks": None, "marked_at": NOW, "created_at": NOW, "updated_at": NOW,
    })
    att_id += 1

seed(AttendanceModel, "attendance_id", att_records, "Attendance")


# ═══════════════════════════════════════════════════════════════════════════════
#  8. MARKS  (Mid-sem exam results)
# ═══════════════════════════════════════════════════════════════════════════════

def calc_grade(total):
    if total >= 90: return "O"
    if total >= 80: return "A+"
    if total >= 70: return "A"
    if total >= 60: return "B+"
    if total >= 50: return "B"
    if total >= 40: return "C"
    return "F"

marks_data = [
    # CSE students — DSA
    ("M001", "S001", "SB001", "T001", 25, 55, 0, 80, "Pass"),
    ("M002", "S002", "SB001", "T001", 22, 48, 0, 70, "Pass"),
    ("M003", "S003", "SB008", "T001", 28, 60, 0, 88, "Pass"),   # S003 is sem 5 → ML
    # CSE students — DBMS
    ("M004", "S001", "SB002", "T004", 27, 58, 10, 95, "Pass"),
    ("M005", "S002", "SB002", "T004", 20, 42, 8,  70, "Pass"),
    # IT students — CN
    ("M006", "S004", "SB003", "T002", 24, 50, 0, 74, "Pass"),
    ("M007", "S005", "SB003", "T002", 18, 35, 0, 53, "Pass"),
    ("M008", "S013", "SB003", "T002", 12, 25, 0, 37, "Fail"),
    # IT students — Web Dev
    ("M009", "S004", "SB004", "T006", 26, 52, 15, 93, "Pass"),
    ("M010", "S006", "SB004", "T006", 23, 45, 12, 80, "Pass"),
    # ENTC — DSP
    ("M011", "S007", "SB005", "T003", 20, 40, 10, 70, "Pass"),
    ("M012", "S008", "SB005", "T003", 28, 55, 12, 95, "Pass"),
    # MECH — Thermo
    ("M013", "S010", "SB007", "T005", 22, 46, 0, 68, "Pass"),
    ("M014", "S011", "SB007", "T005", 25, 52, 0, 77, "Pass"),
    ("M015", "S015", "SB007", "T005", 19, 38, 0, 57, "Pass"),
]

marks = []
for m in marks_data:
    marks.append({
        "mark_id": m[0], "student_id": m[1], "subject_id": m[2], "teacher_id": m[3],
        "internal_marks": m[4], "external_marks": m[5], "practical_marks": m[6],
        "total_marks": m[7], "grade": calc_grade(m[7]), "result": m[8],
        "remarks": None, "created_at": NOW, "updated_at": NOW,
    })
seed(MarksModel, "mark_id", marks, "Marks")


# ═══════════════════════════════════════════════════════════════════════════════
#  9. FEES  (2025-2026 academic year)
#  payment_method must be one of: "Cash", "UPI", "Card", "Net Banking"
# ═══════════════════════════════════════════════════════════════════════════════

fees_data = [
    # (fee_id, student_id, semester, tuition, library, exam, hostel, transport, other, paid, status, method, pay_date, txn_id)
    ("F001", "S001", 3, 60000, 2000, 3000, 0,     5000,  1000, 71000, "Paid",    "Net Banking", date(2025, 7, 10), "TXN20250001"),
    ("F002", "S002", 3, 60000, 2000, 3000, 25000, 5000,  1000, 96000, "Paid",    "UPI",         date(2025, 7, 12), "TXN20250002"),
    ("F003", "S003", 5, 60000, 2000, 3000, 25000, 0,     1000, 91000, "Paid",    "Net Banking", date(2025, 7, 5),  "CHQ900123"),
    ("F004", "S004", 3, 55000, 2000, 3000, 0,     5000,  1000, 66000, "Paid",    "UPI",         date(2025, 7, 15), "TXN20250004"),
    ("F005", "S005", 3, 55000, 2000, 3000, 25000, 5000,  1000, 50000, "Partial", "UPI",         None,              None),
    ("F006", "S006", 2, 55000, 2000, 3000, 0,     0,     1000, 61000, "Paid",    "Cash",        date(2025, 7, 20), "CASH0006"),
    ("F007", "S007", 5, 50000, 2000, 3000, 0,     5000,  1000, 61000, "Paid",    "Net Banking", date(2025, 7, 8),  "TXN20250007"),
    ("F008", "S008", 3, 50000, 2000, 3000, 25000, 5000,  1000, 60000, "Partial", "UPI",         None,              None),
    ("F009", "S009", 2, 50000, 2000, 3000, 0,     0,     500,  55500, "Paid",    "Card",        date(2025, 7, 18), "TXN20250009"),
    ("F010", "S010", 3, 58000, 2000, 3000, 25000, 5000,  1000, 94000, "Paid",    "Net Banking", date(2025, 7, 11), "TXN20250010"),
    ("F011", "S011", 5, 58000, 2000, 3000, 0,     5000,  1000, 69000, "Paid",    "Card",        date(2025, 7, 6),  "CHQ900124"),
    ("F012", "S012", 2, 60000, 2000, 3000, 25000, 5000,  1000, 96000, "Paid",    "UPI",         date(2025, 7, 22), "TXN20250012"),
    ("F013", "S013", 3, 55000, 2000, 3000, 0,     5000,  1000, 40000, "Partial", "UPI",         None,              None),
    ("F014", "S014", 1, 50000, 2000, 3000, 0,     0,     500,  55500, "Paid",    "Cash",        date(2025, 8, 1),  "CASH0014"),
    ("F015", "S015", 3, 58000, 2000, 3000, 25000, 5000,  1000, 94000, "Paid",    "Net Banking", date(2025, 7, 14), "TXN20250015"),
]

fees = []
for f in fees_data:
    total = f[3] + f[4] + f[5] + f[6] + f[7] + f[8]  # sum all fee components
    paid = f[9]
    pending = total - paid
    fees.append({
        "fee_id": f[0], "student_id": f[1], "academic_year": "2025-2026",
        "semester": f[2], "tuition_fee": f[3], "library_fee": f[4],
        "exam_fee": f[5], "hostel_fee": f[6], "transport_fee": f[7],
        "other_fee": f[8], "total_fee": total, "paid_amount": paid,
        "pending_amount": pending, "payment_status": f[10],
        "payment_method": f[11], "payment_date": f[12],
        "transaction_id": f[13], "remarks": None,
        "created_at": NOW, "updated_at": NOW,
    })
seed(FeesModel, "fee_id", fees, "Fees")


# ═══════════════════════════════════════════════════════════════════════════════
#  DONE — Print Summary
# ═══════════════════════════════════════════════════════════════════════════════

db.close()

print("\n" + "=" * 65)
print("   SEED DATA — SUMMARY")
print("=" * 65)
print(f"{'Entity':<18} {'Inserted':>10} {'Skipped':>10} {'Total':>10}")
print("-" * 65)
for label, counts in summary.items():
    print(f"{label:<18} {counts['inserted']:>10} {counts['skipped']:>10} {counts['total']:>10}")
print("-" * 65)

print("\n" + "=" * 65)
print("   LOGIN CREDENTIALS  (Password for ALL: Aditya@9028)")
print("=" * 65)
print(f"{'Role':<10} {'Email':<30} {'ID':<8}")
print("-" * 65)
print(f"{'Admin':<10} {'admin@college.com':<30} {'A001':<8}")
print(f"{'Admin':<10} {'rohit.admin@college.com':<30} {'A002':<8}")
print(f"{'Teacher':<10} {'rajesh.d@college.com':<30} {'T001':<8}")
print(f"{'Teacher':<10} {'sanjay.k@college.com':<30} {'T002':<8}")
print(f"{'Teacher':<10} {'meena.j@college.com':<30} {'T003':<8}")
print(f"{'Teacher':<10} {'amit.p@college.com':<30} {'T004':<8}")
print(f"{'Teacher':<10} {'vikas.p@college.com':<30} {'T005':<8}")
print(f"{'Teacher':<10} {'priya.n@college.com':<30} {'T006':<8}")
print(f"{'Student':<10} {'aditya.p@college.com':<30} {'S001':<8}")
print(f"{'Student':<10} {'sneha.m@college.com':<30} {'S002':<8}")
print(f"{'Student':<10} {'rahul.j@college.com':<30} {'S003':<8}")
print(f"{'Student':<10} {'pooja.s@college.com':<30} {'S004':<8}")
print(f"{'Student':<10} {'vikram.s@college.com':<30} {'S005':<8}")
print(f"{'Student':<10} {'anjali.d@college.com':<30} {'S006':<8}")
print(f"{'Student':<10} {'rohan.g@college.com':<30} {'S007':<8}")
print(f"{'Student':<10} {'sakshi.m@college.com':<30} {'S008':<8}")
print(f"{'Student':<10} {'kunal.b@college.com':<30} {'S009':<8}")
print(f"{'Student':<10} {'tanvi.k@college.com':<30} {'S010':<8}")
print(f"{'Student':<10} {'omkar.d@college.com':<30} {'S011':<8}")
print(f"{'Student':<10} {'riya.w@college.com':<30} {'S012':<8}")
print(f"{'Student':<10} {'harsh.j@college.com':<30} {'S013':<8}")
print(f"{'Student':<10} {'neha.g@college.com':<30} {'S014':<8}")
print(f"{'Student':<10} {'arjun.t@college.com':<30} {'S015':<8}")
print("=" * 65)
print("\nDone! Open http://127.0.0.1:8000/docs and test.")
