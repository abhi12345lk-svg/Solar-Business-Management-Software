# Solar ERP — Pre-Production Validation & Go-Live Readiness

**Status:** **CONDITIONAL GO-LIVE**

## 1. Completed Live & Automated Verification
- **Automated Regression:** **568 / 568 PASS** across **55 / 55 files** (`@ins-solar/shared`: 135/135, `@ins-solar/web`: 51/51, `@ins-solar/api`: 382/382; `tsc` builds exit code `0`).
- **Live API & MongoDB E2E:** **13 / 15** module rows **PASS** (`LEAD-2026-00004` → `6b110c37afbdae8e225f7c8c` → `SRV-2026-00001` → `QT-2026-00002` → Deal `16310000` → `ORD-2026-00002` → `PRJ-2026-00002` → `INV-2026-00004` → `REC-2026-00002`, `PO-2026-00002` → `GRN-2026-00001/2` → `STK-2026-00003..6`, `6b100a34f519d03d9717f1f7` PM Surya Ghar + 32-col CSV, `installation-photo-report`, `CMP-2026-00001`).

## 2. Browser Walkthrough & Remaining Untested Live Workflows
- **Browser UI (`http://localhost:5173/`):** **BLOCKED** for automation (`DevToolsActivePort` missing in running Chrome profile). Manual 5-panel walkthrough required for Admin, Sales, Accounts, Installer, and Customer Portal.
- **Not Tested Live (Covered by API Integration Tests):** `STAGE_1 → STAGE_5` Project handover progression, standalone Customer Portal login/IDOR live calls, live `POST /api/v1/documents/:id/stamp` mutation, and live Warranty claim / AMC activation mutations.

## 3. Production Configuration Readiness (Env Var Names Only)
- **API:** `NODE_ENV=production`, `PORT`, `MONGODB_URI`, `CORS_ORIGIN`, `TRUST_PROXY=true`, `COOKIE_SECURE=true`, `COOKIE_SAME_SITE=lax`, `SESSION_SECRET` (32+ chars), `MFA_ENCRYPTION_KEY` (32+ chars), `CSRF_SECRET` (32+ chars), `STORAGE_PROVIDER=s3`, `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`.
- **Web:** `VITE_API_BASE_URL` (no secrets in frontend bundle).
- **Database:** MongoDB Atlas with TLS, least-privilege user, automated snapshots, and `mongodump`/`mongorestore` backup plan.

## 4. Client Dependencies (`CLIENT_CONFIRMATION_CHECKLIST.md`)
- **BLOCKED:** Dispatch 15–20 product master list (awaiting client).
- **Pending Confirmation:** Exact GST formula / 70:30 split, Agreement/PPA official templates, and final expense categories.

## 5. Final Recommendation
- **CONDITIONAL GO-LIVE:** Safe for backend/API & core commercial/finance/inventory operations; complete the manual 5-panel browser walkthrough on `http://localhost:5173/` and configure production `.env` before full customer rollout.
