# SOLAR ERP — CLIENT CONFIRMATION REGISTER

**Status:** Awaiting Client Confirmation (Do Not Guess or Hardcode)

| # | Item | Current System Behavior | Pending Client Confirmation |
|---|---|---|---|
| 1 | **Bank Loan Payment Breakup (70% / 20% / remaining 10%)** | Internal workflow enforces approved 70:30 gates; loan tranches tracked separately in `SubsidyApplication.loanDetails` | Confirm exact 70% / 20% / 10% split and whether bank disbursement vs customer contribution differs |
| 2 | **Direct Customer Payment Format** | `HDFC Bank`, `IndusInd Bank`, `Cash`, `Other` supported in `PaymentsPage` | Share final direct-payment receipt/import format if bulk import is required |
| 3 | **Final Solar Product / Item List** | Centralized `InventoryItem` / Product Master ready | Provide final list of Panels, Inverters, Structures, Cables, BOS |
| 4 | **Final Product Attributes & Categories** | Supports Brand, Model, Unit, SKU, Capacity/Wp | Confirm mandatory attributes (e.g. Wp rating, classification) |
| 5 | **GST Rate & Calculation Basis (8.9% mentioned)** | Configurable `taxProfile` / `gstRateBasisPoints` (no hardcoded 8.9%) | Confirm whether 8.9% composite rate (70%@5% + 30%@18%) applies universally or per-item |
| 6 | **Tax-Inclusive vs Tax-Exclusive 70:30** | Calculated from authoritative `SalesOrder.netTotalPaise` | Confirm if 70:30 is always on `netTotalPaise` (GST-inclusive) |
| 7 | **Subsidy Application & Claim Responsibility** | 10-step PM Surya Ghar tracker + 32-col CSV import ready | Confirm whether EPC vendor or customer/agency files claim |
| 8 | **Vendor Information & Supplied Product List** | Centralized `Vendor` master linked to PO, GRN, Bills | Provide final vendor master list |
| 9 | **Official Document, Invoice & Agreement Formats** | Standard PDF/print templates active | Share any statutory/branded template changes |
