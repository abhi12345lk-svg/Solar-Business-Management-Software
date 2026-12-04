# Solar ERP — Security Audit

- **Unauthenticated Access:** `/api/v1/leads`, `/api/v1/quotations/deal-accounts` → **401 Unauthorized**.
- **Deal Accounts RBAC:** `approve: true` → `SUPERADMIN: 200`, `SALES_EXECUTIVE: 403`, `ACCOUNTS_OFFICER: 403`.
- **PO Anti-Self-Approval:** Creator `admin@inssolar.com` → **403 Forbidden**; `ACCOUNTS_OFFICER` → **200 OK**.
- **Role Isolation:** `INSTALLER` blocked (`403`) on `/payments`, `/purchase-orders`, `/quotations/deal-accounts`; `SALES` blocked (`403`) on `/payments`, `/vendors`; `ACCOUNTS` blocked (`403`) on `/leads`.
- **Customer-Facing Quotation Confidentiality:** `GET /api/v1/quotations/:id/pdf` hides component unit rates and never exposes `dealNegotiation`.
- **Repository Cleanliness:** Zero `.env`, secrets, or credentials committed.
