/**
 * Rarebox Solar ERP — Sales Panel Dashboard
 * Matches the Admin Dashboard's clean sky-blue flow layout, scoped to
 * Sales Pipeline, Project Delivery & Liaison, and Sales-accessible Ops modules.
 */

import React, { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { apiClient } from '../../lib/api.js';
import { DateFilterRange } from './dashboardUtils.js';

interface SalesDashboardProps {
  dateRange: DateFilterRange;
}

const FlowTile: React.FC<{ to: string; value: number | string; label: string }> = ({
  to,
  value,
  label
}) => (
  <Link
    to={to}
    className="block rounded-lg border border-sky-200 dark:border-sky-900 overflow-hidden hover:shadow-sm transition"
  >
    <div className="bg-sky-50 dark:bg-sky-950/40 py-2.5 text-center text-xl font-extrabold text-foreground">
      {value}
    </div>
    <div className="bg-sky-600 text-white text-[11px] font-semibold text-center py-1">
      {label}
    </div>
  </Link>
);

export const SalesDashboard: React.FC<SalesDashboardProps> = () => {
  const { data: leads = [] } = useQuery<any[]>({
    queryKey: ['salesDashLeads'],
    queryFn: async () => {
      try {
        const res = await apiClient<any>('/leads?limit=100');
        return Array.isArray(res) ? res : res?.data || res?.items || [];
      } catch {
        return [];
      }
    }
  });

  const { data: customers = [] } = useQuery<any[]>({
    queryKey: ['salesDashCustomers'],
    queryFn: async () => {
      try {
        const res = await apiClient<any>('/customers?limit=100');
        return Array.isArray(res) ? res : res?.data || res?.items || [];
      } catch {
        return [];
      }
    }
  });

  const { data: surveys = [] } = useQuery<any[]>({
    queryKey: ['salesDashSurveys'],
    queryFn: async () => {
      try {
        const res = await apiClient<any>('/surveys?limit=100');
        return Array.isArray(res) ? res : res?.data || res?.items || [];
      } catch {
        return [];
      }
    }
  });

  const { data: quotations = [] } = useQuery<any[]>({
    queryKey: ['salesDashQuotations'],
    queryFn: async () => {
      try {
        const res = await apiClient<any>('/quotations?limit=100');
        return Array.isArray(res) ? res : res?.data || res?.items || [];
      } catch {
        return [];
      }
    }
  });

  const { data: orders = [] } = useQuery<any[]>({
    queryKey: ['salesDashOrders'],
    queryFn: async () => {
      try {
        const res = await apiClient<any>('/orders?limit=100');
        return Array.isArray(res) ? res : res?.data || res?.items || [];
      } catch {
        return [];
      }
    }
  });

  const { data: projects = [] } = useQuery<any[]>({
    queryKey: ['salesDashProjects'],
    queryFn: async () => {
      try {
        const res = await apiClient<any>('/projects?limit=100');
        return Array.isArray(res) ? res : res?.projects || res?.data || res?.items || [];
      } catch {
        return [];
      }
    }
  });

  const { data: documentsTotal = 0 } = useQuery<number>({
    queryKey: ['salesDashDocumentsTotal'],
    queryFn: async () => {
      try {
        const res = await apiClient<any>('/documents?limit=1');
        return Number(res?.total ?? (Array.isArray(res?.items) ? res.items.length : 0));
      } catch {
        return 0;
      }
    }
  });

  const { data: payments = [] } = useQuery<any[]>({
    queryKey: ['salesDashPayments'],
    queryFn: async () => {
      try {
        const res = await apiClient<any>('/payments?limit=100');
        return Array.isArray(res) ? res : res?.data || res?.items || [];
      } catch {
        return [];
      }
    }
  });

  const { data: subsidies = [] } = useQuery<any[]>({
    queryKey: ['salesDashSubsidies'],
    queryFn: async () => {
      try {
        const res = await apiClient<any>('/subsidies?limit=100');
        return Array.isArray(res) ? res : res?.data || res?.items || [];
      } catch {
        return [];
      }
    }
  });

  const { data: employees = [] } = useQuery<any[]>({
    queryKey: ['salesDashEmployees'],
    queryFn: async () => {
      try {
        const res = await apiClient<any>('/employees?limit=100');
        return Array.isArray(res) ? res : res?.data || res?.items || [];
      } catch {
        return [];
      }
    }
  });

  const convertedLeads = useMemo(
    () => leads.filter(l => l.status === 'CONVERTED' || l.status === 'WON').length,
    [leads]
  );

  return (
    <div className="space-y-4">
      {/* Section 1: Sales & Commercial Pipeline */}
      <div className="rounded-xl border border-dashed border-sky-300/80 dark:border-sky-800/60 bg-card/60 p-3.5 space-y-3">
        <div className="inline-block px-3 py-1 rounded-full bg-sky-500 text-white text-xs font-bold shadow-sm">
          1. Sales &amp; Commercial Pipeline
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          <FlowTile to="/leads" value={leads.length} label="Total Leads" />
          <FlowTile to="/leads?status=CONVERTED" value={convertedLeads} label="Converted Leads" />
          <FlowTile to="/customers" value={customers.length} label="Total Customers" />
          <FlowTile to="/surveys" value={surveys.length} label="Site Surveys" />
          <FlowTile to="/quotations" value={quotations.length} label="Quotations" />
          <FlowTile to="/orders" value={orders.length} label="Sales Orders" />
        </div>
      </div>

      {/* Section 2: Delivery, Liaison & Accounts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
        <div className="rounded-xl border border-dashed border-sky-300/80 dark:border-sky-800/60 bg-card/60 p-3.5 space-y-3">
          <div className="inline-block px-3 py-1 rounded-full bg-sky-500 text-white text-xs font-bold shadow-sm">
            2. Projects &amp; Liaison
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <FlowTile to="/projects" value={projects.length} label="Projects" />
            <FlowTile to="/documents" value={documentsTotal} label="Documents" />
            <FlowTile to="/subsidies" value={subsidies.length} label="Subsidies" />
            <FlowTile to="/create-document" value="6" label="Templates" />
          </div>
        </div>

        <div className="rounded-xl border border-dashed border-sky-300/80 dark:border-sky-800/60 bg-card/60 p-3.5 space-y-3">
          <div className="inline-block px-3 py-1 rounded-full bg-sky-500 text-white text-xs font-bold shadow-sm">
            3. Collections &amp; Team
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <FlowTile to="/deal-accounts" value={orders.length} label="Deal Accounts" />
            <FlowTile to="/payments" value={payments.length} label="Payments" />
            <FlowTile to="/employees" value={employees.length} label="Employees" />
          </div>
        </div>
      </div>
    </div>
  );
};
