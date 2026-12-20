---
title: Hunting BOLA & Broken Access Control in Modern Web APIs: A Practical Methodology
date: 2026-10-12
category: Penetration Testing
tags: [Bug Bounty, Pentesting, API Security, OWASP, BOLA]
severity: HIGH
summary: A repeatable manual testing workflow for identifying Broken Object Level Authorization (IDOR/BOLA) across REST and GraphQL APIs during penetration tests and bug bounty assessments.
featured: true
---

Automated scanners catch missing headers and known CVEs in seconds. They almost never catch **authorization flaws**. Broken Object Level Authorization (**BOLA / IDOR**) consistently ranks at the top of the **OWASP API Security Top 10** because it lives inside business logic—an endpoint authenticates the caller, then forgets to verify that the caller owns the requested object.

This methodology outlines the manual workflow I follow during web and API penetration tests and responsible bug bounty research.

## 1. Build a Two-Account Authorization Matrix

Never test access control with a single session. Provision at least two accounts inside the target scope:

- **Account A (Attacker / Lower-Privilege):** Standard user role, separate organization or tenant.
- **Account B (Victim / Higher-Privilege):** Owns target records, exports, team members, or billing resources.

Map every state-changing and data-returning request across both sessions in **Burp Suite** so you can replay requests cleanly with swapped tokens or cookies.

> [!NOTE]
> Test horizontal access (**Tenant A → Tenant B**) and vertical access (**Member → Admin**) separately. Applications often guard admin endpoints while missing tenant checks on read, export, or bulk endpoints.

## 2. High-Signal Endpoints to Prioritize

| Endpoint Pattern | Common Failure Mode | Verification Check |
| :--- | :--- | :--- |
| `GET /api/v2/reports/{id}/export` | Checks session validity but skips ownership check | Replay Account B's `id` with Account A's token |
| `POST /api/v1/users/bulk-fetch` | Validates single-object routes but skips batch array IDs | Include a victim object ID inside a valid array |
| `PATCH /api/v1/projects/{id}` | Accepts client-supplied `owner_id` or `tenant_id` | Test mass assignment alongside object ID swap |
| `GET /api/v1/files?key=...` | Trusts signed or predictable object keys across tenants | Swap file key or document UUID from Account B |

## 3. Baseline Replay Example

Capture a legitimate request from Account B and replay it with Account A's authentication header:

```http
GET /api/v2/reports/90421/export HTTP/1.1
Host: api.target.example
Authorization: Bearer <ACCOUNT_A_TOKEN>
Accept: application/json
```

Confirm whether the application returns `403 Forbidden` / `404 Not Found` (properly scoped) or `200 OK` with Account B's record data (confirmed BOLA).

> [!IMPORTANT]
> Only test authorized assets explicitly in scope, use non-destructive proof-of-concept records you control, and stop immediately once unauthorized read/write impact is verified.

## 4. Beyond Sequential Integers

Modern APIs frequently use UUIDs, which stop blind enumeration but do **not** fix broken authorization. Look for places where another user's UUID leaks legitimately—shared links, audit logs, notification payloads, invite previews, or secondary GraphQL queries—and test whether the backend enforces ownership regardless of ID predictability.

## 5. Secure Server-Side Fix Pattern

Authorization must be enforced inside every data-access query using the authenticated principal from the server session—never from client-supplied headers or request body fields:

```python
# Insecure: fetches purely by caller-supplied object ID
def get_report(report_id: int, current_user):
    return db.query(Report).filter(Report.id == report_id).first()

# Secure: scopes every lookup to the authenticated user's tenant
def get_report_secure(report_id: int, current_user):
    report = (
        db.query(Report)
        .filter(
            Report.id == report_id,
            Report.tenant_id == current_user.tenant_id,
        )
        .first()
    )
    if report is None:
        raise PermissionError("Resource not found or access denied")
    return report
```

> [!TIP]
> Add negative authorization integration tests (User A requesting User B's object ID must return `403` or `404`) for every sensitive route so future refactors never reintroduce BOLA regressions.

## Key Takeaway

High-impact web and API findings rarely come from throwing louder payloads at a login form. They come from understanding how the application models **identity, tenants, and object ownership**—then methodically testing every edge case where those assumptions drift apart.
