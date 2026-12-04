# Solar ERP — Panel-Wise Owner User Manual

## 1. Sales & CRM Flow (`/leads` → `/customers` → `/surveys` → `/quotations` → `/orders`)
1. **Leads (`/leads`):** `+ New Lead` dabayein → Client ka naam, phone, capacity (kWp) aur address daalein → Follow-up karein → Qualify hone par **Convert to Customer** dabayein (ek hi permanent `CUST-YYYY-NNNNN` banega).
2. **Customers (`/customers`):** Direct customer bhi bana sakte hain; har customer ka ek hi canonical record rehta hai.
3. **Site Surveys (`/surveys`):** Customer select karke Survey banayein (Roof Type, Area sq.ft, Sanctioned Load, Phase) → Mobile se **📍 Capture Live GPS** aur 8 categories mein site photos upload karein → Status **COMPLETED** karein.
4. **Quotations (`/quotations`):** Survey se ya direct Customer/Walk-in ke liye Quotation banayein (Solar PV Design mandatory nahi hai). Direct Package Price daal sakte hain, validity (`3–60` days) chunein, aur **WhatsApp** button se client ko summary bhejein. Customer-facing PDF mein item-wise rates automatically hidden rehte hain.
5. **Deal Accounts (`/deal-accounts`):** Agar client discount maange, toh **Negotiated Discount** aur **Additional Charges** daalein. Original Quotation (`₹1,71,100`) safe rahega aur `ADMIN`/`SUPERADMIN` **Approve Final Deal** (`₹1,63,100`) karega.
6. **Orders (`/orders`):** Quotation `ACCEPTED` hone par **Create Order** dabayein — Sales Order approved Final Deal Amount par banega.

## 2. Project Execution (`/projects` — 5 Stages & 7 Tabs)
Har Project 5 fixed stages mein chalta hai: `1. Design & Approval` → `2. Material Dispatch` → `3. Site Installation` → `4. DISCOM Net Meter` → `5. Handover & COD`.
Andar 7 tabs hain: `Overview`, `Material Dispatch`, `Installation Checklist`, `Site Photos & Barcodes`, `Net-Metering`, `Subsidy`, aur `Project Costing`.

## 3. Procurement & Inventory (`/vendors` → `/purchase-orders` → `/goods-receipts` → `/inventory`)
1. Vendor add karein → Purchase Order banayein → Submit karein → Doosra authorized user (`Accounts` / `Admin`) approve karega (PO approve karne se stock nahi badhta).
2. Maal aane par **GRN** (Partial ya Full) banayein — sirf accepted quantity se stock badhta hai.
3. Project ke liye material **Issue** karein, aur wapas aane par **Return** (`REUSABLE`, `DAMAGED`, `SCRAP`) alag record karein.

## 4. Finance & PM Surya Ghar (`/customer-invoices`, `/payments`, `/subsidies`)
1. **Customer Invoices:** Order ke Final Deal Amount par GST Tax Invoice banayein.
2. **Payments:** Payment record karein → Verify karein → Order par Allocate karein. Reversed payment collections mein count nahi hoti.
3. **PM Surya Ghar (`/subsidies`):** 10-step portal timeline, DISCOM hierarchy (`Circle`, `Division`, `Sub Division`), 2-Tranche Loan UTR, **Import CSV (32-Col)** aur **MIS Export (CSV)** use karein.
