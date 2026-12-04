# Solar ERP — Final Manual Browser Acceptance Report

**Automated Browser Status:** **BLOCKED** (`chrome_devtools` `DevToolsActivePort` missing in running Chrome profile)
**Release Status:** **CONDITIONAL GO-LIVE** (pending manual 5-panel browser sign-off)

## 1. Server Verification
- **API (`http://localhost:4000/api/v1/health/ready`):** `200 OK` (`database: "connected"`)
- **Web (`http://localhost:5173/`):** `200 OK`

## 2. Five-Panel Manual Browser Checklist (Execute on `http://localhost:5173/`)

| Test ID | Panel / Role | Steps & Record IDs | Expected Result | Status |
|---|---|---|---|---|
| MAN-01 | **Admin** (`admin@inssolar.com`) | Log in; check sidebar order (`Leads → Customers → Site Surveys → Quotations → Orders`); open `/deal-accounts` and `/subsidies` (`6b100a34f519d03d9717f1f7`) | 10-step PM Surya Ghar timeline, DISCOM hierarchy, 2-tranche loan, and CSV Import/Export render cleanly | NOT TESTED |
| MAN-02 | **Sales** (`sales@inssolar.com`) | Open `/leads` (`LEAD-2026-00004`), `/surveys` (`SRV-2026-00001`), `/quotations` (`QT-2026-00002`), `/orders` (`ORD-2026-00002`) | GPS/camera capture works; quotation hides component rates; WhatsApp share encodes summary; Deal approval blocked (`403`) | NOT TESTED |
| MAN-03 | **Accounts** (`accounts@inssolar.com`) | Open `/customer-invoices` (`INV-2026-00004`), `/payments` (`REC-2026-00002`, `REC-2026-00001`), `/projects` (`PRJ-2026-00002` Costing tab) | Invoice = ₹1,63,100; Collected = ₹32,620; Outstanding = ₹1,30,480; Reversed payment excluded | NOT TESTED |
| MAN-04 | **Installer** (`installer@inssolar.com`) | Open assigned project `PRJ-2026-00002`; check 5 stages & 7 tabs; test Installation Checklist | Mandatory `requiresEvidence` gate blocks `PASSED` without photo; restricted finance routes return `403` | NOT TESTED |
| MAN-05 | **Customer Portal** | Log in as Customer; view own Project, Order, Invoice, Payment, Documents, Service (`CMP-2026-00001`); test foreign ID | Only own records visible; cross-customer IDOR rejected | NOT TESTED |

## 3. Production Configuration Checklist (No Secrets Exposed)
- [ ] **MongoDB Atlas:** TLS enabled, least-privilege DB user, automated snapshots + `mongodump`/`mongorestore` tested.
- [ ] **S3 Storage:** `STORAGE_PROVIDER=s3`, `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` set on API only (never in `VITE_*`).
- [ ] **HTTPS & Cookies:** `TRUST_PROXY=true`, `COOKIE_SECURE=true`, `COOKIE_SAME_SITE=lax`, `CORS_ORIGIN=https://<frontend-domain>`.
- [ ] **Secrets:** Strong 32+ char `SESSION_SECRET`, `MFA_ENCRYPTION_KEY`, `CSRF_SECRET`.
- [ ] **Monitoring:** Pino structured logs + health probe `/api/v1/health/ready`.
