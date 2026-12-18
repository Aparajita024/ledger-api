"""
Rule-based fraud detection.

Two rules run on every outgoing transaction (withdrawal or transfer):

1. Amount rule       — flags/blocks based on the size of the transaction alone.
2. Velocity rule     — flags if the sending account has made too many
                        transactions in a short rolling window (a classic
                        signal for a compromised account or bot activity).

Each rule returns a `FraudVerdict`. The caller (crud.py) combines verdicts:
BLOCKED takes priority over FLAGGED, which takes priority over clean.
"""

from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from enum import Enum
import uuid

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.models import Transaction


class Verdict(str, Enum):
    CLEAN = "clean"
    FLAGGED = "flagged"
    BLOCKED = "blocked"


@dataclass
class FraudVerdict:
    verdict: Verdict
    reasons: list[str]

    @property
    def is_blocked(self) -> bool:
        return self.verdict == Verdict.BLOCKED

    @property
    def is_flagged(self) -> bool:
        return self.verdict != Verdict.CLEAN


def check_amount_rule(amount: Decimal) -> tuple[Verdict, str | None]:
    """Rule 1: flag large transactions, hard-block extreme ones."""
    if amount >= Decimal(str(settings.fraud_hard_block_amount)):
        return Verdict.BLOCKED, f"amount ${amount} exceeds hard block limit " \
                                 f"(${settings.fraud_hard_block_amount})"
    if amount >= Decimal(str(settings.fraud_large_amount_threshold)):
        return Verdict.FLAGGED, f"amount ${amount} exceeds large-transaction threshold " \
                                 f"(${settings.fraud_large_amount_threshold})"
    return Verdict.CLEAN, None


async def check_velocity_rule(db: AsyncSession, account_id: uuid.UUID) -> tuple[Verdict, str | None]:
    """Rule 2: flag if this account has too many transactions in the recent window."""
    window_start = datetime.now(timezone.utc) - timedelta(
        seconds=settings.fraud_velocity_window_seconds
    )
    stmt = select(func.count(Transaction.id)).where(
        Transaction.from_account_id == account_id,
        Transaction.created_at >= window_start,
    )
    count = (await db.execute(stmt)).scalar_one()

    if count >= settings.fraud_velocity_max_txns:
        return Verdict.FLAGGED, (
            f"{count} transactions from this account in the last "
            f"{settings.fraud_velocity_window_seconds}s "
            f"(limit {settings.fraud_velocity_max_txns})"
        )
    return Verdict.CLEAN, None


async def evaluate(db: AsyncSession, from_account_id: uuid.UUID, amount: Decimal) -> FraudVerdict:
    """Run all rules and combine into a single verdict. BLOCKED > FLAGGED > CLEAN."""
    reasons: list[str] = []
    worst = Verdict.CLEAN

    for verdict, reason in [
        check_amount_rule(amount),
        await check_velocity_rule(db, from_account_id),
    ]:
        if reason:
            reasons.append(reason)
        if verdict == Verdict.BLOCKED:
            worst = Verdict.BLOCKED
        elif verdict == Verdict.FLAGGED and worst != Verdict.BLOCKED:
            worst = Verdict.FLAGGED

    return FraudVerdict(verdict=worst, reasons=reasons)
