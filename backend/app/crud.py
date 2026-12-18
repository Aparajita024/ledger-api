import asyncio
import uuid
from decimal import Decimal

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app import fraud
from app.models import Account, Transaction, TransactionStatus, TransactionType

_sqlite_lock = asyncio.Lock()


async def create_account(
    db: AsyncSession, owner_name: str, hashed_password: str, initial_balance: Decimal
) -> Account:
    account = Account(owner_name=owner_name, hashed_password=hashed_password, balance=initial_balance)
    db.add(account)
    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(status.HTTP_409_CONFLICT, "owner_name is already taken")
    await db.refresh(account)
    return account


async def get_account_by_owner_name(db: AsyncSession, owner_name: str) -> Account | None:
    stmt = select(Account).where(Account.owner_name == owner_name)
    return (await db.execute(stmt)).scalar_one_or_none()


async def get_account_by_login_identifier(db: AsyncSession, identifier: str) -> Account | None:
    candidate = identifier.strip()
    if not candidate:
        return None

    stmt = select(Account).where(func.lower(Account.owner_name) == candidate.lower())
    account = (await db.execute(stmt)).scalar_one_or_none()
    if account is not None:
        return account

    normalized = candidate.replace("_", " ")
    stmt = select(Account).where(func.lower(Account.owner_name) == normalized.lower())
    return (await db.execute(stmt)).scalar_one_or_none()


async def get_account(db: AsyncSession, account_id: uuid.UUID) -> Account:
    account = await db.get(Account, account_id)
    if account is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, f"Account {account_id} not found")
    return account


async def _lock_account(db: AsyncSession, account_id: uuid.UUID) -> Account:
    """SELECT ... FOR UPDATE — blocks other transactions from reading/writing this row
    until the current transaction commits or rolls back.

    populate_existing=True matters here: this same session may have already
    loaded this Account earlier in the request (e.g. the auth dependency
    reads the caller's own account to identify them). Without it, SQLAlchemy's
    identity map returns the earlier *unlocked* snapshot instead of refreshing
    from this locked read — the DB-level lock would be real, but we'd still
    compute the new balance off stale, pre-lock data. This flag forces the
    already-mapped object's attributes to be overwritten with the fresh row.
    """
    stmt = (
        select(Account)
        .where(Account.id == account_id)
        .execution_options(populate_existing=True)
    )
    if db.bind and db.bind.dialect.name != "sqlite":
        stmt = stmt.with_for_update()
    account = (await db.execute(stmt)).scalar_one_or_none()
    if account is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, f"Account {account_id} not found")
    return account


async def deposit(db: AsyncSession, account_id: uuid.UUID, amount: Decimal) -> Transaction:
    if db.bind and db.bind.dialect.name == "sqlite":
        async with _sqlite_lock:
            return await _deposit_impl(db, account_id, amount)
    return await _deposit_impl(db, account_id, amount)


async def _deposit_impl(db: AsyncSession, account_id: uuid.UUID, amount: Decimal) -> Transaction:
    account = await _lock_account(db, account_id)
    account.balance = account.balance + amount

    txn = Transaction(
        type=TransactionType.DEPOSIT,
        status=TransactionStatus.COMPLETED,
        to_account_id=account.id,
        amount=amount,
    )
    db.add(txn)

    await db.flush()
    await db.commit()
    await db.refresh(txn)
    return txn


async def transfer(
    db: AsyncSession, from_account_id: uuid.UUID, to_account_id: uuid.UUID, amount: Decimal
) -> Transaction:
    if db.bind and db.bind.dialect.name == "sqlite":
        async with _sqlite_lock:
            return await _transfer_impl(db, from_account_id, to_account_id, amount)
    return await _transfer_impl(db, from_account_id, to_account_id, amount)


async def _transfer_impl(
    db: AsyncSession, from_account_id: uuid.UUID, to_account_id: uuid.UUID, amount: Decimal
) -> Transaction:
    if from_account_id == to_account_id:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Cannot transfer to the same account")

    first_id, second_id = sorted([from_account_id, to_account_id], key=str)
    first = await _lock_account(db, first_id)
    second = await _lock_account(db, second_id)
    from_acc = first if first.id == from_account_id else second
    to_acc = second if second.id == to_account_id else first

    verdict = await fraud.evaluate(db, from_account_id, amount)

    if verdict.is_blocked:
        txn = Transaction(
            type=TransactionType.TRANSFER,
            status=TransactionStatus.BLOCKED,
            from_account_id=from_account_id,
            to_account_id=to_account_id,
            amount=amount,
            is_flagged=True,
            flag_reason="; ".join(verdict.reasons),
        )
        db.add(txn)
        await db.commit()
        await db.refresh(txn)
        raise HTTPException(status.HTTP_402_PAYMENT_REQUIRED,
                             detail={"message": "Transaction blocked by fraud rules",
                                     "reasons": verdict.reasons, "transaction_id": str(txn.id)})

    if from_acc.balance < amount:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Insufficient funds")

    from_acc.balance -= amount
    to_acc.balance += amount

    txn = Transaction(
        type=TransactionType.TRANSFER,
        status=TransactionStatus.FLAGGED if verdict.is_flagged else TransactionStatus.COMPLETED,
        from_account_id=from_account_id,
        to_account_id=to_account_id,
        amount=amount,
        is_flagged=verdict.is_flagged,
        flag_reason="; ".join(verdict.reasons) if verdict.reasons else None,
    )
    db.add(txn)

    await db.flush()
    await db.commit()
    await db.refresh(txn)
    return txn


async def get_transaction_history(db: AsyncSession, account_id: uuid.UUID) -> list[Transaction]:
    await get_account(db, account_id)  # 404 if missing
    stmt = (
        select(Transaction)
        .where((Transaction.from_account_id == account_id) | (Transaction.to_account_id == account_id))
        .order_by(Transaction.created_at.desc())
    )
    return list((await db.execute(stmt)).scalars().all())
