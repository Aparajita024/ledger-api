"""
Minimal JWT auth. Enough to answer the interview question "who's allowed to
move this money" — not a full identity system.

Flow:
  POST /accounts          -> register (owner_name + password), no auth needed
  POST /auth/login        -> exchange owner_name + password for a JWT
  everything else         -> Authorization: Bearer <token> required

The JWT's `sub` claim is the account's UUID. Since each account IS a login
identity here (no separate users table), `get_current_account` resolves the
token straight to the caller's own Account row — which every endpoint then
uses to check ownership before doing anything with money.
"""
import uuid
from datetime import datetime, timedelta, timezone

import bcrypt
import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.database import get_db
from app.models import Account

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/login")


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode(), hashed.encode())


def create_access_token(account_id: uuid.UUID) -> str:
    expire = datetime.now(timezone.utc) + timedelta(minutes=settings.access_token_expire_minutes)
    payload = {"sub": str(account_id), "exp": expire}
    return jwt.encode(payload, settings.jwt_secret, algorithm=settings.jwt_algorithm)


async def get_current_account(
    token: str = Depends(oauth2_scheme), db: AsyncSession = Depends(get_db)
) -> Account:
    credentials_error = HTTPException(
        status.HTTP_401_UNAUTHORIZED,
        "Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, settings.jwt_secret, algorithms=[settings.jwt_algorithm])
        account_id = payload.get("sub")
        if account_id is None:
            raise credentials_error
    except jwt.PyJWTError:
        raise credentials_error

    account = await db.get(Account, uuid.UUID(account_id))
    if account is None:
        raise credentials_error
    return account


def require_owner(current_account: Account, target_account_id: uuid.UUID) -> None:
    """Raise 403 unless the authenticated caller owns the account in question."""
    if current_account.id != target_account_id:
        raise HTTPException(
            status.HTTP_403_FORBIDDEN,
            "You do not have permission to act on this account",
        )
