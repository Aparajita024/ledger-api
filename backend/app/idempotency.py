"""
Idempotency-Key support for money-moving endpoints.

Problem: a client sends POST /transfers, the network drops the response
before the client sees it, and the client retries. Without protection,
that's two transfers. Real payment APIs (Stripe, banking rails) solve this
with a client-supplied Idempotency-Key header: same key + same body =>
same result returned, operation only ever executed once.

How it works here:
1. Client sends `Idempotency-Key: <uuid>` header on POST /transfers.
2. We try to INSERT a row claiming that key, inside the same DB
   transaction as the transfer itself. The `key` column has a UNIQUE
   constraint, so this insert is the race-safe part: if two requests with
   the same key arrive concurrently, only one INSERT succeeds.
3. Whoever loses the race reads back the winner's stored response and
   returns that instead of redoing the transfer.
4. If the same key shows up with a *different* request body, that's a
   client bug (key collision) — we reject it rather than silently
   returning a mismatched result.
"""
import hashlib
import json

from fastapi import HTTPException
from fastapi.encoders import jsonable_encoder
from fastapi.responses import JSONResponse
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import IdempotencyKey


def fingerprint(payload: dict) -> str:
    canonical = json.dumps(payload, sort_keys=True, default=str)
    return hashlib.sha256(canonical.encode()).hexdigest()


async def execute_idempotent(db: AsyncSession, key: str, endpoint: str, payload: dict, func):
    fp = fingerprint(payload)

    claim = IdempotencyKey(key=key, endpoint=endpoint, request_fingerprint=fp)
    db.add(claim)
    try:
        await db.flush()  # surfaces the UNIQUE violation now, without committing
    except IntegrityError:
        await db.rollback()
        existing = await db.get(IdempotencyKey, key)
        if existing is None:
            raise HTTPException(409, "Idempotency key conflict — please retry")
        if existing.request_fingerprint != fp:
            raise HTTPException(
                422, "Idempotency-Key was already used with a different request body"
            )
        if existing.response_status is None:
            raise HTTPException(409, "Original request with this key is still processing")
        return JSONResponse(
            status_code=existing.response_status, content=json.loads(existing.response_body)
        )

    try:
        result = await func()
        status_code = 201
        body = jsonable_encoder(result)
    except HTTPException as e:
        status_code = e.status_code
        body = e.detail if isinstance(e.detail, dict) else {"detail": e.detail}
        claim.response_status = status_code
        claim.response_body = json.dumps(body)
        await db.commit()
        return JSONResponse(status_code=status_code, content=body)

    claim.response_status = status_code
    claim.response_body = json.dumps(body)
    await db.commit()
    return JSONResponse(status_code=status_code, content=body)
