from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import AdminUser, Employee
from app.schemas import (
    EmployeeCreate,
    EmployeeOut,
    EmployeePage,
    EmployeeStats,
    EmployeeUpdate,
)
from app.security import get_current_admin

router = APIRouter(
    prefix="/api/employees",
    tags=["employees"],
    dependencies=[Depends(get_current_admin)],
)

SORTABLE = {
    "first_name": Employee.first_name,
    "last_name": Employee.last_name,
    "email": Employee.email,
    "department": Employee.department,
    "salary": Employee.salary,
    "hire_date": Employee.hire_date,
    "created_at": Employee.created_at,
}


def _get_or_404(db: Session, employee_id: int) -> Employee:
    employee = db.get(Employee, employee_id)
    if employee is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, detail="Employee not found")
    return employee


def _ensure_email_available(db: Session, email: str, exclude_id: int | None = None) -> None:
    query = db.query(Employee).filter(func.lower(Employee.email) == email.lower())
    if exclude_id is not None:
        query = query.filter(Employee.id != exclude_id)
    if query.first() is not None:
        raise HTTPException(
            status.HTTP_409_CONFLICT, detail="An employee with this email already exists"
        )


@router.get("", response_model=EmployeePage)
def list_employees(
    db: Session = Depends(get_db),
    search: str | None = Query(default=None, max_length=100),
    department: str | None = Query(default=None, max_length=60),
    status_filter: str | None = Query(default=None, alias="status", max_length=20),
    sort_by: str = Query(default="created_at"),
    sort_dir: Literal["asc", "desc"] = Query(default="desc"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
) -> EmployeePage:
    query = db.query(Employee)
    if search:
        pattern = f"%{search.strip().lower()}%"
        query = query.filter(
            or_(
                func.lower(Employee.first_name).like(pattern),
                func.lower(Employee.last_name).like(pattern),
                func.lower(Employee.email).like(pattern),
                func.lower(Employee.job_title).like(pattern),
            )
        )
    if department:
        query = query.filter(Employee.department == department)
    if status_filter:
        query = query.filter(Employee.status == status_filter)

    total = query.count()
    column = SORTABLE.get(sort_by, Employee.created_at)
    query = query.order_by(column.desc() if sort_dir == "desc" else column.asc())
    items = query.offset((page - 1) * page_size).limit(page_size).all()
    return EmployeePage(items=items, total=total, page=page, page_size=page_size)


@router.get("/stats", response_model=EmployeeStats)
def employee_stats(db: Session = Depends(get_db)) -> EmployeeStats:
    counts = dict(db.query(Employee.status, func.count()).group_by(Employee.status).all())
    departments = dict(
        db.query(Employee.department, func.count()).group_by(Employee.department).all()
    )
    return EmployeeStats(
        total=sum(counts.values()),
        active=counts.get("active", 0),
        on_leave=counts.get("on_leave", 0),
        terminated=counts.get("terminated", 0),
        average_salary=round(db.query(func.coalesce(func.avg(Employee.salary), 0.0)).scalar(), 2),
        departments=departments,
    )


@router.get("/{employee_id}", response_model=EmployeeOut)
def get_employee(employee_id: int, db: Session = Depends(get_db)) -> Employee:
    return _get_or_404(db, employee_id)


@router.post("", response_model=EmployeeOut, status_code=status.HTTP_201_CREATED)
def create_employee(payload: EmployeeCreate, db: Session = Depends(get_db)) -> Employee:
    _ensure_email_available(db, payload.email)
    employee = Employee(**payload.model_dump())
    employee.email = employee.email.lower()
    db.add(employee)
    db.commit()
    db.refresh(employee)
    return employee


@router.patch("/{employee_id}", response_model=EmployeeOut)
def update_employee(
    employee_id: int, payload: EmployeeUpdate, db: Session = Depends(get_db)
) -> Employee:
    employee = _get_or_404(db, employee_id)
    changes = payload.model_dump(exclude_unset=True)
    if "email" in changes and changes["email"]:
        changes["email"] = changes["email"].lower()
        _ensure_email_available(db, changes["email"], exclude_id=employee_id)
    for field, value in changes.items():
        setattr(employee, field, value)
    db.commit()
    db.refresh(employee)
    return employee


@router.delete("/{employee_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_employee(
    employee_id: int, db: Session = Depends(get_db), _: AdminUser = Depends(get_current_admin)
) -> Response:
    employee = _get_or_404(db, employee_id)
    db.delete(employee)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
