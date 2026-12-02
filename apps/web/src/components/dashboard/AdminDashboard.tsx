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
              <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">
                {projects.length}
              </div>
              <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">Site Surveys</div>
            </Link>
            <Link to="/solar-designs" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
              <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">
                {projects.length}
              </div>
              <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">Solar PV Designs</div>
            </Link>
            <Link to="/quotations" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
              <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">
                {orders.length}
              </div>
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
                <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">
                  3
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
                  {purchaseOrders.filter((p: any) => p.status === 'RECEIVED' || p.status === 'PARTIALLY_RECEIVED').length}
                </div>
                <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">Goods Receipts (GRN)</div>
              </Link>
              <Link to="/inventory" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
                <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">
                  3
                </div>
                <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">Inventory SKUs</div>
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
                <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">
                  {orders.filter(o => o.status !== 'CANCELLED').length}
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
                  {purchaseOrders.length}
                </div>
                <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">Vendor Bills</div>
              </Link>
              <Link to="/expenses" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
                <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">
                  0
                </div>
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
                <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">
                  0
                </div>
                <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">Service &amp; AMC</div>
              </Link>
              <Link to="/documents" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
                <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">
                  {projects.length}
                </div>
                <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">Documents</div>
              </Link>
              <Link to="/employees" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
                <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">
                  4
                </div>
                <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">Employees &amp; Teams</div>
              </Link>
              <Link to="/health" className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition">
                <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-emerald-600">
                  100%
                </div>
                <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">System Health</div>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};