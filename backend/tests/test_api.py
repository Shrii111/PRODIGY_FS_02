import os
import tempfile
from collections.abc import Iterator

import pytest

os.environ["DATABASE_URL"] = f"sqlite:///{tempfile.mkdtemp()}/test.db"
os.environ["SECRET_KEY"] = "test-secret"

from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402

VALID = {
    "first_name": "Ada",
    "last_name": "Lovelace",
    "email": "ada@example.com",
    "phone": "+1 415 555 0132",
    "department": "Engineering",
    "job_title": "Principal Engineer",
    "salary": 195000,
    "status": "active",
    "hire_date": "2020-01-15",
}


@pytest.fixture(scope="module")
def client() -> Iterator[TestClient]:
    with TestClient(app) as c:
        yield c


@pytest.fixture(scope="module")
def auth(client: TestClient) -> dict[str, str]:
    res = client.post(
        "/api/auth/login", json={"email": "admin@example.com", "password": "Admin@12345"}
    )
    assert res.status_code == 200
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


def test_login_rejects_bad_password(client: TestClient) -> None:
    res = client.post(
        "/api/auth/login", json={"email": "admin@example.com", "password": "wrong-password"}
    )
    assert res.status_code == 401


def test_employees_require_authentication(client: TestClient) -> None:
    assert client.get("/api/employees").status_code == 401
    assert client.post("/api/employees", json=VALID).status_code == 401


def test_rejects_invalid_token(client: TestClient) -> None:
    res = client.get("/api/employees", headers={"Authorization": "Bearer not-a-token"})
    assert res.status_code == 401


def test_crud_lifecycle(client: TestClient, auth: dict[str, str]) -> None:
    created = client.post("/api/employees", json=VALID, headers=auth)
    assert created.status_code == 201
    employee_id = created.json()["id"]

    listed = client.get("/api/employees?search=ada", headers=auth)
    assert listed.status_code == 200
    assert listed.json()["total"] == 1

    updated = client.patch(
        f"/api/employees/{employee_id}", json={"salary": 205000, "status": "on_leave"}, headers=auth
    )
    assert updated.status_code == 200
    assert updated.json()["salary"] == 205000
    assert updated.json()["status"] == "on_leave"

    stats = client.get("/api/employees/stats", headers=auth).json()
    assert stats["total"] == 1 and stats["on_leave"] == 1

    assert client.delete(f"/api/employees/{employee_id}", headers=auth).status_code == 204
    assert client.get(f"/api/employees/{employee_id}", headers=auth).status_code == 404


@pytest.mark.parametrize(
    "field,value",
    [
        ("email", "not-an-email"),
        ("first_name", "A"),
        ("first_name", "Ada123"),
        ("salary", -10),
        ("department", "Ministry of Magic"),
        ("hire_date", "2999-01-01"),
        ("phone", "abc"),
        ("status", "retired"),
    ],
)
def test_validation_rejects_bad_input(
    client: TestClient, auth: dict[str, str], field: str, value: object
) -> None:
    res = client.post("/api/employees", json={**VALID, field: value}, headers=auth)
    assert res.status_code == 422, res.text


def test_duplicate_email_conflicts(client: TestClient, auth: dict[str, str]) -> None:
    payload = {**VALID, "email": "dup@example.com"}
    assert client.post("/api/employees", json=payload, headers=auth).status_code == 201
    assert client.post("/api/employees", json=payload, headers=auth).status_code == 409
