# INS / Rarebox (NX Solar) ERP — Master Software Guide (Owner Edition)

## 1. Yeh Software Kya Karta Hai?
Yeh aapke poore Solar EPC business ko **Lead aane se lekar → Site Survey → Quotation → Deal Approval → Sales Order → Project Execution (5 Stages) → Procurement & Inventory → Billing/Payments → PM Surya Ghar Subsidy → Handover & Service/AMC** tak ek hi system mein jodne wala ERP software hai.

## 2. Software Ke 5 Panels (Kisne Kya Chalana Hai)
1. **Admin Panel (`admin@inssolar.com`):** Poore business ka control — Leads, Customers, Surveys, Quotations, Deal Accounts, Orders, Projects, Vendors, PO, GRN, Inventory, Invoices, Payments, Subsidies, Service, Employees, Teams, aur System Health.
2. **Sales Panel (`sales@inssolar.com`):** Leads add karna, Customer banana, Site Survey karwana, Quotation bhejna, aur Sales Order confirm karna. *(Accounts ya Deal Approval ka access nahi hota).*
3. **Accounts & Finance Panel (`accounts@inssolar.com`):** Deal Accounts dekhna, Customer Invoices banana, Payments & Receipts record/verify/reverse karna, Subsidies & 2-Tranche Loan track karna, Vendor Bills aur Expenses manage karna.
4. **Installer / Field Operations Panel (`installer@inssolar.com`):** Sirf apne assigned Projects dekhna, Installation Checklist bharna, Site Photos & Panel Serials upload karna. *(Payments, PO, ya Deal Approval ka access nahi hota).*
5. **Customer Portal:** Client apna login karke sirf apne Projects, Orders, Invoices, Payments, Documents aur Service Requests dekh sakta hai.

## 3. Architecture (Simple Bhasha Mein)
- **Frontend (`http://localhost:5173/`):** React + Vite web app jo aapke browser mein chalta hai.
- **Backend (`http://localhost:4000/`):** Express + TypeScript API server jo saare business rules, GST, stock, aur security checks chalata hai.
- **Database (MongoDB):** Saara data (Customers, Quotations, Orders, Projects, Stock, Payments) safe integer-paise format mein save hota hai.
