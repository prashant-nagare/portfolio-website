---
title: Killing Email-Driven Rescans: Automating Qualys VMDR Validation with Python APIs
date: 2026-10-29
category: Security Automation
tags: [Qualys API, Python, Automation, VMDR, Validation]
severity: MEDIUM
summary: Replacing noisy email threads with a centralized approval, API scan-triggering, status tracking, and automated report retrieval workflow.
featured: true
---

If a workflow gets emailed twice, it deserves an API. In most enterprise vulnerability programs, **remediation validation** is the quiet bottleneck nobody tracks until SLA numbers slip.

Engineers patch a server, reply to a spreadsheet email asking *"can you rescan 10.x.x.x for QID 12345?"*, and wait. Analysts manually copy IPs into Qualys, launch ad-hoc scans, poll the UI, download PDFs, and reply back. Building a **Centralized Vulnerability Rescan & Validation Portal** eliminated that entire loop.

## The Architecture at a Glance

The portal decouples request intake from scanner credentials while preserving full auditability:

```http
POST /api/v1/rescans
Content-Type: application/json

{
  "ticket_id": "CHG0048192",
  "target_ips": ["10.24.18.41", "10.24.18.42"],
  "qids": [378912, 120415],
  "justification": "OpenSSL patched via monthly baseline window"
}
```

End-to-end lifecycle states:

1. **Submitted** — Owner supplies host IPs, QIDs/CVEs, and change reference.
2. **Approved** — Security analyst reviews scope and confirms the target belongs to an authorized scan range.
3. **Scan Triggered** — Worker service calls the Qualys VMDR API using a least-privilege service account and stores the returned `scan_ref`.
4. **Polling & Report Retrieval** — Background job checks scan state until `Finished`, fetches structured results, and extracts per-QID validation status (`FIXED` vs. `STILL_OPEN`).
5. **Closed & Audited** — Requester receives a single summary link with timestamped evidence.

> [!IMPORTANT]
> Never expose Qualys API credentials to client browsers or allow unapproved arbitrary IP ranges—validate every submitted target against approved CMDB/CIDR allowlists before invoking the scanner.

## Launching & Polling a Qualys Rescan in Python

Here is a clean pattern using standard `requests` with explicit timeouts, XML parsing, and status polling:

```python
import time
import xml.etree.ElementTree as ET
import requests

QUALYS_BASE = "https://qualysapi.qualys.com"

def launch_rescan(session: requests.Session, title: str, ips: list[str], option_id: str) -> str:
    url = f"{QUALYS_BASE}/api/2.0/fo/scan/"
    payload = {
        "action": "launch",
        "scan_title": title,
        "ip": ",".join(ips),
        "option_id": option_id,
        "priority": 1,
    }
    resp = session.post(url, data=payload, timeout=30)
    resp.raise_for_status()

    root = ET.fromstring(resp.text)
    for item in root.findall(".//ITEM"):
        if item.findtext("KEY") == "REFERENCE":
            return item.findtext("VALUE") or ""
    raise RuntimeError("Qualys response missing scan REFERENCE")

def wait_for_scan(session: requests.Session, scan_ref: str, poll_sec: int = 45) -> str:
    url = f"{QUALYS_BASE}/api/2.0/fo/scan/"
    terminal_states = {"Finished", "Canceled", "Error"}
    while True:
        resp = session.post(
            url,
            data={"action": "list", "scan_ref": scan_ref},
            timeout=30,
        )
        resp.raise_for_status()
        root = ET.fromstring(resp.text)
        state = root.findtext(".//STATUS/STATE", default="Unknown")
        if state in terminal_states:
            return state
        time.sleep(poll_sec)
```

## Operational Guardrails Worth Adding Early

| Guardrail | Why It Matters |
| :--- | :--- |
| **Scanner Appliance Routing** | Map target subnets to the closest Qualys Virtual Scanner Appliance to prevent cross-segment timeouts. |
| **Rate-Limit Backoff** | Respect Qualys API concurrency headers (`X-RateLimit-Remaining`) with exponential backoff on HTTP 429/409. |
| **Idempotency Keys** | Prevent duplicate scans when a user clicks Submit twice or a worker retries after a transient network drop. |
| **Structured Audit Log** | Store requester, approver, target IPs, scan reference, and final QID status for compliance audits. |

> [!WARNING]
> Launching dozens of overlapping targeted scans against a single virtual appliance degrades throughput for scheduled production scans. Always cap concurrent API-triggered rescans per scanner appliance.

## Impact

Replacing manual email handoffs with an API-driven portal cut wasted analyst hours, eliminated lost requests, shortened validation turnaround, and gave engineering teams live visibility into whether their patch actually fixed the vulnerability.
