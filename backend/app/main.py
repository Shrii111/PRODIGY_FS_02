from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.database import Base, SessionLocal, engine
from app.models import AdminUser
from app.routers import auth, employees
from app.security import hash_password

settings = get_settings()


def bootstrap_admin() -> None:
    """Create the initial administrator account if no admin exists yet."""
    with SessionLocal() as db:
        if db.query(AdminUser).count() == 0:
            db.add(
                AdminUser(
                    email=settings.bootstrap_admin_email.lower(),
                    full_name="Primary Administrator",
                    hashed_password=hash_password(settings.bootstrap_admin_password),
                )
            )
            db.commit()


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(bind=engine)
    bootstrap_admin()
    yield


app = FastAPI(
    title="Employee Records API",
    description="Authenticated CRUD API for administrator-managed employee records.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(employees.router)


@app.get("/api/health", tags=["health"])
def health() -> dict[str, str]:
    return {"status": "ok"}
