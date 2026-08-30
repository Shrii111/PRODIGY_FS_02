import os
from functools import lru_cache


class Settings:
    def __init__(self) -> None:
        self.secret_key: str = os.environ.get("SECRET_KEY", "dev-insecure-secret-change-me")
        self.algorithm: str = "HS256"
        self.access_token_expire_minutes: int = int(os.environ.get("ACCESS_TOKEN_EXPIRE_MINUTES", "60"))
        self.database_url: str = os.environ.get("DATABASE_URL", "sqlite:///./employees.db")
        self.cors_origins: list[str] = os.environ.get(
            "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
        ).split(",")
        self.bootstrap_admin_email: str = os.environ.get("BOOTSTRAP_ADMIN_EMAIL", "admin@example.com")
        self.bootstrap_admin_password: str = os.environ.get("BOOTSTRAP_ADMIN_PASSWORD", "Admin@12345")


@lru_cache
def get_settings() -> Settings:
    return Settings()
