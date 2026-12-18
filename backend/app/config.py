from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    database_url: str = "sqlite+aiosqlite:///./ledger_db.sqlite"

    fraud_large_amount_threshold: float = 10_000.00      # single-transaction amount flag
    fraud_hard_block_amount: float = 50_000.00           # amount above which we reject outright
    fraud_velocity_max_txns: int = 5                     # max transactions...
    fraud_velocity_window_seconds: int = 60               # ...within this many seconds

    jwt_secret: str = "dev-only-insecure-secret-change-me"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 30

    class Config:
        env_file = (".env", "../.env")


settings = Settings()
