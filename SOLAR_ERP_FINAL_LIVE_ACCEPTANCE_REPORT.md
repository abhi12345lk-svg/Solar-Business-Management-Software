# SOLAR ERP — FINAL LIVE ACCEPTANCE REPORT

**Date:** 2026-12-07  
**Final Verdict:** **CONDITIONALLY ACCEPTED**

---

## 1. Environment & Infrastructure Status
- **Isolated Local MongoDB Replica Set (`ins_solar_test`):** **BLOCKED** — Port `127.0.0.1:27017` is not listening in this environment (`TcpTestSucceeded: False`), and `mongodb-memory-server` is not installed in `apps/api/package.json`. Production Atlas (`ins_solar`) was **not** used for destructive testing.
- **Live Browser Automation (Chrome DevTools):** **BLOCKED** — `DevToolsActivePort` is unavailable in this environment.

---

## 2. Automated Verification Results (Executed & Passing)
- `npx --workspace=@ins-solar/api tsc --noEmit` → **PASS** (exit 0)
- `npx --workspace=@ins-solar/web tsc --noEmit` → **PASS** (exit 0)
- `npm test --workspace=@ins-solar/web` → **PASS** (13 test files, 51/51 tests passed)
- `npx --workspace=@ins-solar/web vite build` → **PASS** (built in 7.27s)
- `npx --workspace=@ins-solar/api vitest run src/__tests__/phase8a.test.ts` → **PASS** (20/20 tests passed)

---

## 3. 8-Stage Workflow Live Acceptance Matrix

| # | Stage | Code & Unit Tests | Live DB (`ins_solar_test`) | Live Browser UI |
|---|---|---|---|---|
| 1 | Design & Approval | **PASS** | **BLOCKED** | **BLOCKED** |
| 2 | 1st Payment (70% Advance) | **PASS** | **BLOCKED** | **BLOCKED** |
| 3 | Material Dispatch | **PASS** | **BLOCKED** | **BLOCKED** |
| 4 | Site Installation | **PASS** | **BLOCKED** | **BLOCKED** |
| 5 | Documents | **PASS** | **BLOCKED** | **BLOCKED** |
| 6 | Net Metering | **PASS** | **BLOCKED** | **BLOCKED** |
| 7 | Final Payment (30%) | **PASS** | **BLOCKED** | **BLOCKED** |
| 8 | Handover & Subsidy | **PASS** | **BLOCKED** | **BLOCKED** |

---

## 4. Conclusion
- **Code, TypeScript, Unit Tests, and Production Build:** **PASS**
- **Live MongoDB Replica-Set & Browser E2E Acceptance:** **BLOCKED** by environment infrastructure (no local MongoDB replica set or Chrome DevTools session).
- **Verdict:** **CONDITIONALLY ACCEPTED**

---

## 5. Developer-Machine Manual Acceptance Checklist
1. Start isolated MongoDB 7 replica set (`ins_solar_test`):
   ```powershell
   docker run -d --name ins-solar-test-mongo -p 27017:27017 mongo:7 --replSet rs0
   docker exec -it ins-solar-test-mongo mongosh --eval "rs.initiate()"
   $env:MONGODB_URI="mongodb://127.0.0.1:27017/ins_solar_test?replicaSet=rs0"
   ```
2. Run isolated DB audit tests: `npx --workspace=@ins-solar/api vitest run src/__tests__/orderAccountsAudit.test.ts --hookTimeout=30000`
3. Start API & Web dev servers and verify in browser:
   - `/` (`AdminDashboard`): 8-step EPC Execution Flow
   - `/orders/:id` (`OrderDetailPage`): 70:30 Two-Milestone Payment Plan + `"View in Accounts →"`
   - `/payments` (`PaymentsPage`): `HDFC Bank`, `IndusInd Bank`, `Cash`, `Other` + 70% / 30% allocation
   - `/projects/:id` (`ProjectDetailPage`): Stage 1 KYC & Docs, sequential tab locking, Stage 2 (70%) & Stage 5 (100%) gates
   - `/net-metering` (`NetMeteringPage`): `File Upload` status column
   - `/subsidies` (`SubsidyPage`): 32-column PM Surya Ghar CSV dry-run preview & import
