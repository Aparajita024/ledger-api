import uuid

from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.ext.asyncio import AsyncSession

from app import auth, crud, idempotency, schemas
from app.config import settings
from app.database import Base, engine, get_db
from app.models import Account

app = FastAPI(title="Ledger API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def on_startup():
    try:
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
    except Exception as e:
        print(f"Warning: Could not initialize database on startup ({settings.database_url}): {e}")
        if "postgresql" in settings.database_url:
            print("Falling back to local SQLite database (ledger_db.sqlite)...")
            import app.database as db_mod
            from sqlalchemy.ext.asyncio import async_sessionmaker
            fallback_url = "sqlite+aiosqlite:///./ledger_db.sqlite"
            db_mod.engine = db_mod.create_engine_for_url(fallback_url)
            db_mod.AsyncSessionLocal = async_sessionmaker(
                bind=db_mod.engine,
                class_=AsyncSession,
                expire_on_commit=False,
                autoflush=False,
            )
            async with db_mod.engine.begin() as conn:
                await conn.run_sync(Base.metadata.create_all)
            print("SQLite fallback database initialized successfully.")

    from decimal import Decimal
    from app.database import AsyncSessionLocal
    async with AsyncSessionLocal() as session:
        try:
            existing = await crud.get_account_by_login_identifier(session, "alexander_sterling")
            if existing is None:
                demo_users = [
                    ("Alexander Sterling", "password123", Decimal("12450.00")),
                    ("Sarah J.", "password123", Decimal("5000.00")),
                    ("Marco V.", "password123", Decimal("3500.00")),
                    ("Alex Rivera", "password123", Decimal("2800.00")),
                ]
                for name, pwd, bal in demo_users:
                    try:
                        await crud.create_account(session, name, auth.hash_password(pwd), bal)
                    except Exception:
                        pass
        except Exception as seed_err:
            print(f"Demo seed notice: {seed_err}")



@app.post("/accounts", response_model=schemas.AccountOut, status_code=201)
async def register_account(payload: schemas.AccountCreate, db: AsyncSession = Depends(get_db)):
    """Public registration endpoint — creates an account + login credentials.
    No auth required to call this one (you have to start somewhere)."""
    hashed = auth.hash_password(payload.password)
    return await crud.create_account(db, payload.owner_name, hashed, payload.initial_balance)


@app.post("/auth/login", response_model=schemas.Token)
async def login(form_data: OAuth2PasswordRequestForm = Depends(), db: AsyncSession = Depends(get_db)):
    account = await crud.get_account_by_login_identifier(db, form_data.username)
    if account is None or not auth.verify_password(form_data.password, account.hashed_password):
        raise HTTPException(401, "Incorrect owner_name or password")
    token = auth.create_access_token(account.id)
    return schemas.Token(access_token=token, account_id=account.id)



@app.get("/accounts/by-owner/{owner_name}", response_model=schemas.AccountOut)
async def read_account_by_owner_name(
    owner_name: str,
    current_account: Account = Depends(auth.get_current_account),
    db: AsyncSession = Depends(get_db),
):
    account = await crud.get_account_by_owner_name(db, owner_name)
    if account is None:
        account = await crud.get_account_by_login_identifier(db, owner_name)
    if account is None:
        raise HTTPException(404, f"Account {owner_name} not found")
    return account

@app.get("/accounts/{account_id}", response_model=schemas.AccountOut)
async def read_account(
    account_id: uuid.UUID,
    current_account: Account = Depends(auth.get_current_account),
    db: AsyncSession = Depends(get_db),
):
    auth.require_owner(current_account, account_id)
    return await crud.get_account(db, account_id)


@app.post("/accounts/{account_id}/deposit", response_model=schemas.TransactionOut, status_code=201)
async def deposit_funds(
    account_id: uuid.UUID,
    payload: schemas.DepositRequest,
    current_account: Account = Depends(auth.get_current_account),
    db: AsyncSession = Depends(get_db),
):
    auth.require_owner(current_account, account_id)
    return await crud.deposit(db, account_id, payload.amount)


@app.get("/accounts/{account_id}/transactions", response_model=list[schemas.TransactionOut])
async def read_transaction_history(
    account_id: uuid.UUID,
    current_account: Account = Depends(auth.get_current_account),
    db: AsyncSession = Depends(get_db),
):
    auth.require_owner(current_account, account_id)
    return await crud.get_transaction_history(db, account_id)



@app.post("/transfers", response_model=schemas.TransactionOut, status_code=201)
async def create_transfer(
    payload: schemas.TransferRequest,
    idempotency_key: str | None = Header(default=None, alias="Idempotency-Key"),
    current_account: Account = Depends(auth.get_current_account),
    db: AsyncSession = Depends(get_db),
):
    auth.require_owner(current_account, payload.from_account_id)

    async def do_transfer():
        return await crud.transfer(db, payload.from_account_id, payload.to_account_id, payload.amount)

    if idempotency_key:
        return await idempotency.execute_idempotent(
            db,
            key=idempotency_key,
            endpoint="POST /transfers",
            payload=payload.model_dump(mode="json"),
            func=do_transfer,
        )

    return await do_transfer()


@app.get("/health")
async def health():
    return {"status": "ok"}
