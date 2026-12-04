# Solar ERP — Project-Wide UI/UX Audit

## Scope Audited
- **5 Panels:** Admin, Sales, Accounts & Finance, Installer / Field Operations, Customer Portal.
- **48 Page Files & All Registered Routes in `apps/web/src/App.tsx`.**

## Key Alignment Findings
1. **Shared Table Styling:** Tables needed global `border-collapse`, `font-variant-numeric: tabular-nums`, vertical middle alignment, `whitespace-nowrap` on `thead th` and `td.text-right` across all modules.
2. **Quotation Table Actions & Columns:** Action buttons (`Create Order` / `Record Decision` / `View Details` + `WhatsApp`) wrapped unevenly and `Quotation Code` / `Customer` / `Topology` lacked consistent `min-w` / `whitespace-nowrap`.
3. **Deal Accounts Theme Consistency:** `DealAccountsPage.tsx` used hardcoded `slate-200`/`bg-white` classes instead of centralized `.erp-card`, `.erp-table-container`, `bg-card`, `text-foreground`, `border-border` tokens.
4. **Sidebar & Dashboard Card Ordering:** `AdminDashboard.tsx` and `AppLayout.tsx` aligned to `Leads → Customers → Site Surveys → Quotations → Sales Orders`.
