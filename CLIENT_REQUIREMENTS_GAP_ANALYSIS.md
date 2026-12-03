# NX Solar (INS / Rarebox) — Client Requirements Gap Analysis

**Mode:** Analysis Only (No source code, database schemas, or records modified)

## 1. Executive Summary
- **Total Requirements Audited:** 28
- **ALREADY IMPLEMENTED:** 9
- **PARTIALLY IMPLEMENTED:** 8
- **MISSING:** 7
- **BUG / DEFECT:** 0 (3 prior defects already fixed in baseline)
- **CLIENT CONFIRMATION REQUIRED:** 4
- **NOT VERIFIABLE:** 0

## 2. Existing ERP Architecture Summary
- **Monorepo:** npm workspaces (`@ins-solar/shared`, `@ins-solar/api`, `@ins-solar/web`).
- **Backend:** Express 5 + TypeScript + Mongoose 8 + `express-session` (`connect-mongo`) + integer-paise financial models.
- **Frontend:** React + Vite SPA (`http://localhost:5173/`).
- **Project Workflow:** 5 internal stages (`Design & Approval`, `Material Dispatch`, `Site Installation`, `DISCOM Net Meter`, `Handover & COD`) and 7 tabs (`Overview`, `Material Dispatch`, `Installation Checklist`, `Site Photos & Barcodes`, `Net-Metering`, `Subsidy`, `Project Costing`).

## 3. Critical Architectural Alignment & Conflicts
1. **Solar PV Design:** Current ERP removed mandatory `solarDesignId` from Quotations. **Recommendation:** Keep `solarDesignId` optional so simplified kW-based sizing can be used without blocking Quotation → Order.
2. **PM Surya Ghar 10 Milestones vs 5 Internal Stages:** Keep the 10 external PM Surya Ghar portal milestones as a **separate linked state machine** inside Subsidy/Net-Metering rather than altering the 5 internal ERP stages.
3. **PM Surya Ghar API:** No official government API credentials exist; use controlled manual status updates + 32-column CSV Import/MIS Export with UTR scientific-notation protection.

## 4. Key Gaps by Module
- **Survey:** Mobile camera `capture="environment"` is added, but live GPS coordinate capture (`navigator.geolocation`) + photo metadata storage + demo text cleanup (`13 feet cover`) are still needed.
- **Quotation:** Customer-facing HTML now hides item rates and validity (`3–60` days) is added; **WhatsApp Share** button and explicit **GST formula confirmation** are pending.
- **Accounts & Loans:** `HDFC Bank`, `Indus Bank`, `Cash` options and **2-Tranche Bank Loan** tracking (Application, Sanction, Tranche 1 & 2 Date/Amount/UTR) are missing.
- **Documents:** Unified Customer Folder, vertical merged installation photo PDF + panel serials, Stamp image on Agreement/PPA 1st page, and upload-only DCR PDF need implementation.
- **PM Surya Ghar:** 10-step portal tracker, DISCOM hierarchy (`Circle`, `Division`, `Sub Division`, `Return for correction remarks`), and 32-column CSV Import/MIS Export are missing.
