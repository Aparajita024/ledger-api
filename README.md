# Ledger API

A transaction/ledger REST API with atomic fund transfers and rule-based fraud detection.

Built with **FastAPI**, **async SQLAlchemy**, and **PostgreSQL**.

## Features

- Create accounts, deposit funds, transfer between accounts, view transaction history
- **JWT auth + ownership checks**: every money-moving or balance-reading endpoint requires
  a bearer token, and you can only act on the account you authenticated as (see
  `tests/test_api.py::test_cannot_transfer_from_someone_elses_account`)
- **Idempotency keys** on `/transfers`: a client-supplied `Idempotency-Key` header makes
  retried requests (network blips, double-clicks) replay the original result instead of
  double-executing the transfer
- **Atomic transfers**: `SELECT ... FOR UPDATE` row locking + deterministic lock ordering
  (prevents lost updates and deadlocks under concurrent load — see `tests/test_api.py::test_concurrent_transfers_no_lost_updates`)
- **Rule-based fraud detection**:
  - Amount rule: flags transfers over $10,000, hard-blocks transfers over $50,000
  - Velocity rule: flags accounts making 5+ transactions within 60 seconds
  - Blocked transactions still create an audit record (no funds move)
- Money stored as `Numeric(18,2)`, never `float`

## Setup

```bash
pip install -r requirements.txt

# Point at your own Postgres instance
cp .env.example .env
# edit .env with your DATABASE_URL, e.g.:
# DATABASE_URL=postgresql+asyncpg://postgres:postgres@localhost:5432/ledger_db

createdb ledger_db   # or use an existing DB

uvicorn app.main:app --reload
```

Interactive docs at `http://localhost:8000/docs`.

## Running tests

Start the server, then in another terminal:

```bash
pytest tests/test_api.py -v
```

## API

| Method | Path                              | Auth required?      | Description                    |
|--------|------------------------------------|----------------------|--------------------------------|
| POST   | `/accounts`                        | No (this *is* signup) | Register an account (owner_name + password) |
| POST   | `/auth/login`                      | No                    | Exchange credentials for a JWT (form-encoded `username`/`password`) |
| GET    | `/accounts/{id}`                   | Yes, must own account | Get account details            |
| POST   | `/accounts/{id}/deposit`           | Yes, must own account | Deposit funds                  |
| POST   | `/transfers`                       | Yes, must own `from_account_id` | Transfer between two accounts (optional `Idempotency-Key` header) |
| GET    | `/accounts/{id}/transactions`      | Yes, must own account | Transaction history            |

### Example: register, log in, transfer

```bash
curl -X POST localhost:8000/accounts \
  -d '{"owner_name":"alice","password":"correct-horse-battery","initial_balance":1000}' \
  -H "Content-Type: application/json"

TOKEN=$(curl -X POST localhost:8000/auth/login \
  -d "username=alice&password=correct-horse-battery" | jq -r .access_token)

curl -X POST localhost:8000/transfers \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -H "Idempotency-Key: $(uuidgen)" \
  -d '{"from_account_id":"<alice-id>","to_account_id":"<bob-id>","amount":50}'
```

## Design notes (for interview talking points)

**Auth & authorization.** JWT bearer tokens, one per account (`sub` claim = account UUID).
Every endpoint that reads a balance or moves money calls `auth.require_owner()`, which
403s unless the authenticated caller's account matches the account being acted on. The
important case: `POST /transfers` checks the caller owns `from_account_id`, not just that
they're logged in — otherwise any authenticated user could drain any account by just
naming it in the request body.

**A real concurrency bug this surfaced.** Wiring in auth introduced a subtle bug worth
knowing about: FastAPI caches a given `Depends()` per request, so `get_current_account`'s
internal DB lookup and the endpoint's own `db` session are the *same* SQLAlchemy session.
That lookup reads the caller's account row *without* a lock (just to identify who's
calling). When `crud.transfer()` later runs its `SELECT ... FOR UPDATE` on that same row,
SQLAlchemy's identity map returned the *already-loaded, unlocked* Python object instead of
refreshing it — so the DB-level lock was real, but the balance we computed off of wasn't.
Under concurrent load this caused silent lost updates despite the "correct" locking code.
Fix: `.execution_options(populate_existing=True)` on the locked `SELECT`, forcing it to
overwrite the cached instance. Confirmed with a 20-concurrent-transfer test asserting the
exact expected final balance (see `test_concurrent_transfers_no_lost_updates`) — it failed
before the fix and passes after.

**Idempotency.** `POST /transfers` accepts an optional `Idempotency-Key` header. The first
request with a given key executes normally; the key and its outcome (including error
responses like a fraud block) are recorded in the same DB transaction as the transfer
itself. A retry with the same key returns the stored response without re-executing —
verified for both successful transfers and blocked ones. Reusing a key with a *different*
request body is rejected (422) rather than silently returning a mismatched result. The
key's uniqueness constraint is what makes concurrent duplicate requests race-safe: only
one `INSERT` wins, the loser reads back the winner's result.

**Atomicity.** A transfer touches two account rows. Without locking, two concurrent
transfers can both read the same starting balance and one update overwrites the
other ("lost update"). `crud.transfer()` locks both rows with `SELECT ... FOR UPDATE`
before reading balances. To avoid deadlocking when transfer A→B and B→A run at the
same time, both always lock in the same order (lower UUID first) — see the
`sorted([from_account_id, to_account_id])` in `crud.py`.

**Why `db.flush()` before `db.commit()`.** Flush pushes pending SQL to the DB inside
the still-open transaction, so constraint violations or generated values surface
before we commit — meaning we can still cleanly roll back rather than discovering a
problem after the transaction is already durable.

**Fraud rules run inside the locked transaction.** The velocity check queries recent
transactions for the sending account while its row is still locked, so a burst of
concurrent requests can't all "see" a stale count and slip past the limit.

**Blocked vs. flagged.** Flagged transactions still complete (money moves, but it's
marked for review) — this mirrors how real fraud systems triage rather than blindly
block. Hard-blocked transactions never move money but are still recorded, which
matters for audit trails and dispute investigation.

## Possible extensions

- Alembic migrations instead of `create_all`
- Refresh tokens / token revocation (current JWTs are stateless and can't be revoked early)
- A `CHECK (balance >= 0)` DB constraint as a second line of defense
- Async background job to notify a "fraud review" queue for flagged transactions
- Rate limiting on `/auth/login` to slow down credential-stuffing attempts
