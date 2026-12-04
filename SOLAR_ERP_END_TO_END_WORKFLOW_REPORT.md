# Solar ERP — End-to-End Workflow Report

1. **Lead → Customer:** `LEAD-2026-00004` (`6b110c20afbdae8e225f7c7b`) → `6b110c37afbdae8e225f7c8c` (idempotent, delete-protected `422`).
2. **Site Survey:** `SRV-2026-00001` (`6b100a35f519d03d9717f215`, `COMPLETED`, 8 photo categories + live GPS/camera).
3. **Quotation → Deal Accounts:** `QT-2026-00002` (`6b110d60afbdae8e225f7cce`, `17110000` paise) → Deal Approved (`16310000` paise).
4. **Sales Order → Project:** `ORD-2026-00002` (`6b110dfcafbdae8e225f7d05`, `16310000` paise) → `PRJ-2026-00002` (`6b110ff0c000085d8744f005`, `STAGE_1_DESIGN_APPROVAL`).
5. **Procurement → Inventory:** `PO-2026-00002` → `GRN-2026-00001` (`+4`) & `GRN-2026-00002` (`+6`) → `1510` → Issue (`-5`, `1505`) → Reusable Return (`+1`, `1506`), Damaged/Scrap excluded.
6. **Invoice → Payment → Costing:** `INV-2026-00004` (`16310000`) → `REC-2026-00002` (`3262000`, `VERIFIED`, `ALLOCATED`; `REC-2026-00001` `REVERSED` excluded) → `outstandingReceivablesPaise: 13048000`.
7. **PM Surya Ghar & Service:** `6b100a34f519d03d9717f1f7` (10 milestones + 2 loan tranches synced), `CMP-2026-00001` created.
