"""
Integration tests against a running instance of the API + a real Postgres DB.

Run with:
    uvicorn app.main:app &
    pytest -v
"""
import os
import uuid

import httpx
import pytest

BASE_URL = os.getenv("TEST_BASE_URL", "http://127.0.0.1:8000")


@pytest.fixture
async def client():
    async with httpx.AsyncClient(base_url=BASE_URL, timeout=30.0) as c:
        yield c


async def _register_and_login(client, initial_balance=1000):
    name = f"user-{uuid.uuid4().hex[:10]}"
    password = "correct-horse-battery"
    acc = (await client.post(
        "/accounts",
        json={"owner_name": name, "password": password, "initial_balance": initial_balance},
    )).json()
    token = (await client.post(
        "/auth/login", data={"username": name, "password": password}
    )).json()["access_token"]
    return acc, {"Authorization": f"Bearer {token}"}


@pytest.fixture
async def alice(client):
    return await _register_and_login(client, initial_balance=1000)


@pytest.fixture
async def bob(client):
    return await _register_and_login(client, initial_balance=100)


@pytest.mark.asyncio
async def test_health(client):
    r = await client.get("/health")
    assert r.status_code == 200



@pytest.mark.asyncio
async def test_protected_endpoint_requires_token(client, alice):
    acc, _ = alice
    r = await client.get(f"/accounts/{acc['id']}")
    assert r.status_code == 401


@pytest.mark.asyncio
async def test_login_wrong_password_rejected(client, alice):
    acc, _ = alice
    r = await client.post("/auth/login", data={"username": acc["owner_name"], "password": "wrong"})
    assert r.status_code == 401


@pytest.mark.asyncio
async def test_duplicate_owner_name_rejected(client, alice):
    acc, _ = alice
    r = await client.post("/accounts", json={
        "owner_name": acc["owner_name"], "password": "whatever123", "initial_balance": 0
    })
    assert r.status_code == 409



@pytest.mark.asyncio
async def test_cannot_view_someone_elses_account(client, alice, bob):
    _, alice_headers = alice
    bob_acc, _ = bob
    r = await client.get(f"/accounts/{bob_acc['id']}", headers=alice_headers)
    assert r.status_code == 403


@pytest.mark.asyncio
async def test_cannot_transfer_from_someone_elses_account(client, alice, bob):
    """The core authz fix: Alice's token must not be able to move Bob's money."""
    alice_acc, alice_headers = alice
    bob_acc, _ = bob
    r = await client.post(
        "/transfers",
        headers=alice_headers,
        json={"from_account_id": bob_acc["id"], "to_account_id": alice_acc["id"], "amount": 50},
    )
    assert r.status_code == 403


@pytest.mark.asyncio
async def test_owner_can_transfer_from_own_account(client, alice, bob):
    alice_acc, alice_headers = alice
    bob_acc, _ = bob
    r = await client.post(
        "/transfers",
        headers=alice_headers,
        json={"from_account_id": alice_acc["id"], "to_account_id": bob_acc["id"], "amount": 50},
    )
    assert r.status_code == 201
    assert r.json()["status"] == "completed"



@pytest.mark.asyncio
async def test_insufficient_funds_rejected(client, alice, bob):
    alice_acc, alice_headers = alice
    bob_acc, _ = bob
    r = await client.post(
        "/transfers",
        headers=alice_headers,
        json={"from_account_id": alice_acc["id"], "to_account_id": bob_acc["id"], "amount": 5000},
    )
    assert r.status_code == 400


@pytest.mark.asyncio
async def test_hard_block_over_fraud_limit(client, alice, bob):
    alice_acc, alice_headers = alice
    bob_acc, _ = bob
    await client.post(f"/accounts/{alice_acc['id']}/deposit", headers=alice_headers, json={"amount": 100000})
    r = await client.post(
        "/transfers",
        headers=alice_headers,
        json={"from_account_id": alice_acc["id"], "to_account_id": bob_acc["id"], "amount": 60000},
    )
    assert r.status_code == 402


@pytest.mark.asyncio
async def test_velocity_rule_flags_after_limit(client, alice, bob):
    alice_acc, alice_headers = alice
    bob_acc, _ = bob
    statuses = []
    for _ in range(7):
        r = await client.post(
            "/transfers",
            headers=alice_headers,
            json={"from_account_id": alice_acc["id"], "to_account_id": bob_acc["id"], "amount": 1},
        )
        statuses.append(r.json()["status"])
    assert statuses[:5] == ["completed"] * 5
    assert all(s == "flagged" for s in statuses[5:])



@pytest.mark.asyncio
async def test_concurrent_transfers_no_lost_updates(client, alice, bob):
    import asyncio
    alice_acc, alice_headers = alice
    bob_acc, _ = bob

    async def do_transfer():
        return await client.post(
            "/transfers",
            headers=alice_headers,
            json={"from_account_id": alice_acc["id"], "to_account_id": bob_acc["id"], "amount": 10},
        )

    results = await asyncio.gather(*[do_transfer() for _ in range(20)])
    assert all(r.status_code == 201 for r in results)

    final_alice = (await client.get(f"/accounts/{alice_acc['id']}", headers=alice_headers)).json()
    final_bob_headers = bob[1]
    final_bob = (await client.get(f"/accounts/{bob_acc['id']}", headers=final_bob_headers)).json()
    assert float(final_alice["balance"]) == 1000 - 200
    assert float(final_bob["balance"]) == 100 + 200



@pytest.mark.asyncio
async def test_idempotency_key_prevents_duplicate_transfer(client, alice, bob):
    alice_acc, alice_headers = alice
    bob_acc, _ = bob
    key = str(uuid.uuid4())
    body = {"from_account_id": alice_acc["id"], "to_account_id": bob_acc["id"], "amount": 25}
    headers = {**alice_headers, "Idempotency-Key": key}

    first = await client.post("/transfers", headers=headers, json=body)
    assert first.status_code == 201
    txn_id = first.json()["id"]

    for _ in range(3):
        retry = await client.post("/transfers", headers=headers, json=body)
        assert retry.status_code == 201
        assert retry.json()["id"] == txn_id  # same transaction, not a new one

    final_alice = (await client.get(f"/accounts/{alice_acc['id']}", headers=alice_headers)).json()
    assert float(final_alice["balance"]) == 1000 - 25  # moved exactly once


@pytest.mark.asyncio
async def test_idempotency_key_reuse_with_different_body_rejected(client, alice, bob):
    alice_acc, alice_headers = alice
    bob_acc, _ = bob
    key = str(uuid.uuid4())
    headers = {**alice_headers, "Idempotency-Key": key}

    r1 = await client.post("/transfers", headers=headers, json={
        "from_account_id": alice_acc["id"], "to_account_id": bob_acc["id"], "amount": 10
    })
    assert r1.status_code == 201

    r2 = await client.post("/transfers", headers=headers, json={
        "from_account_id": alice_acc["id"], "to_account_id": bob_acc["id"], "amount": 999
    })
    assert r2.status_code == 422


@pytest.mark.asyncio
async def test_idempotency_key_also_replays_blocked_responses(client, alice, bob):
    """A retried request that originally got fraud-blocked should replay the
    402, not re-attempt (and definitely not succeed the second time)."""
    alice_acc, alice_headers = alice
    bob_acc, _ = bob
    await client.post(f"/accounts/{alice_acc['id']}/deposit", headers=alice_headers, json={"amount": 100000})

    key = str(uuid.uuid4())
    body = {"from_account_id": alice_acc["id"], "to_account_id": bob_acc["id"], "amount": 60000}
    headers = {**alice_headers, "Idempotency-Key": key}

    first = await client.post("/transfers", headers=headers, json=body)
    assert first.status_code == 402

    retry = await client.post("/transfers", headers=headers, json=body)
    assert retry.status_code == 402
    assert retry.json() == first.json()
