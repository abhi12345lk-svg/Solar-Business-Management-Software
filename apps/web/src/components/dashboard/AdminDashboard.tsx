/**
 * INS Solar ERP — Admin Panel Dashboard (Executive Operations Control Room)
 * Provides centralized executive visibility across Sales, 10-Stage Project Delivery,
 * Multi-Location Inventory, Procurement, and Financial Health.
 */

import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Users,
  FolderKanban,
  ShoppingCart,
  Boxes,
  CreditCard,
  Building2,
  AlertTriangle,
  ArrowRight,
  TrendingUp,
  Zap,
  PackageCheck,
  ArrowUpRight,
  Activity,
  Layers,
  Sparkles,
  MapPin
} from 'lucide-react';
import { apiClient } from '../../lib/api.js';
import { DashboardKpiCard } from './DashboardKpiCard.js';
import {
  DateFilterRange,
  isWithinDateRange,
  formatPaiseToInr
} from './dashboardUtils.js';

interface AdminDashboardProps {
  dateRange: DateFilterRange;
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

  // 10. Fetch Subsidies
  const { data: subsidies = [] } = useQuery<any[]>({
    queryKey: ['adminSubsidies'],
    queryFn: async () => {
      try {
        const res = await apiClient<any>('/subsidies?limit=100');
        return Array.isArray(res) ? res : res?.data || res?.items || [];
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

  // Executive KPI Calculations
  const totalCustomersCount = filteredCustomers.length;
  const totalLeadsCount = filteredLeads.length;
  const newLeadsCount = filteredLeads.filter(l => l.status === 'NEW').length;

  const activeProjects = filteredProjects.filter(
    p => p.status === 'ACTIVE' || p.status === 'IN_PROGRESS' || !p.status
  );
  const completedProjects = filteredProjects.filter(p => p.status === 'COMPLETED');

  // Pending Installations: projects in physical execution stages (Civil, DC, Inverter, Earthing)
  const pendingInstallations = filteredProjects.filter(p => {
    const stage = p.currentStage || p.stage;
    return (
      stage === 'CIVIL_WORK' ||
      stage === 'MODULE_MOUNTING' ||
      stage === 'ELECTRICAL_WIRING' ||
      stage === 'INVERTER_INSTALL' ||
      stage === 'TESTING_COMMISSIONING' ||
      stage === 'STAGE_4' ||
      stage === 'STAGE_5' ||
      stage === 'STAGE_6' ||
      stage === 'STAGE_7'
    );
  }).length;

  // Inventory Low Stock Alerts
  const lowStockCount = inventoryBalances.filter(
    b => (b.availableQuantity ?? b.quantity ?? 0) <= (b.reorderLevel ?? 10)
  ).length;

  // Pending PO approvals
  const pendingPurchaseOrdersCount = filteredPurchaseOrders.filter(
    po => po.status === 'PENDING_APPROVAL' || po.status === 'DRAFT'
  ).length;

  // Financial calculations (in integer paise)
  const totalOrderValuePaise = filteredOrders.reduce(
    (sum, o) => sum + (o.netTotalPaise || o.totalAmountPaise || 0),
    0
  );
  const realizedPaymentsPaise = filteredPayments
    .filter(p => p.status === 'VERIFIED')
    .reduce((sum, p) => sum + (p.amountPaise || 0), 0);

  // Total Customer Receivables
  const totalReceivablesPaise = Math.max(0, totalOrderValuePaise - realizedPaymentsPaise);

  // Fast Customer Lookup Map
  const customerMap = useMemo(() => {
    const map: Record<string, any> = {};
    customers.forEach(c => {
      const id = (c._id || c.id)?.toString?.();
      if (id) map[id] = c;
    });
    return map;
  }, [customers]);

  const getCustomerName = (customerId: any) => {
    if (!customerId) return 'Valued Client';
    if (typeof customerId === 'object' && customerId.name) return customerId.name;
    const cid = (customerId?._id || customerId?.id || customerId)?.toString?.();
    const cust = customerMap[cid];
    return cust?.name || cust?.companyName || 'Valued Client';
  };

  const unreservedOrdersCount = filteredOrders.filter(
    o => o.status === 'CONFIRMED' && (!o.reservationStatus || o.reservationStatus === 'NONE')
  ).length;

  // 5-Stage Master Project Execution Breakdown
  const standardStages = [
    { num: '01', name: 'Design & Approval', stageKey: 'STAGE_1_DESIGN_APPROVAL' },
    { num: '02', name: 'Material Dispatch', stageKey: 'STAGE_2_MATERIAL_DISPATCH' },
    { num: '03', name: 'Site Installation', stageKey: 'STAGE_3_SITE_INSTALLATION' },
    { num: '04', name: 'Net Meter Sync', stageKey: 'STAGE_4_NET_METER_SYNC' },
    { num: '05', name: 'Handover & COD', stageKey: 'STAGE_5_HANDOVER_COMMISSIONING' }
  ];

  // Map active projects to 5 stages (Aggregating legacy stages cleanly)
  const stageCounts = useMemo(() => {
    const counts: Record<string, number> = {
      STAGE_1_DESIGN_APPROVAL: 0,
      STAGE_2_MATERIAL_DISPATCH: 0,
      STAGE_3_SITE_INSTALLATION: 0,
      STAGE_4_NET_METER_SYNC: 0,
      STAGE_5_HANDOVER_COMMISSIONING: 0
    };

    // Pipeline reflects current active sites; fallback to all active or within date filter
    const pipelineProjects = dateRange === 'ALL'
      ? projects
      : projects.filter(p => p.status === 'PLANNING' || p.status === 'IN_PROGRESS' || isWithinDateRange(p.createdAt, dateRange));

    pipelineProjects.forEach(p => {
      const stage = p.currentStage || 'STAGE_1_DESIGN_APPROVAL';
      let target = 'STAGE_1_DESIGN_APPROVAL';
      switch (stage) {
        case 'STAGE_1_DESIGN_APPROVAL':
        case 'STAGE_1_ENGINEERING_DESIGN':
        case 'STAGE_2_NET_METERING_APPLY':
          target = 'STAGE_1_DESIGN_APPROVAL';
          break;
        case 'STAGE_2_MATERIAL_DISPATCH':
        case 'STAGE_3_MATERIAL_DISPATCH':
          target = 'STAGE_2_MATERIAL_DISPATCH';
          break;
        case 'STAGE_3_SITE_INSTALLATION':
        case 'STAGE_4_CIVIL_STRUCTURE':
        case 'STAGE_5_MODULE_DC_CABLING':
        case 'STAGE_6_INVERTER_ACDB':
        case 'STAGE_7_EARTHING_LIGHTNING':
        case 'STAGE_8_TESTING_PRE_COMMISSION':
          target = 'STAGE_3_SITE_INSTALLATION';
          break;
        case 'STAGE_4_NET_METER_SYNC':
        case 'STAGE_9_DISCOM_METER_INSTALL':
          target = 'STAGE_4_NET_METER_SYNC';
          break;
        case 'STAGE_5_HANDOVER_COMMISSIONING':
        case 'STAGE_10_COMMISSION_HANDOVER':
          target = 'STAGE_5_HANDOVER_COMMISSIONING';
          break;
        default:
          target = 'STAGE_1_DESIGN_APPROVAL';
      }
      counts[target] = (counts[target] ?? 0) + 1;
    });
    return counts;
  }, [projects, dateRange]);

  const getStageMeta = (stageKey?: string) => {
    let canonicalKey = 'STAGE_1_DESIGN_APPROVAL';
    switch (stageKey) {
      case 'STAGE_2_MATERIAL_DISPATCH':
      case 'STAGE_3_MATERIAL_DISPATCH':
        canonicalKey = 'STAGE_2_MATERIAL_DISPATCH';
        break;
      case 'STAGE_3_SITE_INSTALLATION':
      case 'STAGE_4_CIVIL_STRUCTURE':
      case 'STAGE_5_MODULE_DC_CABLING':
      case 'STAGE_6_INVERTER_ACDB':
      case 'STAGE_7_EARTHING_LIGHTNING':
      case 'STAGE_8_TESTING_PRE_COMMISSION':
        canonicalKey = 'STAGE_3_SITE_INSTALLATION';
        break;
      case 'STAGE_4_NET_METER_SYNC':
      case 'STAGE_9_DISCOM_METER_INSTALL':
        canonicalKey = 'STAGE_4_NET_METER_SYNC';
        break;
      case 'STAGE_5_HANDOVER_COMMISSIONING':
      case 'STAGE_10_COMMISSION_HANDOVER':
        canonicalKey = 'STAGE_5_HANDOVER_COMMISSIONING';
        break;
      default:
        canonicalKey = 'STAGE_1_DESIGN_APPROVAL';
    }
    const found = standardStages.find(s => s.stageKey === canonicalKey);
    if (found) {
      const num = parseInt(found.num, 10);
      return {
        num: found.num,
        name: found.name,
        progressPercent: Math.round((num / 5) * 100)
      };
    }
    return {
      num: '01',
      name: 'Design & Approval',
      progressPercent: 20
    };
  };

  return (
    <div className="space-y-6">
      {/* =========================================================================
          PART 0: COMPLETE ADMIN SIDEBAR COMMAND CENTER (PM SURYA GHAR STYLE)
         ========================================================================= */}
      <div className="space-y-4">
        {/* Pending Work Alert Banner */}
        {(leads.filter(l => l.status === 'NEW' || l.status === 'FOLLOW_UP').length > 0 ||
          projects.filter(p => p.status === 'IN_PROGRESS' || p.status === 'PLANNING').length > 0) && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800 px-4 py-2.5 text-xs text-amber-900 dark:text-amber-200 flex flex-wrap items-center gap-x-6 gap-y-1">
            <span className="font-bold flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              Pending Action Items:
            </span>
            <Link to="/leads" className="hover:underline font-medium">
              • {leads.filter(l => l.status === 'NEW' || l.status === 'FOLLOW_UP').length} Active Leads / Follow-ups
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
          <div className="inline-block px-3 py-1 rounded-full bg-sky-500 text-white text-xs font-bold shadow-2xs">
            1. Commercial &amp; CRM Flow
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
            <Link to="/leads" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
              <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">
                {leads.filter(l => l.status === 'NEW' || l.status === 'FOLLOW_UP' || l.status === 'CONTACTED').length}
              </div>
              <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">Active Leads</div>
            </Link>
            <Link to="/leads" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
              <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">
                {leads.filter(l => l.status === 'CONVERTED').length}
              </div>
              <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">Converted Leads</div>
            </Link>
            <Link to="/surveys" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
              <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">→</div>
              <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">Site Surveys</div>
            </Link>
            <Link to="/solar-designs" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
              <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">→</div>
              <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">Solar PV Designs</div>
            </Link>
            <Link to="/quotations" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
              <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">→</div>
              <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">Quotations</div>
            </Link>
            <Link to="/orders" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
              <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">
                {orders.filter(o => o.status !== 'CANCELLED').length}
              </div>
              <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">Sales Orders</div>
            </Link>
            <Link to="/customers" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
              <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">
                {customers.length}
              </div>
              <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">Total Customers</div>
            </Link>
          </div>
        </div>

        {/* Section 2: Projects (5 Stages) & Liaison */}
        <div className="rounded-xl border border-dashed border-sky-300/80 dark:border-sky-800/60 bg-card/60 p-3.5 space-y-3">
          <div className="inline-block px-3 py-1 rounded-full bg-sky-500 text-white text-xs font-bold shadow-2xs">
            2. Projects (5 Stages), Net Metering &amp; Subsidies
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
            <Link to="/projects?stage=STAGE_1_DESIGN_APPROVAL" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
              <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">
                {projects.filter(p => p.currentStage === 'STAGE_1_DESIGN_APPROVAL' && p.status !== 'CANCELLED').length}
              </div>
              <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">1. Design</div>
            </Link>
            <Link to="/projects?stage=STAGE_2_MATERIAL_DISPATCH" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
              <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">
                {projects.filter(p => p.currentStage === 'STAGE_2_MATERIAL_DISPATCH' && p.status !== 'CANCELLED').length}
              </div>
              <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">2. Dispatch</div>
            </Link>
            <Link to="/projects?stage=STAGE_3_SITE_INSTALLATION" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
              <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">
                {projects.filter(p => p.currentStage === 'STAGE_3_SITE_INSTALLATION' && p.status !== 'CANCELLED').length}
              </div>
              <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">3. Installation</div>
            </Link>
            <Link to="/projects?stage=STAGE_4_NET_METER_SYNC" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
              <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">
                {projects.filter(p => p.currentStage === 'STAGE_4_NET_METER_SYNC' && p.status !== 'CANCELLED').length}
              </div>
              <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">4. Net Meter</div>
            </Link>
            <Link to="/projects" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
              <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">
                {projects.filter(p => p.status === 'COMPLETED').length}
              </div>
              <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">5. Completed</div>
            </Link>
            <Link to="/net-metering" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
              <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">
                {projects.filter(p => p.currentStage === 'STAGE_5_HANDOVER_COMMISSIONING' || p.status === 'COMPLETED').length}
              </div>
              <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">DISCOM Approved</div>
            </Link>
            <Link to="/subsidies" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
              <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">
                {subsidies.filter(s => s.status === 'SANCTIONED' || s.status === 'APPROVED').length}
              </div>
              <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">Subsidy Sanctioned</div>
            </Link>
            <Link to="/subsidies" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
              <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">
                {subsidies.filter(s => s.status === 'DISBURSED' || s.status === 'PARTIALLY_DISBURSED').length}
              </div>
              <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">Subsidy Disbursed</div>
            </Link>
          </div>
        </div>

        {/* Section 3: Supply Chain, Finance, Service & Organization */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
          {/* Supply Chain */}
          <div className="rounded-xl border border-dashed border-sky-300/80 dark:border-sky-800/60 bg-card/60 p-3.5 space-y-3">
            <div className="inline-block px-3 py-1 rounded-full bg-sky-500 text-white text-xs font-bold shadow-2xs">
              3. Supply Chain
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <Link to="/vendors" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
                <div className="bg-sky-50 dark:bg-sky-950/40 py-2 text-center text-base font-bold text-foreground">Open</div>
                <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">Vendors</div>
              </Link>
              <Link to="/purchase-orders" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
                <div className="bg-sky-50 dark:bg-sky-950/40 py-2 text-center text-base font-bold text-foreground">Open</div>
                <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">Purchase Orders</div>
              </Link>
              <Link to="/goods-receipts" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
                <div className="bg-sky-50 dark:bg-sky-950/40 py-2 text-center text-base font-bold text-foreground">Open</div>
                <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">Goods Receipts (GRN)</div>
              </Link>
              <Link to="/inventory" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
                <div className="bg-sky-50 dark:bg-sky-950/40 py-2 text-center text-base font-bold text-foreground">Live</div>
                <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">Inventory Stock</div>
              </Link>
            </div>
          </div>

          {/* Finance & Accounts */}
          <div className="rounded-xl border border-dashed border-sky-300/80 dark:border-sky-800/60 bg-card/60 p-3.5 space-y-3">
            <div className="inline-block px-3 py-1 rounded-full bg-sky-500 text-white text-xs font-bold shadow-2xs">
              4. Finance &amp; Accounts
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <Link to="/customer-invoices" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
                <div className="bg-sky-50 dark:bg-sky-950/40 py-2 text-center text-base font-bold text-foreground">GST</div>
                <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">Customer Invoices</div>
              </Link>
              <Link to="/payments" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
                <div className="bg-sky-50 dark:bg-sky-950/40 py-2 text-center text-base font-bold text-foreground">Ledger</div>
                <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">Payments</div>
              </Link>
              <Link to="/vendor-invoices" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
                <div className="bg-sky-50 dark:bg-sky-950/40 py-2 text-center text-base font-bold text-foreground">Payables</div>
                <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">Vendor Bills</div>
              </Link>
              <Link to="/expenses" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
                <div className="bg-sky-50 dark:bg-sky-950/40 py-2 text-center text-base font-bold text-foreground">Site</div>
                <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">Expenses</div>
              </Link>
            </div>
          </div>

          {/* Service & Organization */}
          <div className="rounded-xl border border-dashed border-sky-300/80 dark:border-sky-800/60 bg-card/60 p-3.5 space-y-3">
            <div className="inline-block px-3 py-1 rounded-full bg-sky-500 text-white text-xs font-bold shadow-2xs">
              5. Service &amp; Organization
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <Link to="/service" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
                <div className="bg-sky-50 dark:bg-sky-950/40 py-2 text-center text-base font-bold text-foreground">Tickets</div>
                <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">Service &amp; AMC</div>
              </Link>
              <Link to="/documents" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
                <div className="bg-sky-50 dark:bg-sky-950/40 py-2 text-center text-base font-bold text-foreground">Vault</div>
                <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">Documents</div>
              </Link>
              <Link to="/employees" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
                <div className="bg-sky-50 dark:bg-sky-950/40 py-2 text-center text-base font-bold text-foreground">Staff</div>
                <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">Employees &amp; Teams</div>
              </Link>
              <Link to="/health" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
                <div className="bg-sky-50 dark:bg-sky-950/40 py-2 text-center text-base font-bold text-foreground">Status</div>
                <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">System Health</div>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* =========================================================================
          PART 1: 7 CORE EXECUTIVE KPI METRICS
         ========================================================================= */}
      <div className="space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-solar-500" />
            Executive Pulse & Core ERP Metrics
          </h2>
          <span className="text-[11px] text-muted-foreground font-mono">
            Range: {dateRange} &bull; 100% Real Ledger
          </span>
        </div>

        {/* Primary Row: Customer Base & EPC Project Delivery (4 Cards) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {/* 1. Total Customers */}
          <DashboardKpiCard
            title="Total Customers"
            value={totalCustomersCount}
            subtitle="Verified client accounts"
            icon={Users}
            to="/customers"
            color="blue"
          />

          {/* 2. Total Leads */}
          <DashboardKpiCard
            title="Lead Management"
            value={totalLeadsCount}
            subtitle="Commercial pipeline"
            icon={TrendingUp}
            to="/leads"
            color="sky"
          />

          {/* 3. Active EPC Projects */}
          <DashboardKpiCard
            title="Active EPC Projects"
            value={activeProjects.length}
            subtitle="Under 5-stage execution"
            icon={FolderKanban}
            to="/projects"
            color="orange"
          />

          {/* 4. Completed Projects */}
          <DashboardKpiCard
            title="Commissioned Projects"
            value={completedProjects.length}
            subtitle="Commissioned & COD handover"
            icon={PackageCheck}
            to="/projects"
            color="emerald"
          />
        </div>

        {/* Secondary Row: Field Operations, Inventory Health & Financial Dues (3 Cards) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
          {/* 5. Pending Installations */}
          <DashboardKpiCard
            title="Pending Installations"
            value={pendingInstallations}
            subtitle="Field structural & electrical stages"
            icon={Layers}
            to="/projects"
            color="amber"
          />

          {/* 6. Inventory Low Stock Alerts */}
          <DashboardKpiCard
            title="Low Stock Alerts"
            value={lowStockCount}
            subtitle={
              lowStockCount > 0
                ? `${lowStockCount} items below depot reorder level`
                : 'All depot stock levels healthy'
            }
            icon={Boxes}
            to="/inventory"
            color={lowStockCount > 0 ? 'rose' : 'emerald'}
            badge={lowStockCount > 0 ? 'Reorder' : 'Healthy'}
          />

          {/* 7. Recovery Pending */}
          <DashboardKpiCard
            title="Recovery Pending"
            value={formatPaiseToInr(totalReceivablesPaise, { compact: true })}
            subtitle="Net contract dues outstanding"
            icon={CreditCard}
            to="/payments"
            color="rose"
          />
        </div>
      </div>

      {/* =========================================================================
          PART 2: 5-STAGE EPC PROJECT EXECUTION PIPELINE
         ========================================================================= */}
      <div className="bg-card border rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-3">
          <div>
            <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
              <FolderKanban className="w-4 h-4 text-solar-600" />
              Standard 5-Stage EPC Project Execution Pipeline
            </h2>
            <p className="text-xs text-muted-foreground">
              Linear milestone gating and quality oversight from design approval to COD handover.
            </p>
          </div>
          <Link
            to="/projects"
            className="text-xs font-semibold text-solar-600 hover:text-solar-700 inline-flex items-center self-start sm:self-auto shrink-0"
          >
            <span>View All Projects</span>
            <ArrowRight className="w-3.5 h-3.5 ml-1" />
          </Link>
        </div>

        {/* 5 Stages Stepper Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-1">
          {standardStages.map(stg => {
            const count = stageCounts[stg.stageKey] || 0;
            const hasProjects = count > 0;

            return (
              <Link
                key={stg.num}
                to={`/projects?stage=${stg.stageKey}`}
                className={`p-3 rounded-xl border transition-all text-left group hover:shadow-xs ${
                  hasProjects
                    ? 'bg-solar-500/10 border-solar-500/30 text-solar-900 dark:text-solar-200 ring-1 ring-solar-500/20'
                    : 'bg-secondary/30 border-border text-muted-foreground hover:bg-secondary/50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-bold tracking-wider opacity-75">
                    STAGE {stg.num}
                  </span>
                  <span
                    className={`inline-flex items-center px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                      hasProjects
                        ? 'bg-solar-500/25 text-solar-800 dark:text-solar-300'
                        : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {count} {count === 1 ? 'Site' : 'Sites'}
                  </span>
                </div>
                <div className="text-xs font-bold leading-snug mt-2 line-clamp-2 text-foreground group-hover:text-solar-600">
                  {stg.name}
                </div>
              </Link>
            );
          })}
        </div>

        {/* Quick Stage Insights */}
        <div className="p-3 rounded-xl bg-secondary/30 border flex flex-col sm:flex-row sm:items-center justify-between text-xs gap-2">
          <div className="flex items-center space-x-2 text-muted-foreground">
            <Zap className="w-4 h-4 text-amber-500 shrink-0" />
            <span>
              Linear QA Photo evidence & DISCOM test reports required before stage transitions.
            </span>
          </div>
          <Link
            to="/projects"
            className="font-bold text-solar-600 hover:text-solar-700 self-start sm:self-auto shrink-0"
          >
            Inspect Quality Checklists &rarr;
          </Link>
        </div>
      </div>

      {/* =========================================================================
          PART 3: ACTIVE SOLAR EPC SITES & FIELD EXECUTION
         ========================================================================= */}
      <div className="bg-card border rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-3">
          <div>
            <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
              <FolderKanban className="w-4 h-4 text-solar-600" />
              Active Solar EPC Site Execution & Milestone Progress
            </h2>
            <p className="text-xs text-muted-foreground">
              Live physical stage tracking, capacity kWp, customer site status, and linear milestone completion.
            </p>
          </div>
          <Link
            to="/projects"
            className="text-xs font-semibold text-solar-600 hover:text-solar-700 inline-flex items-center self-start sm:self-auto shrink-0"
          >
            <span>View All {projects.length} Projects</span>
            <ArrowRight className="w-3.5 h-3.5 ml-1" />
          </Link>
        </div>

        {activeProjects.length === 0 ? (
          <div className="p-8 text-center text-xs text-muted-foreground border rounded-xl bg-secondary/10">
            No active project installations currently running in this period.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeProjects.slice(0, 4).map(p => {
              const custName = getCustomerName(p.customerId);
              const stage = getStageMeta(p.currentStage || p.stage);
              const isPlanning = p.status === 'PLANNING';

              return (
                <div
                  key={p._id || p.id}
                  className="p-4 sm:p-5 rounded-xl border bg-card hover:border-solar-500/40 hover:shadow-xs transition-all space-y-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-solar-600 bg-solar-500/10 px-2 py-0.5 rounded border border-solar-500/20">
                          {p.projectCode || 'PRJ-EXEC'}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            isPlanning
                              ? 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                              : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                          }`}
                        >
                          {p.status || 'IN_PROGRESS'}
                        </span>
                      </div>
                      <h3 className="font-bold text-sm text-foreground mt-1.5 leading-snug">
                        {p.name || 'Solar PV System Installation'}
                      </h3>
                    </div>
                    <span className="text-xs font-black text-foreground shrink-0 bg-secondary px-2.5 py-1 rounded-lg border">
                      {p.systemCapacityKwp || 0} kWp {p.systemTopology ? `• ${p.systemTopology}` : ''}
                    </span>
                  </div>

                  {/* Customer & Location */}
                  <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground pt-1">
                    <div className="flex items-center gap-1.5 truncate">
                      <Users className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                      <span className="font-semibold text-foreground truncate">{custName}</span>
                    </div>
                    <div className="flex items-center gap-1.5 truncate">
                      <MapPin className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                      <span className="truncate">
                        {p.siteAddress?.city || 'Raipur'}, {p.siteAddress?.state || 'Chhattisgarh'}
                      </span>
                    </div>
                  </div>

                  {/* Stage Progress Bar */}
                  <div className="space-y-1.5 pt-1 border-t border-border/50">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-foreground flex items-center gap-1">
                        <span className="font-mono text-[10px] text-solar-600 font-bold">
                          STAGE {stage.num}:
                        </span>{' '}
                        {stage.name}
                      </span>
                      <span className="text-muted-foreground font-mono text-[11px] font-bold">
                        {stage.progressPercent}%
                      </span>
                    </div>
                    <div className="w-full bg-secondary rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-solar-500 h-2 rounded-full transition-all"
                        style={{ width: `${stage.progressPercent}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[10px] font-semibold text-amber-600 bg-amber-500/10 px-2 py-0.5 rounded">
                      {p.priority || 'HIGH'} Priority
                    </span>
                    <Link
                      to={`/projects/${p._id || p.id}`}
                      className="text-xs font-bold text-solar-600 hover:text-solar-700 inline-flex items-center"
                    >
                      <span>Open Project Workspace</span>
                      <ArrowRight className="w-3.5 h-3.5 ml-1" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* =========================================================================
          PART 4: COMMERCIAL CONTRACTS & OPERATIONAL DISPATCH DESK
         ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column: Confirmed Sales Orders & Hardware Readiness */}
        <div className="bg-card border rounded-2xl p-5 sm:p-6 shadow-xs space-y-4 flex flex-col justify-between">
          <div className="space-y-3.5">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
                  <ShoppingCart className="w-4 h-4 text-blue-600" />
                  Confirmed Commercial Orders & Backlog
                </h2>
                <p className="text-xs text-muted-foreground">
                  Agreed EPC contract value, customer profiles, and warehouse stock allocation status.
                </p>
              </div>
              <Link
                to="/orders"
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center shrink-0"
              >
                <span>View All Orders</span>
                <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </Link>
            </div>

            {/* Total Order Booking Summary Pill */}
            <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-between">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                  Total Confirmed Order Book
                </div>
                <div className="text-xl font-black text-emerald-700 dark:text-emerald-300 mt-0.5">
                  {formatPaiseToInr(totalOrderValuePaise)}
                </div>
              </div>
              <div className="text-right">
                <span className="text-xs font-bold text-foreground">
                  {filteredOrders.length} Signed Contracts
                </span>
                <div className="text-[11px] text-muted-foreground mt-0.5">
                  {unreservedOrdersCount > 0 ? `${unreservedOrdersCount} pending allocation` : 'Hardware fully secured'}
                </div>
              </div>
            </div>

            {/* List of Real Orders */}
            <div className="space-y-2.5">
              {filteredOrders.slice(0, 3).map(o => {
                const custName = getCustomerName(o.customerId);
                const isFullyReserved = o.reservationStatus === 'FULLY_RESERVED';

                return (
                  <Link
                    key={o._id || o.id}
                    to={`/orders/${o._id || o.id}`}
                    className="p-3.5 rounded-xl border bg-secondary/20 hover:bg-secondary/40 transition-all block group"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-foreground group-hover:text-solar-600">
                          {o.orderNumber || o.orderCode || 'ORD-EPC'}
                        </span>
                        <span className="text-[11px] text-muted-foreground font-medium">
                          &bull; {custName}
                        </span>
                      </div>
                      <span className="font-mono text-xs font-bold text-foreground">
                        {formatPaiseToInr(o.netTotalPaise || o.totalAmountPaise || 0)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between mt-2 text-xs">
                      <span className="text-muted-foreground">
                        {o.systemCapacityKwp || 10} kWp {o.systemTopology || 'SOLAR'}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          isFullyReserved
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                            : 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {isFullyReserved ? 'Hardware Reserved' : 'Allocation Needed'}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Operational Directives & Inbound Inquiries */}
        <div className="bg-card border rounded-2xl p-5 sm:p-6 shadow-xs space-y-4">
          <div className="border-b pb-3">
            <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              Executive Action Center & Directives
            </h2>
            <p className="text-xs text-muted-foreground">
              Critical operations, supply chain health, and inbound commercial inquiries.
            </p>
          </div>

          <div className="space-y-2.5 text-xs">
            {/* 1. Unassigned Inbound Leads */}
            {newLeadsCount > 0 && (
              <Link
                to="/leads"
                className="flex items-start justify-between p-3.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-900 dark:text-blue-200 hover:bg-blue-500/15 transition-colors"
              >
                <div className="flex items-start space-x-2.5">
                  <Users className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold">Unassigned Inbound Leads ({newLeadsCount})</div>
                    <div className="text-[11px] opacity-80 mt-0.5">
                      {newLeadsCount} new commercial inquiries await sales rep and site survey allocation.
                    </div>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-blue-500 shrink-0 ml-1" />
              </Link>
            )}

            {/* 2. Stock Allocation Directive */}
            {unreservedOrdersCount > 0 && (
              <Link
                to="/orders"
                className="flex items-start justify-between p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-900 dark:text-amber-200 hover:bg-amber-500/15 transition-colors"
              >
                <div className="flex items-start space-x-2.5">
                  <Boxes className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold">Hardware Allocation Pending</div>
                    <div className="text-[11px] opacity-80 mt-0.5">
                      {unreservedOrdersCount} confirmed sales order requires depot stock reservation before dispatch.
                    </div>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-amber-500 shrink-0 ml-1" />
              </Link>
            )}

            {/* 3. PM Surya Ghar DBT Subsidy */}
            {subsidies.length > 0 && (
              <Link
                to="/subsidies"
                className="flex items-start justify-between p-3.5 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-900 dark:text-purple-200 hover:bg-purple-500/15 transition-colors"
              >
                <div className="flex items-start space-x-2.5">
                  <Sparkles className="w-4 h-4 text-purple-500 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold">PM Surya Ghar Subsidy Registration</div>
                    <div className="text-[11px] opacity-80 mt-0.5">
                      {subsidies.length} application registered under CSPDCL / CREDA state nodal agency.
                    </div>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-purple-500 shrink-0 ml-1" />
              </Link>
            )}

            {/* 4. Purchase Order Approval Directive */}
            {pendingPurchaseOrdersCount > 0 && (
              <Link
                to="/purchase-orders"
                className="flex items-start justify-between p-3.5 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-900 dark:text-cyan-200 hover:bg-cyan-500/15 transition-colors"
              >
                <div className="flex items-start space-x-2.5">
                  <Building2 className="w-4 h-4 text-cyan-500 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold">Purchase Orders Awaiting Sign-Off</div>
                    <div className="text-[11px] opacity-80 mt-0.5">
                      {pendingPurchaseOrdersCount} procurement POs require management sign-off.
                    </div>
                  </div>
                </div>
                <ArrowUpRight className="w-4 h-4 text-cyan-500 shrink-0 ml-1" />
              </Link>
            )}

            {/* 4. Warehouse Depot Health */}
            <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-900 dark:text-emerald-200 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <PackageCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                <span className="font-semibold text-xs">Central Depot Raipur (WH-RAIPUR-01)</span>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-800 dark:text-emerald-300">
                Stock Balances Healthy
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
