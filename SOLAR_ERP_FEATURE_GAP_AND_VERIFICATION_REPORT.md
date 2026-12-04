# Solar ERP — Feature Gap & Verification Report

## 1. Working & Live-Verified Features
- **CRM → Project → Finance E2E:** `LEAD-2026-00004` → `6b110c37afbdae8e225f7c8c` → `SRV-2026-00001` → `QT-2026-00002` → `ORD-2026-00002` → `PRJ-2026-00002` → `INV-2026-00004` (`16310000` paise) → `REC-2026-00002` (`3262000` paise, reversed `REC-2026-00001` excluded).
- **Procurement & Inventory:** `PO-2026-00002` → `GRN-2026-00001/2` (`1510`) → `Issue STK-2026-00003` (`1505`) → `Returns STK-2026-00004..6` (`1506` usable, damaged/scrap excluded).
- **PM Surya Ghar & Documents:** 10-step portal sync (`200`), 32-col CSV Import (`400`/`403`/`200`) & Export, Installation Photo Report (`200`).
- **Automated Regression:** **568 / 568 PASS** across **55 / 55 files**.

## 2. Remaining Gaps / Blockers
- **Browser UI Automation:** **BLOCKED** (`DevToolsActivePort` missing in running Chrome profile) — manual 5-panel walkthrough required.
- **Dispatch 15–20 Product Master:** **BLOCKED** — awaiting client's final item list.
- **Needs Live Verification:** Live `STAGE_1 → STAGE_5` Project handover, standalone Customer Portal login/IDOR, live `POST /documents/:id/stamp`, and live Warranty claim / AMC activation.
