"""Populate the database with demo employees (idempotent by email)."""

from datetime import date

from app.database import Base, SessionLocal, engine
from app.main import bootstrap_admin
from app.models import Employee

DEMO_EMPLOYEES = [
    ("Ava", "Sharma", "ava.sharma@example.com", "+1 415 555 0132", "Engineering", "Staff Engineer", 178000, "active", date(2019, 3, 11)),
    ("Noah", "Iyer", "noah.iyer@example.com", "+1 415 555 0175", "Engineering", "Backend Engineer", 142000, "active", date(2021, 7, 5)),
    ("Mia", "Chen", "mia.chen@example.com", "+1 628 555 0110", "Design", "Product Designer", 128000, "active", date(2022, 1, 17)),
    ("Liam", "Okafor", "liam.okafor@example.com", "+44 20 7946 0321", "Product", "Product Manager", 155000, "on_leave", date(2020, 9, 28)),
    ("Zara", "Haddad", "zara.haddad@example.com", "+1 917 555 0198", "Sales", "Account Executive", 118000, "active", date(2023, 4, 3)),
    ("Ethan", "Novak", "ethan.novak@example.com", "+1 312 555 0144", "Finance", "Financial Analyst", 104000, "active", date(2018, 11, 12)),
    ("Priya", "Nair", "priya.nair@example.com", "+91 80 4567 8901", "People Ops", "HR Business Partner", 96000, "active", date(2022, 6, 20)),
    ("Oscar", "Reyes", "oscar.reyes@example.com", "+1 206 555 0167", "Support", "Support Lead", 89000, "terminated", date(2017, 2, 6)),
    ("Hana", "Kobayashi", "hana.kobayashi@example.com", "+81 3 1234 5678", "Marketing", "Growth Marketer", 112000, "active", date(2021, 10, 1)),
    ("Diego", "Marino", "diego.marino@example.com", "+39 06 5555 0123", "Engineering", "Frontend Engineer", 136000, "active", date(2023, 8, 14)),
]


def main() -> None:
    Base.metadata.create_all(bind=engine)
    bootstrap_admin()
    with SessionLocal() as db:
        existing = {email for (email,) in db.query(Employee.email).all()}
        created = 0
        for row in DEMO_EMPLOYEES:
            first, last, email, phone, dept, title, salary, status, hire_date = row
            if email in existing:
                continue
            db.add(
                Employee(
                    first_name=first,
                    last_name=last,
                    email=email,
                    phone=phone,
                    department=dept,
                    job_title=title,
                    salary=salary,
                    status=status,
                    hire_date=hire_date,
                )
            )
            created += 1
        db.commit()
    print(f"Seeded {created} employees.")


if __name__ == "__main__":
    main()
