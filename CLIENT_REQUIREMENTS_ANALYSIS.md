# NX Solar (INS / Rarebox) — Client Requirements & Gap Analysis

> **Note:** Yeh document client meeting transcript ke analysis par based hai. Abhi koi code change nahi kiya gaya hai.

---

## 1. Already Done / Aligned in Current ERP
- **Customer & Lead Flow:** Lead conversion + Direct Customer + Walk-in Customer, ek hi canonical Customer ID.
- **Site Survey:** Roof type, area, sanctioned load, phase, aur 8 photo categories.
- **Quotation & Deal Accounts:**
  - Original Quotation Amount aur Negotiated Final Deal Amount alag-alag stored hain (`Deal Accounts` module).
  - Direct Package Price / round-figure entry supported hai.
- **Procurement & Inventory:**
  - Vendor, PO, Partial/Full GRN (stock sirf accepted GRN se badhta hai), project-wise issue, aur reusable/damaged/scrap returns.
- **Finance & Expenses:**
  - Customer Invoices, Payments (with reversal), Vendor Bills, Expenses, aur Project Costing.

---

## 2. Client Requirements Jo Update / Add Karni Hain

### A. Site Survey & Mobile Capture
- **Live GPS Location + Mobile Photo Capture:** Site survey par mobile se directly photo capture aur GPS coordinates photo ke saath attach hone chahiye.
- **Auto-orientation / Demo cleanup:** Temporary demo text (e.g. `13 feet cover`) hatana hai; orientation/direction auto-calculate ya clean default rakhna hai.

### B. Solar PV Design (Simplified)
- Client chahta hai ki **Solar PV Design** rahe, lekin sirf **capacity (kW)** dalne par panels/inverter/material ka simple estimate aaye — complicated DC/AC ratio ya extra engineering fields hata diye jayein.

### C. Quotations & Pricing
- **Hide Component-wise Rates from Customer:** Customer-facing quotation mein item/scope descriptions dikhein (material, installation, freight, commissioning, net metering), lekin har item ka alag rate hide rahe — sirf **Final Package Amount + Separate GST line** dikhe.
- **Validity Options:** Selectable options (`3, 5, 10, 15, 20` din; up to `60` days).
- **WhatsApp Share Button:** Quotation review karke seedha WhatsApp par bhejne ka option.
- **Internal Deal Amount Hide:** Customer-facing quotation mein internal deal amount nahi dikhna chahiye.

### D. Accounts, Banks & Payment Milestones
- **Bank Accounts in Payment Method:** `HDFC Bank`, `Indus Bank`, `Cash`, aur employee/other transfer option; UPI/Cheque details `Remarks` mein.
- **Stage-wise Gate:** Design Approval → Advance Payment → Material Dispatch → Installation → Final Payment → Net Metering & Handover (100% payment ke bina advance par kaam start ho sake).

### E. Dispatch & Inventory Master
- **15–20 Actual Dispatch Items:** Client ki list ke hisaab se Dispatch/Product master update karna.
- **Driver Number & Separate Dispatch/Review:** Dispatch mein driver number field aur duplicate/combined review option hatana.

### F. Documents, Agreements & PM Surya Ghar Portal
- **Customer Folder (One Place):** PAN, Aadhaar, Electricity Bill, GPS/Site photos, Inverter photo, Consumer-with-photo, Installation photos.
- **Merged Installation Photo Report + Panel Serials:** Multiple installation photos ek ke neeche ek merge hokar report bane, saath mein installed panel count & serial numbers.
- **Stamp Image on Agreement & PPA:** Solar Agreement aur PPA ke 1st page par stamp paper image attach/print ho.
- **DCR PDF Upload Only:** DCR software mein generate nahi karna, sirf external PDF upload/store karna hai.
- **Side Photo:** Installation stage aur Customer Document folder dono jagah available ho.
- **PM Surya Ghar Mapping:** Consumer Number, BP Number, Residential/Commercial category, Feasibility, Vendor, Agreement, Installation steps.

---

## 3. Pending Confirmations (Client se Lene Hain)
1. **GST Formula:** Exact percentage/split (70:30 ya alternative) jo client share karega.
2. **Quotation Validity:** Final dropdown options (`3, 5, 10, 15, 20...`) aur default value.
3. **Approved Quotation Scope Descriptions:** Customer ko dikhne wali final item/service list.
4. **Payment Milestones & "Aadhaar" Channel:** Exact instalment schedule aur transcript mein unclear "Aadhaar" payment option ka matlab.
5. **Final Post-Installation Sequence:** Documentation, Final Payment, aur Net Metering ka exact order.
6. **Master Lists:** Dispatch ke 15–20 items, opening stock, SLD/SMD document names, aur Expense categories.
7. **Sample Customer File & PM Surya Ghar Format:** Anonymized sample folder aur portal table format.

---

## 4. PM Surya Ghar Portal & CSV Master Data Mapping (Client Screenshot + CSV)

Client ne **PM Surya Ghar Portal** ka live screenshot aur **32-column CSV/Excel format** share kiya hai. Isko hamare existing ERP ke saath logically is tarah map kiya jayega:

### A. 10-Step PM Surya Ghar Tracker (Subsidy / Net-Metering Tab mein)
Screenshot ke hisaab se exact 10 portal milestones:
1. `Registration` (Consumer)
2. `Application` (Consumer)
3. `Feasibility` (DISCOM)
4. `Vendor Selection` (Consumer)
5. `Upload Agreement` (Vendor)
6. `Installation` (Vendor)
7. `Inspection` (DISCOM)
8. `Project Commissioning` (DISCOM)
9. `Subsidy Request` (Consumer)
10. `Subsidy Disbursal` (REC)

### B. Portal & CSV Fields Mapping
- **Consumer & DISCOM Info:** `Application Number` (e.g., `NP-CGSPD25-8357490`), `Consumer Number`, `Discom Name` (`CSPDCL`), `Circle`, `Division`, `Sub Division`, `District`, `State`, `Pin Code`.
- **Capacity & Subsidy:** `Proposed PV Capacity (kWp)`, `Approved capacity (kWp)`, `Installed PV Capacity (kWp)`, `Subsidy Amount (Rs)`, `Return for correction remarks` (e.g., *"7 digit lat, long.. DCR certificate not uploaded"*).
- **Loan Tracking (2 Tranches):** `Loan Taken (Yes/No)`, `Loan Application Date`, `Loan Applied at Bank`, `Loan Status (Pending/Sanctioned/Rejected)`, `Loan Sanctioned Date`, `1st Tranche Date / Amount / UTR`, `2nd Tranche Date / Amount / UTR`.
- **Equipment & Dates:** `PV Module Make`, `Module Capacity (Wp)`, `Module Quantity`, `Inverter Capacity (kW)`, `Inverter Make`, `Vendor Selection Date`, `Vendor Consent Date`, `Solar Plant Installation Date`, `Inspection Date`, `Subsidy Redeem Date`.
- **CSV Import / Export:** Client ke is exact 32-column CSV format ko **Import** aur **MIS Export** karne ka option diya ja sakta hai.
