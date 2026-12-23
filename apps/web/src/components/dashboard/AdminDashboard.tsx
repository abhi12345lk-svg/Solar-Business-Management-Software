/**
 * Rarebox Solar ERP — Admin Panel Dashboard (Executive Operations Control Room)
 * Provides centralized executive visibility across Sales, 10-Stage Project Delivery,
 * Multi-Location Inventory, Procurement, and Financial Health.
 */

import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { apiClient } from '../../lib/api.js';
import {
  DateFilterRange,
  isWithinDateRange
} from './dashboardUtils.js';

interface AdminDashboardProps {
  dateRange: DateFilterRange;
}

const OPEN_LEAD_STATUSES = new Set([
  'NEW',
  'FOLLOW_UP',
  'CONTACTED',
  'PAYMENT_PENDING',
  'SURVEY_SCHEDULED',
  'QUOTED',
  'NEGOTIATION'
]);

/** One live project sits in exactly one of the 8 execution boxes. */
function projectExecutionStep(project: {
  status?: string;
  currentStage?: string;
  workflowStep?: number;
}): number {
  if (project.status === 'CANCELLED') return 0;
  if (project.status === 'COMPLETED') return 8;

  const stage = String(project.currentStage || '');
  let floor = 1;
  let ceiling = 2;
  if (stage === 'STAGE_2_MATERIAL_DISPATCH' || stage === 'STAGE_3_MATERIAL_DISPATCH') {
    floor = 3;
    ceiling = 3;
  } else if (
    stage === 'STAGE_3_SITE_INSTALLATION' ||
    stage === 'STAGE_4_CIVIL_STRUCTURE' ||
    stage === 'STAGE_5_MODULE_DC_CABLING' ||
    stage === 'STAGE_6_INVERTER_ACDB' ||
    stage === 'STAGE_7_EARTHING_LIGHTNING' ||
    stage === 'STAGE_8_TESTING_PRE_COMMISSION'
  ) {
    floor = 4;
    ceiling = 5;
  } else if (stage === 'STAGE_4_NET_METER_SYNC' || stage === 'STAGE_9_DISCOM_METER_INSTALL') {
    floor = 6;
    ceiling = 7;
  } else if (stage === 'STAGE_5_HANDOVER_COMMISSIONING' || stage === 'STAGE_10_COMMISSION_HANDOVER') {
    floor = 8;
    ceiling = 8;
  }

  const saved = Number(project.workflowStep);
  const remembered = Number.isInteger(saved) ? Math.min(ceiling, Math.max(1, saved)) : floor;
  return Math.max(floor, remembered);
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ dateRange }) => {
  // 1. Fetch Customers
  const { data: customers = [] } = useQuery<any[]>({
    queryKey: ['adminCustomers'],
    queryFn: async () => {
      try {
        const res = await apiClient<any>('/customers?limit=100');
        return Array.isArray(res) ? res : res?.data || res?.items || [];
      } catch {
        return [];
      }
    }
  });

  // 2. Fetch Leads
  const { data: leads = [] } = useQuery<any[]>({
    queryKey: ['adminLeads'],
    queryFn: async () => {
      try {
        const res = await apiClient<any>('/leads?limit=100');
        return Array.isArray(res) ? res : res?.data || res?.items || [];
      } catch {
        return [];
      }
    }
  });

  // 4. Fetch Sales Orders
  const { data: orders = [] } = useQuery<any[]>({
    queryKey: ['adminOrders'],
    queryFn: async () => {
      try {
        const res = await apiClient<any>('/orders?limit=100');
        return Array.isArray(res) ? res : res?.data || res?.items || [];
      } catch {
        return [];
      }
    }
  });

  // 5. Fetch Projects
  const { data: projects = [] } = useQuery<any[]>({
    queryKey: ['adminProjects'],
    queryFn: async () => {
      try {
        const res = await apiClient<any>('/projects?limit=100');
        return Array.isArray(res) ? res : res?.projects || res?.data || res?.items || [];
      } catch {
        return [];
      }
    }
  });

  // 6. Fetch Subsidies
  const { data: subsidies = [] } = useQuery<any[]>({
    queryKey: ['adminSubsidies'],
    queryFn: async () => {
      try {
        const res = await apiClient<any>('/subsidies?limit=100');
        return Array.isArray(res) ? res : res?.applications || res?.data?.applications || res?.data || res?.items || [];
      } catch {
        return [];
      }
    }
  });

  // 6. Fetch Inventory Balances
  const { data: inventoryBalances = [] } = useQuery<any[]>({
    queryKey: ['adminInventoryBalances'],
    queryFn: async () => {
      try {
        const res = await apiClient<any>('/inventory/balances');
        return Array.isArray(res) ? res : res?.data || res?.items || [];
      } catch {
        return [];
      }
    }
  });

  // 7. Fetch Purchase Orders
  const { data: purchaseOrders = [] } = useQuery<any[]>({
    queryKey: ['adminPurchaseOrders'],
    queryFn: async () => {
      try {
        const res = await apiClient<any>('/purchase-orders?limit=100');
        return Array.isArray(res) ? res : res?.data || res?.items || [];
      } catch {
        return [];
      }
    }
  });

  // 8. Fetch Customer Payments
  const { data: paymentsData } = useQuery<any>({
    queryKey: ['adminPayments'],
    queryFn: async () => {
      try {
        const res = await apiClient<any>('/payments?limit=100');
        return res?.data || res || { items: [] };
      } catch {
        return { items: [] };
      }
    }
  });
  const payments: any[] = paymentsData?.items || (Array.isArray(paymentsData) ? paymentsData : []);


  // 11. Fetch Documents Total Count
  const { data: documentsTotal = 0 } = useQuery<number>({
    queryKey: ['adminDocumentsCount'],
    queryFn: async () => {
      try {
        const res = await apiClient<any>('/documents?limit=1');
        return res?.pagination?.total ?? res?.total ?? (Array.isArray(res?.items) ? res.items.length : 0);
      } catch {
        return 0;
      }
    }
  });

  // 12. Fetch Surveys, Quotations, Vendors, Invoices, Expenses, Employees for accurate KPI counts
  const { data: surveys = [] } = useQuery<any[]>({
    queryKey: ['adminSurveys'],
    queryFn: async () => {
      try {
        const res = await apiClient<any>('/surveys?limit=100');
        return Array.isArray(res) ? res : res?.surveys || res?.items || res?.data || [];
      } catch {
        return [];
      }
    }
  });

  const { data: quotations = [] } = useQuery<any[]>({
    queryKey: ['adminQuotations'],
    queryFn: async () => {
      try {
        const res = await apiClient<any>('/quotations?limit=100');
        return Array.isArray(res) ? res : res?.quotations || res?.items || res?.data || [];
      } catch {
        return [];
      }
    }
  });

  const { data: vendors = [] } = useQuery<any[]>({
    queryKey: ['adminVendors'],
    queryFn: async () => {
      try {
        const res = await apiClient<any>('/vendors?limit=100');
        return Array.isArray(res) ? res : res?.vendors || res?.items || res?.data || [];
      } catch {
        return [];
      }
    }
  });

  const { data: customerInvoices = [] } = useQuery<any[]>({
    queryKey: ['adminCustomerInvoices'],
    queryFn: async () => {
      try {
        const res = await apiClient<any>('/customer-invoices?limit=100');
        return Array.isArray(res) ? res : res?.invoices || res?.items || res?.data || [];
      } catch {
        return [];
      }
    }
  });

  const { data: vendorInvoices = [] } = useQuery<any[]>({
    queryKey: ['adminVendorInvoices'],
    queryFn: async () => {
      try {
        const res = await apiClient<any>('/vendor-invoices?limit=100');
        return Array.isArray(res) ? res : res?.invoices || res?.items || res?.data || [];
      } catch {
        return [];
      }
    }
  });

  const { data: expenses = [] } = useQuery<any[]>({
    queryKey: ['adminExpenses'],
    queryFn: async () => {
      try {
        const res = await apiClient<any>('/expenses?limit=100');
        return Array.isArray(res) ? res : res?.expenses || res?.items || res?.data || [];
      } catch {
        return [];
      }
    }
  });

  const { data: goodsReceipts = [] } = useQuery<any[]>({
    queryKey: ['adminGoodsReceipts'],
    queryFn: async () => {
      try {
        const res = await apiClient<any>('/goods-receipts?limit=100');
        return Array.isArray(res) ? res : res?.items || res?.data || [];
      } catch {
        return [];
      }
    }
  });

  const { data: employees = [] } = useQuery<any[]>({
    queryKey: ['adminEmployees'],
    queryFn: async () => {
      try {
        const res = await apiClient<any>('/employees?limit=100');
        return Array.isArray(res) ? res : res?.employees || res?.items || res?.data || [];
      } catch {
        return [];
      }
    }
  });

  // Filter items by selected date range
  const filteredLeads = useMemo(
    () => leads.filter(l => isWithinDateRange(l.createdAt, dateRange)),
    [leads, dateRange]
  );
  const filteredCustomers = useMemo(
    () => customers.filter(c => isWithinDateRange(c.createdAt, dateRange)),
    [customers, dateRange]
  );
  const filteredOrders = useMemo(
    () => orders.filter(o => isWithinDateRange(o.orderDate || o.createdAt, dateRange)),
    [orders, dateRange]
  );
  const filteredProjects = useMemo(
    () => projects.filter(p => isWithinDateRange(p.createdAt, dateRange)),
    [projects, dateRange]
  );
  const filteredPayments = useMemo(
    () => payments.filter(p => isWithinDateRange(p.paymentDate || p.createdAt, dateRange)),
    [payments, dateRange]
  );
  const filteredPurchaseOrders = useMemo(
    () => purchaseOrders.filter(po => isWithinDateRange(po.orderDate || po.createdAt, dateRange)),
    [purchaseOrders, dateRange]
  );

  const openLeads = leads.filter(l => OPEN_LEAD_STATUSES.has(l.status));
  const executionCounts = [0, 0, 0, 0, 0, 0, 0, 0];
  for (const project of projects) {
    const step = projectExecutionStep(project);
    if (step >= 1 && step <= 8) {
      for (let i = 0; i < step; i++) {
        executionCounts[i] = (executionCounts[i] ?? 0) + 1;
      }
    }
  }
  const inventorySkuCount = new Set(
    inventoryBalances.map(row =>
      String(row.productId?._id || row.productId || row.sku || row.productSku || row._id)
    )
  ).size;

  // Date range is reserved for the dashboard filter. Counts above are the live books.
  void dateRange;
  void filteredCustomers;
  void filteredLeads;
  void filteredProjects;
  void filteredOrders;
  void filteredPayments;
  void filteredPurchaseOrders;

  return (
    <div className="space-y-6">
      {/* =========================================================================
          PART 0: COMPLETE ADMIN SIDEBAR COMMAND CENTER (PM SURYA GHAR STYLE)
         ========================================================================= */}
      <div className="space-y-4">
        {/* Pending Work Alert Banner */}
        {(openLeads.length > 0 ||
          projects.filter(p => p.status === 'IN_PROGRESS' || p.status === 'PLANNING').length > 0) && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800 px-4 py-2.5 text-xs text-amber-900 dark:text-amber-200 flex flex-wrap items-center gap-x-6 gap-y-1">
            <span className="font-bold flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              Pending Action Items:
            </span>
            <Link to="/leads" className="hover:underline font-medium">
              • {openLeads.length} Active Leads / Follow-ups
            </Link>
            <Link to="/projects" className="hover:underline font-medium">
              • {projects.filter(p => p.status === 'IN_PROGRESS' || p.status === 'PLANNING').length} Active Projects in Pipeline
            </Link>
            <Link to="/net-metering" className="hover:underline font-medium">
              • {projects.filter(p => p.currentStage === 'STAGE_4_NET_METER_SYNC').length} Net Metering Inspections
            </Link>
          </div>
        )}

        {/* Section 1: Commercial & CRM */}
        <div className="rounded-xl border border-dashed border-sky-300/80 dark:border-sky-800/60 bg-card/60 p-3.5 space-y-3">
          <div className="inline-block px-3 py-1 rounded-full bg-sky-500 text-white text-xs font-bold shadow-sm">
            1. Commercial &amp; CRM Flow
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
            <Link to="/leads" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
              <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">
                {leads.length}
              </div>
              <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">Total Leads</div>
            </Link>
            <Link to="/leads" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
              <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">
                {leads.filter(l => l.status === 'CONVERTED').length}
              </div>
              <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">Converted Leads</div>
            </Link>
            <Link to="/customers" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
              <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">
                {customers.length}
              </div>
              <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">Total Customers</div>
            </Link>
            <Link to="/surveys" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
              <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">
                {surveys.length}
              </div>
              <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">Site Surveys</div>
            </Link>
            <Link to="/quotations" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
              <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">
                {quotations.length}
              </div>
              <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">Quotations</div>
            </Link>
            <Link to="/orders" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
              <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">
                {orders.filter(o => o.status !== 'CANCELLED').length}
              </div>
              <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">Sales Orders</div>
            </Link>
          </div>
        </div>

        {/* Section 2: Projects (5 Stages) & Liaison */}
        <div className="rounded-xl border border-dashed border-sky-300/80 dark:border-sky-800/60 bg-card/60 p-3.5 space-y-3">
          <div className="inline-block px-3 py-1 rounded-full bg-sky-500 text-white text-xs font-bold shadow-sm">
            2. EPC Execution Flow (Design → 1st Payment → Dispatch → Installation → Docs → Net Meter → Final Payment → Handover &amp; Subsidy)
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
            <Link to="/projects?stage=STAGE_1_DESIGN_APPROVAL" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
              <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">
                {executionCounts[0]}
              </div>
              <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">1. Design</div>
            </Link>
            <Link to="/projects" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
              <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">
                {executionCounts[1]}
              </div>
              <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">2. First Payment</div>
            </Link>
            <Link to="/projects?stage=STAGE_2_MATERIAL_DISPATCH" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
              <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">
                {executionCounts[2]}
              </div>
              <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">3. Dispatch</div>
            </Link>
            <Link to="/projects?stage=STAGE_3_SITE_INSTALLATION" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
              <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">
                {executionCounts[3]}
              </div>
              <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">4. Installation</div>
            </Link>
            <Link to="/projects" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
              <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">
                {executionCounts[4]}
              </div>
              <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">5. Document Prepare</div>
            </Link>
            <Link to="/projects?stage=STAGE_4_NET_METER_SYNC" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
              <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">
                {executionCounts[5]}
              </div>
              <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">6. Net Metering</div>
            </Link>
            <Link to="/projects" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
              <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">
                {executionCounts[6]}
              </div>
              <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">7. Final Payment</div>
            </Link>
            <Link to="/projects?stage=STAGE_5_HANDOVER_COMMISSIONING" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
              <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">
                {executionCounts[7]}
              </div>
              <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">8. Handover &amp; Subsidy</div>
            </Link>
          </div>
        </div>

        {/* Section 3: Supply Chain, Finance, Service & Organization */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
          {/* Supply Chain */}
          <div className="rounded-xl border border-dashed border-sky-300/80 dark:border-sky-800/60 bg-card/60 p-3.5 space-y-3">
            <div className="inline-block px-3 py-1 rounded-full bg-sky-500 text-white text-xs font-bold shadow-sm">
              3. Supply Chain
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <Link to="/vendors" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
                <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">
                  {vendors.length}
                </div>
                <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">Vendors</div>
              </Link>
              <Link to="/purchase-orders" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
                <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">
                  {purchaseOrders.length}
                </div>
                <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">Purchase Orders</div>
              </Link>
              <Link to="/goods-receipts" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
                <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">
                  {goodsReceipts.length}
                </div>
                <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">Goods Receipts (GRN)</div>
              </Link>
              <Link to="/inventory" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
                <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">
                  {inventorySkuCount}
                </div>
                <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">Inventory SKUs</div>
              </Link>
            </div>
          </div>

          {/* Finance & Accounts */}
          <div className="rounded-xl border border-dashed border-sky-300/80 dark:border-sky-800/60 bg-card/60 p-3.5 space-y-3">
            <div className="inline-block px-3 py-1 rounded-full bg-sky-500 text-white text-xs font-bold shadow-sm">
              4. Finance &amp; Accounts
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <Link to="/customer-invoices" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
                <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">
                  {customerInvoices.length}
                </div>
                <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">Customer Invoices</div>
              </Link>
              <Link to="/payments" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
                <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">
                  {payments.length}
                </div>
                <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">Payments</div>
              </Link>
              <Link to="/vendor-invoices" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
                <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">
                  {vendorInvoices.length}
                </div>
                <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">Vendor Bills</div>
              </Link>
              <Link to="/expenses" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
                <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">
                  {expenses.length}
                </div>
                <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">Expenses</div>
              </Link>
            </div>
          </div>

          {/* Documents & Organization */}
          <div className="rounded-xl border border-dashed border-sky-300/80 dark:border-sky-800/60 bg-card/60 p-3.5 space-y-3">
            <div className="inline-block px-3 py-1 rounded-full bg-sky-500 text-white text-xs font-bold shadow-sm">
              5. Documents &amp; Organization
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <Link to="/documents" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
                <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">
                  {documentsTotal}
                </div>
                <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">Documents</div>
              </Link>
              <Link to="/employees" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
                <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">
                  {employees.length}
                </div>
                <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">Employees</div>
              </Link>
              <Link to="/subsidies?status=SUBMITTED" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
                <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">
                  {subsidies.filter(s => ['CLAIM_SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'DISBURSEMENT_INITIATED', 'DISBURSED'].includes(s.status)).length}
                </div>
                <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">Subsidy Submitted</div>
              </Link>
              <Link to="/subsidies?status=DISPUTED" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
                <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">
                  {subsidies.filter(s => ['REJECTED', 'CANCELLED'].includes(s.status)).length}
                </div>
                <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">Subsidy Disputed</div>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};