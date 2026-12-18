# Ledger Guard – Secure Transaction & Ledger API

A secure transaction management application with atomic fund transfers, JWT authentication, idempotency, concurrency control, and rule-based fraud detection.

Built using **FastAPI, Python, PostgreSQL, SQLAlchemy, React, and TypeScript**.

## Features

### 1. Account Management
- Register new user accounts.
- Secure password-based authentication.
- View account details and balances.
- Deposit funds into an account.
- Access transaction history.

### 2. Authentication & Authorization
- JWT-based authentication using bearer tokens.
- Protected endpoints for balance access and money transfers.
- Account ownership verification to prevent unauthorized transactions.
- Users can only access and operate on their own accounts.

### 3. Secure Money Transfers
- Transfer funds between accounts.
- Atomic database transactions to ensure consistency.
- Row-level locking using `SELECT FOR UPDATE`.
- Deterministic lock ordering to reduce deadlock risks.
- Monetary values stored using `Numeric(18,2)` instead of floating-point types.

### 4. Idempotency
- Supports client-generated `Idempotency-Key` headers for transfer requests.
- Prevents duplicate transfers caused by retries or repeated requests.
- Stores the original response and replays it for repeated requests.
- Rejects reuse of an idempotency key with a different request payload.
- Uses database uniqueness constraints to handle concurrent duplicate requests safely.

### 5. Rule-Based Fraud Detection

The application includes a rule-based fraud detection mechanism to identify potentially suspicious transactions.

| Fraud Rule | Action |
|---|---|
| Transaction amount above $10,000 | Flag for review |
| Transaction amount above $50,000 | Block transaction |
| 5 or more transactions within 60 seconds | Flag account |

- Flagged transactions are completed but marked for review.
- Blocked transactions do not move funds.
- Blocked attempts are recorded for auditing.
- Fraud checks execute within the locked database transaction to maintain consistency during concurrent requests.

## Technology Stack

| Component | Technologies |
|---|---|
| Backend | Python, FastAPI |
| Database | PostgreSQL |
| ORM | SQLAlchemy (Async) |
| Authentication | JWT |
| Frontend | React, TypeScript |
| Build Tool | Vite |
| Testing | Pytest |
| API Documentation | Swagger UI / OpenAPI |

## Project Structure

```text
ledger-guard/
│
├── backend/
│   └── app/
│       ├── auth.py
│       ├── config.py
│       ├── crud.py
│       ├── database.py
│       ├── fraud.py
│       ├── idempotency.py
│       ├── main.py
│       ├── models.py
│       └── schemas.py
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── DashboardScreen.tsx
│   │   │   ├── HistoryScreen.tsx
│   │   │   ├── LoginScreen.tsx
│   │   │   ├── RegistrationScreen.tsx
│   │   │   ├── SendMoneyScreen.tsx
│   │   │   └── SettingsScreen.tsx
│   │   ├── api.ts
│   │   ├── App.tsx
│   │   └── types.ts
│   ├── package.json
│   └── vite.config.ts
│
├── tests/
│   └── test_api.py
│
├── .env.example
├── .gitignore
├── pytest.ini
├── requirements.txt
└── README.md
```

## Getting Started

### Prerequisites

- Python 3.10+
- Node.js and npm
- PostgreSQL

### 1. Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/ledger-guard.git
cd ledger-guard
```

### 2. Backend Setup

Create and activate a virtual environment:

```bash
python -m venv .venv
```

Windows PowerShell:

```powershell
.venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Configure environment variables:

```bash
copy .env.example .env
```

Update the `.env` file with your PostgreSQL database URL and required configuration.

Example:

```env
DATABASE_URL=postgresql+asyncpg://postgres:password@localhost:5432/ledger_db
```

Create the PostgreSQL database:

```sql
CREATE DATABASE ledger_db;
```

Start the backend from the appropriate project directory:

```bash
uvicorn app.main:app --reload
```

Backend runs at:

`http://localhost:8000`

Interactive API documentation:

`http://localhost:8000/docs`

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Vite will display the local frontend URL in the terminal.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/accounts` | Register a new account |
| POST | `/auth/login` | Authenticate and obtain JWT |
| GET | `/accounts/{id}` | Retrieve account details |
| POST | `/accounts/{id}/deposit` | Deposit funds |
| POST | `/transfers` | Transfer funds between accounts |
| GET | `/accounts/{id}/transactions` | Retrieve transaction history |

**Authentication:** All account balance, deposit, transfer, and transaction-history operations require a valid JWT and appropriate account ownership.

## Database & Transaction Safety

The application uses database-level transaction management to maintain financial consistency.

- **Atomicity:** Transfers either complete fully or roll back.
- **Row-level locking:** Prevents concurrent transfers from using stale account balances.
- **Deadlock prevention:** Account rows are locked in a consistent UUID order.
- **Identity map handling:** `populate_existing=True` ensures locked queries refresh previously loaded SQLAlchemy objects.
- **Idempotency:** Transfer outcomes are stored within the same database transaction as the operation.
- **Auditability:** Blocked transactions are recorded even when funds are not transferred.

## Testing

Run the test suite using:

```bash
pytest tests/test_api.py -v
```

Tests cover:

- Account registration and authentication.
- Account ownership and authorization.
- Money transfers and transaction history.
- Duplicate transfer prevention using idempotency keys.
- Fraud detection rules.
- Concurrent transfers and balance consistency.

## License

This project is developed for educational and portfolio purposes.