/**
 * Rarebox Solar ERP — Accounts Panel Dashboard
 * Matches the Admin Dashboard's clean sky-blue flow layout, scoped to
 * Finance & Accounts modules only (Billing & Inflow + Payables & Expenses).
 */

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { apiClient } from '../../lib/api.js';
import { DateFilterRange } from './dashboardUtils.js';

interface AccountsDashboardProps {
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

export const AccountsDashboard: React.FC<AccountsDashboardProps> = () => {
  const { data: customerInvoices = [] } = useQuery<any[]>({
    queryKey: ['accountsDashInvoices'],
    queryFn: async () => {
      try {
        const res = await apiClient<any>('/customer-invoices?limit=100');
        return Array.isArray(res) ? res : res?.data || res?.items || [];
      } catch {
        return [];
      }
    }
  });

  const { data: payments = [] } = useQuery<any[]>({
    queryKey: ['accountsDashPayments'],
    queryFn: async () => {
      try {
        const res = await apiClient<any>('/payments?limit=100');
        return Array.isArray(res) ? res : res?.data || res?.items || [];
      } catch {
        return [];
      }
    }
  });

  const { data: vendorInvoices = [] } = useQuery<any[]>({
    queryKey: ['accountsDashVendorBills'],
    queryFn: async () => {
      try {
        const res = await apiClient<any>('/vendor-invoices?limit=100');
        return Array.isArray(res) ? res : res?.data || res?.items || [];
      } catch {
        return [];
      }
    }
  });

  const { data: expenses = [] } = useQuery<any[]>({
    queryKey: ['accountsDashExpenses'],
    queryFn: async () => {
      try {
        const res = await apiClient<any>('/expenses?limit=100');
        return Array.isArray(res) ? res : res?.data || res?.items || [];
      } catch {
        return [];
      }
    }
  });

  const { data: subsidies = [] } = useQuery<any[]>({
    queryKey: ['accountsDashSubsidies'],
    queryFn: async () => {
      try {
        const res = await apiClient<any>('/subsidies?limit=100');
        return Array.isArray(res) ? res : res?.data || res?.items || [];
      } catch {
        return [];
      }
    }
  });

  const { data: orders = [] } = useQuery<any[]>({
    queryKey: ['accountsDashOrders'],
    queryFn: async () => {
      try {
        const res = await apiClient<any>('/orders?limit=100');
        return Array.isArray(res) ? res : res?.data || res?.items || [];
      } catch {
        return [];
      }
    }
  });

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
        {/* Section 1: Billing & Inflow */}
        <div className="rounded-xl border border-dashed border-sky-300/80 dark:border-sky-800/60 bg-card/60 p-3.5 space-y-3">
          <div className="inline-block px-3 py-1 rounded-full bg-sky-500 text-white text-xs font-bold shadow-sm">
            1. Billing &amp; Inflow
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <FlowTile to="/deal-accounts" value={orders.length} label="Deal Accounts" />
            <FlowTile
              to="/customer-invoices"
              value={customerInvoices.length}
              label="Customer Invoices"
            />
            <FlowTile to="/payments" value={payments.length} label="Payments" />
            <FlowTile to="/subsidies" value={subsidies.length} label="Subsidies" />
          </div>
        </div>

        {/* Section 2: Payables & Expenses */}
        <div className="rounded-xl border border-dashed border-sky-300/80 dark:border-sky-800/60 bg-card/60 p-3.5 space-y-3">
          <div className="inline-block px-3 py-1 rounded-full bg-sky-500 text-white text-xs font-bold shadow-sm">
            2. Payables &amp; Expenses
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <FlowTile to="/vendor-invoices" value={vendorInvoices.length} label="Vendor Bills" />
            <FlowTile to="/expenses" value={expenses.length} label="Expenses" />
          </div>
        </div>
      </div>
    </div>
  );
};
