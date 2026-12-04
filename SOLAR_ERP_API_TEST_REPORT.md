# Solar ERP — API Test Report

- `GET /api/v1/health/ready` → **200 OK** (`database: "connected"`)
- `POST /api/v1/auth/login` (`admin@inssolar.com`, `sales@inssolar.com`, `accounts@inssolar.com`, `installer@inssolar.com`) → **200 OK**
- `POST /api/v1/leads` → **201 Created** (`LEAD-2026-00004`); `POST /leads/:id/convert` → **200 OK** (idempotent)
- `POST /api/v1/quotations` → **201 Created** (`QT-2026-00002`, no `solarDesignId`); `GET /:id/pdf` → **200 OK** (rates hidden)
- `POST /api/v1/orders` → **201 Created** (`ORD-2026-00002`, `16310000` paise)
- `POST /api/v1/projects` → **201 Created** (`PRJ-2026-00002`); duplicate → **409 Conflict**
- `POST /api/v1/customer-invoices` → **201 Created** (`INV-2026-00004`, `16310000` paise)
- `POST /api/v1/payments` → **201 Created** (`REC-2026-00002`, `3262000` paise); `PATCH /:id/verify` → **200 OK**; `POST /:id/allocate` → **200 OK**
- `POST /api/v1/purchase-orders` → **201 Created** (`PO-2026-00002`); `POST /goods-receipts` → **201 Created** (`GRN-2026-00001/2`)
- `POST /api/v1/inventory/issue` → **201 Created** (`STK-2026-00003`); `POST /inventory/return` → **201 Created** (`STK-2026-00004..6`)
- `PATCH /api/v1/subsidies/:id/portal-sync` → **200 OK**; `POST /api/v1/subsidies/import-csv` → **200 OK** (preview) / **400** (bad headers) / **403** (Sales)
- `GET /api/v1/documents/installation-photo-report/:projectId` → **200 OK**
