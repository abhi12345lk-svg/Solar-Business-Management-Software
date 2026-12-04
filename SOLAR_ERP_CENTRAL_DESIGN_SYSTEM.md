# Solar ERP — Central Design System (`apps/web/src/index.css`)

- **Shell Container:** `AppLayout.tsx` `<main className="flex-1 p-3 sm:p-5 lg:p-6 w-full max-w-7xl mx-auto min-w-0 overflow-x-hidden">`.
- **Theme Tokens:** `--background`, `--foreground`, `--card`, `--muted`, `--border`, `--primary` (`solar-*`), `--destructive`.
- **Standardized Classes (`index.css`):**
  - `.erp-page-header`: Consistent flex responsive header + action alignment.
  - `.erp-card` & `.erp-card-header`: Unified `bg-card border border-border/80 rounded-xl shadow-xs`.
  - `.erp-table-container`: Responsive horizontal scroll wrapper (`-webkit-overflow-scrolling: touch`).
  - Global `table`: `border-collapse`, `font-variant-numeric: tabular-nums`, aligned `thead th` (`whitespace-nowrap`), `tbody td` (`align-middle`), and right-aligned currency/numeric cells.
  - `.erp-modal-overlay` & `.erp-modal-box`: Unified centered modal frame with `max-h-[92vh]`.
