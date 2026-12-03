# Implementation Roadmap — NX Solar (INS / Rarebox)

- **Phase 1: Site Survey & Mobile Capture** — Live GPS coordinates (`navigator.geolocation` + offline/denied fallback) and demo text cleanup.
- **Phase 2: Optional Simplified Solar PV Design** — Capacity (kW) to panel/inverter estimator without reintroducing mandatory `solarDesignId`.
- **Phase 3: Quotation & WhatsApp Share** — Add WhatsApp share button and finalize GST formula once client confirms.
- **Phase 4: Accounts, Banks & 2-Tranche Loan Tracking** — Add HDFC/Indus/Cash bank options and Loan Application / Sanction / Tranche 1 & 2 (Date, Amount, UTR).
- **Phase 5: Dispatch & Item Master** — Add `driverPhone` to dispatch and import client's 15–20 dispatch items.
- **Phase 6: Unified Customer Document Folder** — Aggregate PAN, Aadhaar, Bill, GPS/Installation photos, merged photo PDF + serials, Stamp image on Agreement/PPA, and DCR PDF upload.
- **Phase 7: PM Surya Ghar 10-Step Tracker & 32-Column CSV/MIS** — Separate 10-step portal state machine, DISCOM fields (`Circle`, `Division`, `Sub Division`, `Return for correction remarks`), and CSV Import/Export (preserving UTRs as text).
- **Phase 8: Expenses & Final Regression** — Confirm expense categories and run full `@ins-solar/shared`, `@ins-solar/api`, and `@ins-solar/web` regression suites.
