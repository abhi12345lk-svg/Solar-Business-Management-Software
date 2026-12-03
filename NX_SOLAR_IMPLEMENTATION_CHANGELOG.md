# NX Solar — Implementation Changelog

## Baseline (Verified)
- **Automated Tests:** 568 / 568 passed across 55 / 55 files (`@ins-solar/api` 382/382, `@ins-solar/shared` 135/135, `@ins-solar/web` 51/51; `tsc` build exit code `0`).
- **Live E2E Verified:** `LEAD-2026-00004` → `Customer 6b110c37afbdae8e225f7c8c` → `SRV-2026-00001` → `QT-2026-00002` → `Deal Approved (16310000)` → `ORD-2026-00002` → `PRJ-2026-00002` → `INV-2026-00004` → `REC-2026-00002` (`REC-2026-00001` reversed/excluded), `PO-2026-00002` → `GRN-2026-00001/00002` → `Issue STK-2026-00003` → `Returns STK-2026-00004/5/6`.

## Phase 1–5 Client Requirements Implemented
1. **Customer-Facing Quotation (`proposalCompilerService.ts`):** Hidden component-wise unit rates/totals; shows Component Description, Qty, Scope ("Included"), Subtotal, Separate GST, and Final Package Total. (`@ins-solar/api` build PASS).
2. **Quotation Validity (`QuotationsPage.tsx`):** Added `3, 5, 10, 15, 20, 30, 60 Days` options. (`@ins-solar/web` 51/51 PASS).
3. **Site Survey Mobile Camera (`SurveysPage.tsx`):** Added `capture="environment"` on photo upload input. (`@ins-solar/web` 51/51 PASS).
4. **PM Surya Ghar 32-Column MIS Export (`SubsidyPage.tsx`):** Added `MIS Export (CSV)` button exporting the exact 32-column client CSV format. (`@ins-solar/web` 51/51 PASS).
