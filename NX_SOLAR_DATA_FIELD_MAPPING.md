# NX Solar — Source-to-Database-to-UI Data Field Mapping

| Client Source Field (CSV / Portal / Meeting) | ERP Collection / Model | Backend API Endpoint | Frontend Page / Component | Status |
|---|---|---|---|---|
| Consumer Name, Mobile, Email, Address | `Customer` | `/api/v1/customers` | `CustomersPage.tsx` | IMPLEMENTED |
| Proposed PV Capacity (kWp) | `SiteSurvey` / `Quotation` / `Project` | `/api/v1/quotations`, `/api/v1/projects` | `QuotationsPage.tsx`, `ProjectsPage.tsx` | IMPLEMENTED |
| Original Quote vs Final Deal Amount | `Quotation.dealNegotiation`, `SalesOrder` | `/api/v1/quotations/deal-accounts` | `DealAccountsPage.tsx` | IMPLEMENTED |
| Customer Quotation (Hide Item Rates) | `Quotation` | `/api/v1/quotations/:id/pdf` | `ProposalCompilerService` | IMPLEMENTED |
| Quotation Validity (3, 5, 10, 15, 20, 30, 60d) | `Quotation.validUntil` | `/api/v1/quotations` | `QuotationsPage.tsx` | IMPLEMENTED |
| 32-Column MIS CSV Export | `SubsidyApplication` + `Customer` | `/api/v1/subsidies` | `SubsidyPage.tsx` | IMPLEMENTED |
| 10 PM Surya Ghar Milestones & DISCOM Fields | `SubsidyApplication` (extend) | `/api/v1/subsidies` | `SubsidyPage.tsx` | PENDING |
| Loan Taken, Bank, Sanction, Tranche 1 & 2 UTR | `LoanDisbursement` / `SubsidyApplication` | `/api/v1/payments` / `/subsidies` | `PaymentsPage.tsx` / `SubsidyPage.tsx` | PENDING |
| Live GPS Coordinates on Survey Photos | `SiteSurvey.photos[]` | `/api/v1/surveys/:id/photos` | `SurveysPage.tsx` | PENDING (Camera added) |
| Unified Customer Document Folder + Stamp + DCR | `Document` | `/api/v1/documents` | `DocumentsPage.tsx` | PENDING |
