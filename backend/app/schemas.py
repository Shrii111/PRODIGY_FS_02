import re
from datetime import date, datetime
from enum import Enum
from typing import Annotated

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

NAME_PATTERN = re.compile(r"^[A-Za-z][A-Za-z '\-.]*$")
PHONE_PATTERN = re.compile(r"^\+?[0-9][0-9\s\-()]{6,19}$")

DEPARTMENTS = (
    "Engineering",
    "Product",
    "Design",
    "Sales",
    "Marketing",
    "Finance",
    "People Ops",
    "Support",
)


class EmployeeStatus(str, Enum):
    active = "active"
    on_leave = "on_leave"
    terminated = "terminated"


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class AdminOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: EmailStr
    full_name: str


class EmployeeBase(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    first_name: Annotated[str, Field(min_length=2, max_length=60)]
    last_name: Annotated[str, Field(min_length=2, max_length=60)]
    email: EmailStr
    phone: Annotated[str | None, Field(default=None, max_length=32)] = None
    department: Annotated[str, Field(min_length=2, max_length=60)]
    job_title: Annotated[str, Field(min_length=2, max_length=80)]
    salary: Annotated[float, Field(gt=0, le=10_000_000)]
    status: EmployeeStatus = EmployeeStatus.active
    hire_date: date

    @field_validator("first_name", "last_name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        if not NAME_PATTERN.match(value):
            raise ValueError("must contain letters only (apostrophes, hyphens and periods allowed)")
        return value

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, value: str | None) -> str | None:
        if value in (None, ""):
            return None
        if not PHONE_PATTERN.match(value):
            raise ValueError("must be a valid phone number, e.g. +1 415 555 0132")
        return value

    @field_validator("department")
    @classmethod
    def validate_department(cls, value: str) -> str:
        if value not in DEPARTMENTS:
            raise ValueError(f"must be one of: {', '.join(DEPARTMENTS)}")
        return value

    @field_validator("hire_date")
    @classmethod
    def validate_hire_date(cls, value: date) -> date:
        if value > date.today():
            raise ValueError("cannot be in the future")
        if value < date(1970, 1, 1):
            raise ValueError("must be after 1970-01-01")
        return value


class EmployeeCreate(EmployeeBase):
    pass


class EmployeeUpdate(BaseModel):
    """Partial update: every field optional, validated with the same rules."""

    model_config = ConfigDict(str_strip_whitespace=True)

    first_name: Annotated[str | None, Field(default=None, min_length=2, max_length=60)] = None
    last_name: Annotated[str | None, Field(default=None, min_length=2, max_length=60)] = None
    email: EmailStr | None = None
    phone: Annotated[str | None, Field(default=None, max_length=32)] = None
    department: Annotated[str | None, Field(default=None, min_length=2, max_length=60)] = None
    job_title: Annotated[str | None, Field(default=None, min_length=2, max_length=80)] = None
    salary: Annotated[float | None, Field(default=None, gt=0, le=10_000_000)] = None
    status: EmployeeStatus | None = None
    hire_date: date | None = None

    @field_validator("first_name", "last_name")
    @classmethod
    def validate_name(cls, value: str | None) -> str | None:
        return None if value is None else EmployeeBase.validate_name(value)

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, value: str | None) -> str | None:
        return EmployeeBase.validate_phone(value)

    @field_validator("department")
    @classmethod
    def validate_department(cls, value: str | None) -> str | None:
        return None if value is None else EmployeeBase.validate_department(value)

    @field_validator("hire_date")
    @classmethod
    def validate_hire_date(cls, value: date | None) -> date | None:
        return None if value is None else EmployeeBase.validate_hire_date(value)


class EmployeeOut(EmployeeBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime
    updated_at: datetime


class EmployeePage(BaseModel):
    items: list[EmployeeOut]
    total: int
    page: int
    page_size: int


class EmployeeStats(BaseModel):
    total: int
    active: int
    on_leave: int
    terminated: int
    average_salary: float
    departments: dict[str, int]
