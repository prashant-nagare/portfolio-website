---
title: Writeup Template: Vulnerability Research & Bug Bounty Disclosure Format
date: 2026-08-05
category: Writeup Template
tags: [Bug Bounty, Pentesting, AppSec, Template, Methodology]
severity: INFO
summary: A clean, reusable Markdown structure for publishing future CTF walkthroughs, AppSec labs, and responsibly disclosed bug bounty writeups.
featured: true
---

This post serves two purposes: it demonstrates the blog's Markdown reader capabilities (tables, callouts, syntax-highlighted HTTP requests, and diffs), and it gives me a ready-to-clone template in `posts/` for publishing new **Bug Bounty**, **CTF**, and **AppSec** writeups in minutes.

## Executive Summary

- **Target / Lab:** Redacted Production Program (or Lab / CTF Name)
- **Vulnerability Class:** e.g., Broken Object Level Authorization (IDOR / BOLA)
- **Severity:** `HIGH` (CVSS 3.1 vector example: `AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:L/A:N`)
- **Impact:** One-sentence summary explaining what an attacker can realistically achieve.

> [!WARNING]
> Only publish details after a finding is patched and public disclosure is explicitly authorized by the program policy. Always redact tokens, cookies, internal hostnames, and customer data.

## Reproduction Request

```http
GET /api/v2/reports/90421/export HTTP/1.1
Host: app.example.com
Authorization: Bearer <USER_A_REDACTED_JWT>
Accept: application/json
```

Compare expected behavior (`403 Forbidden`) against vulnerable behavior (`200 OK` returning another tenant's report metadata).

## Root Cause Analysis

Document the exact engineering failure in plain language:

- Endpoint verified **authentication** (valid session token) but skipped **authorization** (verifying `report.tenant_id == current_user.tenant_id`).
- Sequential numeric identifiers (`90421`, `90422`) made enumeration trivial.

## Remediation Pattern

```python
# Vulnerable: lookup solely by caller-supplied ID
def get_report(report_id: int, current_user):
    return db.query(Report).filter(Report.id == report_id).first()

# Fixed: scope query to the authenticated user's tenant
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
        raise PermissionError("Report not found or access denied")
    return report
```

## Disclosure Timeline

| Date | Milestone |
| :--- | :--- |
| `YYYY-MM-DD` | Initial discovery and minimal PoC recorded |
| `YYYY-MM-DD` | Report submitted via responsible disclosure / Bug Bounty portal |
| `YYYY-MM-DD` | Triaged and confirmed by security engineering team |
| `YYYY-MM-DD` | Patch deployed and re-verified |
| `YYYY-MM-DD` | Public writeup released |

> [!TIP]
> To publish a new article on this site, copy this `.md` file inside `posts/`, update the YAML frontmatter, run `python3 scripts/build-posts.py`, and push to Netlify.
