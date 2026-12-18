import uuid
from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, Field, ConfigDict

from app.models import TransactionStatus, TransactionType



class AccountCreate(BaseModel):
    owner_name: str = Field(min_length=1, max_length=120)
    password: str = Field(min_length=8, max_length=128)
    initial_balance: Decimal = Field(default=Decimal("0.00"), ge=0)


class AccountOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    owner_name: str
    balance: Decimal
    created_at: datetime


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    account_id: uuid.UUID | None = None



class DepositRequest(BaseModel):
    amount: Decimal = Field(gt=0)


class TransferRequest(BaseModel):
    from_account_id: uuid.UUID
    to_account_id: uuid.UUID
    amount: Decimal = Field(gt=0)


class TransactionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    type: TransactionType
    status: TransactionStatus
    from_account_id: uuid.UUID | None
    to_account_id: uuid.UUID | None
    amount: Decimal
    is_flagged: bool
    flag_reason: str | None
    created_at: datetime
