"""Capture README UI screenshots with synthetic, local-only records.

Run against the local Command Center with Playwright Python and Microsoft Edge:
  python scripts/capture-readme-screenshots.py
The server must be started with ERICORE_DB_PATH pointing at docs/screenshots/.capture.sqlite.
"""
from datetime import datetime, timezone
from hashlib import sha256
import json
import os
from pathlib import Path
import sqlite3
import time
from urllib.request import urlopen
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs" / "screenshots"
DB = Path(os.environ.get("ERICORE_DB_PATH", OUT / ".capture.sqlite"))
BASE = f"http://127.0.0.1:{os.environ.get('PORT', '3218')}"


def seed_demo_data():
    connection = sqlite3.connect(DB)
    connection.row_factory = sqlite3.Row
    tenant = connection.execute("SELECT id FROM tenants LIMIT 1").fetchone()
    if not tenant:
        raise RuntimeError("Create the local owner account in the browser before seeding screenshots")
    tenant_id = tenant["id"]
    now = datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")
    connection.execute("INSERT INTO settings(tenant_id,key,value) VALUES(?,?,?) ON CONFLICT(tenant_id,key) DO UPDATE SET value=excluded.value", (tenant_id, "mode", "supervised"))
    address = "0x8f4a21c0d17e39b1e9cdef0123456789abcdef01"
    question = "Will the reference measurement remain below 85 cm at the evaluation time?"
    market = {"address": address, "question": question, "status": "open", "evidenceOpen": True,
              "category": "weather_energy_crops", "marketTier": "A", "wave": 1,
              "evidenceCutoffAt": "2026-12-07T12:00:00.000Z", "closesAt": "2026-12-08T12:00:00.000Z",
              "resolutionCriteria": "Synthetic demo market for README screenshots.", "dataSources": []}
    raw_market = json.dumps([market], separators=(",", ":"))
    market_hash = sha256(raw_market.encode()).hexdigest()
    connection.execute("INSERT OR IGNORE INTO market_snapshots(sha256,body,fetched_at) VALUES(?,?,?)", (market_hash, raw_market, now))
    connection.execute("INSERT INTO markets(address,tenant_id,question,spec_json,status,cutoff_at,settle_at,snapshot_hash,updated_at) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(address) DO UPDATE SET tenant_id=excluded.tenant_id,question=excluded.question,spec_json=excluded.spec_json,status=excluded.status,cutoff_at=excluded.cutoff_at,settle_at=excluded.settle_at,snapshot_hash=excluded.snapshot_hash,updated_at=excluded.updated_at",
                       (address, tenant_id, question, json.dumps(market, separators=(",", ":")), "open", market["evidenceCutoffAt"], market["closesAt"], market_hash, now))
    samples = [{"t": f"2026-12-06T{hour:02d}:00:00.000Z", "v": value} for hour, value in
               [(0, 83.1), (1, 83.0), (2, 82.9), (3, 82.8), (4, 82.7), (5, 82.6), (6, 82.5), (7, 82.4)]]
    snapshot = json.dumps(samples, separators=(",", ":"))
    inputs_hash = sha256(snapshot.encode()).hexdigest()
    fact = {"metric": "observed_level", "value": 82.4, "unit": "cm", "interval": {"lo": 80.2, "hi": 84.6},
            "asOf": "2026-12-06T07:00:00.000Z", "method": "Deterministic estimate over a synthetic observation series",
            "inputsHash": inputs_hash, "sourceFamily": "primary_measurement"}
    fact_json = json.dumps(fact, separators=(",", ":"), ensure_ascii=False)
    connection.execute("INSERT OR IGNORE INTO source_snapshots(sha256,tenant_id,adapter,body,fetched_at) VALUES(?,?,?,?,?)", (inputs_hash, tenant_id, "primary-source", snapshot, now))
    connection.execute("INSERT OR REPLACE INTO computed_facts(id,tenant_id,market_address,inputs_hash,fact_json,result_json,created_at) VALUES(?,?,?,?,?,?,?)",
                       ("demo-fact-0001", tenant_id, address, inputs_hash, fact_json, json.dumps({"value": 82.4, "interval": fact["interval"], "asOf": fact["asOf"]}), now))
    note = "The synthetic reference measurement is estimated at 82.4 cm for the evaluation time, below the 85 cm threshold. The deterministic estimate uses the stored observation series and reports an illustrative interval of 80.2 to 84.6 cm. This synthetic example expires when a new observation changes the inputs."
    candidate_id = "demo-candidate-0001"
    gate = {"allowed": True, "issues": [], "sanitizedNote": note}
    connection.execute("INSERT OR REPLACE INTO candidates(id,tenant_id,market_address,fact_json,note,links_json,novelty,ev_score,direction,state,gate_json,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)",
                       (candidate_id, tenant_id, address, fact_json, note, json.dumps(["https://source.example/observations/demo"]), 0.87, 6.42, "yes", "queued", json.dumps(gate), now, now))
    connection.execute("INSERT INTO source_health(tenant_id,adapter,state,last_fetch,error) VALUES(?,?,?,?,?) ON CONFLICT(tenant_id,adapter) DO UPDATE SET state=excluded.state,last_fetch=excluded.last_fetch,error=excluded.error",
                       (tenant_id, "primary-source", "closed", now, None))
    prior = connection.execute("SELECT hash FROM events WHERE tenant_id=? ORDER BY seq DESC LIMIT 1", (tenant_id,)).fetchone()
    previous_hash = prior["hash"] if prior else ""
    events = [
        ("markets.synced", {"count": 1, "snapshotHash": market_hash}),
        ("fact.computed", {"market": address, "inputsHash": inputs_hash, "adapter": "primary-source", "observations": len(samples)}),
        ("adapter.fetched", {"adapter": "primary-source"}),
        ("candidate.created", {"id": candidate_id, "market": address, "state": "queued", "issues": []}),
    ]
    for event_type, payload in events:
        created_at = datetime.now(timezone.utc).isoformat(timespec="milliseconds").replace("+00:00", "Z")
        payload_json = json.dumps(payload, separators=(",", ":"), ensure_ascii=False)
        event_hash = sha256(f"{previous_hash}|{tenant_id}|{event_type}|{payload_json}|{created_at}".encode()).hexdigest()
        connection.execute("INSERT INTO events(tenant_id,type,payload_json,prev_hash,hash,created_at) VALUES(?,?,?,?,?,?)",
                           (tenant_id, event_type, payload_json, previous_hash, event_hash, created_at))
        previous_hash = event_hash
    connection.commit()
    connection.close()


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for _ in range(30):
        try:
            with urlopen(f"{BASE}/api/session", timeout=2):
                break
        except Exception:
            time.sleep(1)
    else:
        raise RuntimeError(f"Command Center is not reachable at {BASE}")

    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(channel="msedge", headless=True)
        page = browser.new_page(viewport={"width": 1600, "height": 1050}, device_scale_factor=1)
        page.goto(BASE, wait_until="networkidle")
        page.screenshot(path=str(OUT / "00-landing.png"), full_page=True)
        page.get_by_role("button", name="Set up your workspace").click()
        page.locator('input[name="workspace"]').wait_for()
        page.screenshot(path=str(OUT / "00-setup.png"), full_page=True)
        page.locator('input[name="workspace"]').fill("EriCore Demo Workspace")
        page.locator('input[name="email"]').fill("operator@example.test")
        page.locator('input[name="password"]').fill("demo-only-password-2026")
        page.get_by_role("button", name="Create workspace").click()
        page.locator("#content").wait_for()
        page.wait_for_timeout(300)
        seed_demo_data()

        pages = [
            ("overview", "01-overview.png"), ("markets", "02-markets.png"),
            ("queue", "03-candidate-queue.png"), ("timeline", "04-timeline.png"),
            ("sources", "05-sources.png"), ("audit", "06-audit-log.png"),
            ("settings", "07-settings.png"),
        ]
        for view, filename in pages:
            page.goto(f"{BASE}/#{view}", wait_until="networkidle")
            page.wait_for_timeout(200)
            page.screenshot(path=str(OUT / filename), full_page=True)
        page.goto(f"{BASE}/#queue", wait_until="networkidle")
        page.get_by_role("button", name="New candidate").click()
        page.locator("#candidate-form").wait_for()
        page.wait_for_timeout(150)
        page.screenshot(path=str(OUT / "08-new-candidate.png"), full_page=True)
        browser.close()
    print(f"Captured UI screenshots in {OUT}")


if __name__ == "__main__":
    main()
