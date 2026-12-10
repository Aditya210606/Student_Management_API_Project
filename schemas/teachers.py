from datetime import date
from typing import Annotated, Literal, Optional
from pydantic import BaseModel, ConfigDict, EmailStr, Field, computed_field


class Teacher(BaseModel):
    model_config = ConfigDict(extra="forbid")

    teacher_id: Annotated[str, Field(..., description="Unique Teacher ID", examples=["T001"])]
    first_name: Annotated[str, Field(..., min_length=2, max_length=30, description="Teacher's first name")]
    last_name: Annotated[str, Field(..., min_length=2, max_length=30, description="Teacher's last name")]
    email: Annotated[EmailStr, Field(..., description="Teacher email address")]
    phone_number: Annotated[str, Field(..., min_length=10, max_length=10, description="10 digit mobile number", examples=["9876543210"])]
    password_hash: Annotated[str, Field(..., min_length=6, max_length=100, description="Teacher password")]
    age: Annotated[int, Field(..., ge=22, le=70, description="Teacher age")]
    gender: Annotated[Literal["Male", "Female", "Other"], Field(..., description="Teacher gender")]
    date_of_birth: Annotated[date, Field(..., description="Teacher Date of Birth")]
    city: Annotated[str, Field(..., min_length=2, max_length=30, description="City")]
    address: Annotated[str, Field(..., min_length=10, max_length=255, description="Residential Address")]
    department_id: Annotated[str, Field(..., examples=["D001"])]
    designation: Annotated[
        Literal["Assistant Professor", "Associate Professor", "Professor", "Head of Department", "Dean", "Principal"],
        Field(..., description="Teacher designation"),
    ]
    qualification: Annotated[Literal["B.E", "B.Tech", "M.E", "M.Tech", "M.Sc", "PhD"], Field(..., description="Highest Qualification")]
    experience: Annotated[int, Field(..., ge=0, le=50, description="Teaching experience in years")]
    salary: Annotated[float, Field(..., ge=10000, le=1000000, description="Monthly salary")]
    date_of_joining: Annotated[date, Field(..., description="Joining Date")]
    is_verified: Annotated[bool, Field(default=False, description="Verification Status")]
    is_active: Annotated[bool, Field(default=True, description="Account Status")]
    profile_image: Annotated[str, Field(default="default_teacher.png", description="Profile image filename")]


class UpdateTeacher(BaseModel):
    model_config = ConfigDict(extra="forbid")

    first_name: Annotated[Optional[str], Field(description="Teacher's first name", min_length=2, max_length=30)] = None
    last_name: Annotated[Optional[str], Field(description="Teacher's last name", min_length=2, max_length=30)] = None
    email: Annotated[Optional[EmailStr], Field(description="Teacher email address")] = None
    phone_number: Annotated[Optional[str], Field(min_length=10, max_length=10, description="10 digit mobile number", examples=["9876543210"])] = None
    password_hash: Annotated[Optional[str], Field(min_length=6, description="Plain password to hash")] = None
    age: Annotated[Optional[int], Field(ge=22, le=70, description="Teacher age")] = None
    gender: Annotated[Optional[Literal["Male", "Female", "Other"]], Field(description="Teacher gender")] = None
    date_of_birth: Optional[date] = None
    city: Annotated[Optional[str], Field(min_length=2, max_length=30, description="City")] = None
    address: Annotated[Optional[str], Field(min_length=10, max_length=255, description="Residential Address")] = None
    department_id: Annotated[Optional[str], Field(examples=["D001"])] = None
    designation: Annotated[
        Optional[Literal["Assistant Professor", "Associate Professor", "Professor", "Head of Department", "Dean", "Principal"]],
        Field(description="Teacher designation"),
    ] = None
    qualification: Annotated[Optional[Literal["B.E", "B.Tech", "M.E", "M.Tech", "M.Sc", "PhD"]], Field(description="Highest Qualification")] = None
    experience: Annotated[Optional[int], Field(ge=0, le=50, description="Teaching experience in years")] = None
    salary: Annotated[Optional[float], Field(ge=10000, le=1000000, description="Monthly salary")] = None
    date_of_joining: Optional[date] = None
    is_active: Optional[bool] = None
    profile_image: Annotated[Optional[str], Field(description="Profile image filename")] = None


class TeacherSearch(BaseModel):
    teacher_id: Annotated[Optional[str], Field(description="Teacher ID", examples=["T001"])] = None
    first_name: Annotated[Optional[str], Field(description="Teacher's first name", min_length=2, max_length=30)] = None
    last_name: Annotated[Optional[str], Field(description="Teacher's last name", min_length=2, max_length=30)] = None
    email: Annotated[Optional[EmailStr], Field(description="Teacher email address")] = None
    phone_number: Annotated[Optional[str], Field(min_length=10, max_length=10, description="Teacher phone number", examples=["9876543210"])] = None
    age: Annotated[Optional[int], Field(ge=22, le=70, description="Teacher age")] = None
    gender: Annotated[Optional[Literal["Male", "Female", "Other"]], Field(description="Teacher gender")] = None
    city: Annotated[Optional[str], Field(min_length=2, max_length=30, description="City")] = None
    department_id: Annotated[Optional[str], Field(examples=["D001"])] = None
    designation: Annotated[
        Optional[Literal["Assistant Professor", "Associate Professor", "Professor", "Head of Department", "Dean", "Principal"]],
        Field(description="Teacher designation"),
    ] = None
    qualification: Annotated[Optional[Literal["B.E", "B.Tech", "M.E", "M.Tech", "M.Sc", "PhD"]], Field(description="Highest qualification")] = None
    salary: Annotated[Optional[float], Field(ge=10000, le=1000000, description="Salary of the teacher")] = None
    min_salary: Annotated[Optional[float], Field(ge=10000, description="Minimum salary")] = None
    max_salary: Annotated[Optional[float], Field(ge=10000, description="Maximum salary")] = None
    experience: Annotated[Optional[int], Field(ge=0, le=50, description="Exact teaching experience in years")] = None
    min_experience: Annotated[Optional[int], Field(ge=0, le=50, description="Minimum experience")] = None
    max_experience: Annotated[Optional[int], Field(ge=0, le=50, description="Maximum experience")] = None
    date_of_joining: Optional[date] = None
    joined_after: Optional[date] = None
    joined_before: Optional[date] = None
    is_verified: Optional[bool] = None
    is_active: Optional[bool] = None
    sort_by: Annotated[
        Optional[Literal["first_name", "last_name", "age", "experience", "salary", "department_id", "designation", "city", "date_of_joining"]],
        Field(description="Sort field"),
    ] = None
    sort_order: Annotated[Optional[Literal["asc", "desc"]], Field(description="Sorting order")] = "asc"
    page: Annotated[int, Field(ge=1, description="Page number")] = 1
    limit: Annotated[int, Field(ge=1, le=100, description="Records per page")] = 10


class TeacherResponse(BaseModel):
    """Full teacher profile without password_hash or token_version (for Admin / self)."""
    model_config = ConfigDict(from_attributes=True)

    teacher_id: str
    first_name: str
    last_name: str
    email: EmailStr
    phone_number: str
    age: int
    gender: str
    date_of_birth: date
    city: str
    address: str
    department_id: str
    designation: str
    qualification: str
    experience: int
    salary: float
    date_of_joining: date
    is_verified: bool
    is_active: bool
    profile_image: str

    @computed_field
    @property
    def full_name(self) -> str:
        if self.qualification == "PhD":
            return f"Dr. {self.first_name} {self.last_name}"
        return f"Prof. {self.first_name} {self.last_name}"


class TeacherBasicResponse(BaseModel):
    """Minimal teacher details exposed to enrolled students (excludes salary, DOB, address, phone)."""
    model_config = ConfigDict(from_attributes=True)

    teacher_id: str
    first_name: str
    last_name: str
    email: EmailStr
    department_id: str
    designation: str
    qualification: str
    profile_image: str
    is_active: bool

    @computed_field
    @property
    def full_name(self) -> str:
        if self.qualification == "PhD":
            return f"Dr. {self.first_name} {self.last_name}"
        return f"Prof. {self.first_name} {self.last_name}"
