# NX Solar (INS / Rarebox) — Master Business Workflow

## 1. End-to-End Connected Solar EPC Flow
```
Lead / Direct / Walk-in Customer
  └─► Canonical Customer (CUST-YYYY-NNNNN)
        ├─► Site Survey (SRV-YYYY-NNNNN, 8 photo categories, mobile capture)
        ├─► Optional Simplified Solar PV Design (kW-based sizing)
        └─► Quotation (QT-YYYY-NNNNN, item rates hidden from customer, separate GST, 3–60d validity)
              └─► Deal Accounts (Original Quote preserved; Final Deal approved by ADMIN/SUPERADMIN)
                    └─► Sales Order (ORD-YYYY-NNNNN, contractual value = Final Deal)
                          └─► Project (PRJ-YYYY-NNNNN, 5 Internal Stages & 7 Tabs)
                                ├─► Stage 1: Design & Approval
                                ├─► Stage 2: Material Dispatch (PO -> GRN -> Stock -> Issue/Dispatch)
                                ├─► Stage 3: Site Installation (Checklist + Photo Evidence + Serials)
                                ├─► Stage 4: DISCOM Net Meter
                                └─► Stage 5: Handover & COD (Pending Subsidy does not block COD)
                                      └─► Service / Warranty / AMC
```

## 2. Parallel External Workflow: PM Surya Ghar (10 Milestones)
Linked to the same `Customer` & `Project` without altering the 5 internal ERP stages:
1. Consumer Registration
2. Consumer Application
3. DISCOM Feasibility
4. Vendor Selection
5. Upload Agreement
6. Installation
7. Inspection
8. Project Commissioning
9. Subsidy Request
10. Subsidy Disbursal
