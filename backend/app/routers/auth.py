from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import AdminUser
from app.schemas import AdminOut, LoginRequest, Token
from app.security import create_access_token, get_current_admin, verify_password

router = APIRouter(prefix="/api/auth", tags=["auth"])

invalid_login = HTTPException(
    status_code=status.HTTP_401_UNAUTHORIZED,
    detail="Incorrect email or password",
    headers={"WWW-Authenticate": "Bearer"},
)


def _authenticate(db: Session, email: str, password: str) -> AdminUser:
    admin = db.query(AdminUser).filter(AdminUser.email == email.lower()).first()
    if admin is None or not verify_password(password, admin.hashed_password):
        raise invalid_login
    return admin


@router.post("/login", response_model=Token)
def login(payload: LoginRequest, db: Session = Depends(get_db)) -> Token:
    admin = _authenticate(db, payload.email, payload.password)
    token, expires_in = create_access_token(admin.email)
    return Token(access_token=token, expires_in=expires_in)


@router.post("/token", response_model=Token, include_in_schema=False)
def login_form(
    form: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)
) -> Token:
    """OAuth2 password flow, used by the Swagger UI 'Authorize' button."""
    admin = _authenticate(db, form.username, form.password)
    token, expires_in = create_access_token(admin.email)
    return Token(access_token=token, expires_in=expires_in)


@router.get("/me", response_model=AdminOut)
def me(admin: AdminUser = Depends(get_current_admin)) -> AdminUser:
    return admin
