import { useState, useEffect, useMemo } from 'react';
import {
  FileSpreadsheet,
  Search,
  CheckCircle2,
  Clock,
  SlidersHorizontal,
  X,
  IndianRupee
} from 'lucide-react';
import { apiClient } from '../lib/api';

interface DealAccountItem {
  _id: string;
  quotationNumber: string;
  revisionNumber: number;
  status: string;
  createdAt: string;
  customer?: {
    _id: string;
    name: string;
    customerCode?: string;
    phone?: string;
  };
  originalQuotationPaise: number;
  negotiatedDiscountPaise: number;
  additionalChargesPaise: number;
  finalDealPaise: number;
  differencePaise: number;
  negotiationReason?: string;
  dealStatus: 'NONE' | 'DRAFT' | 'APPROVED';
  approvedAt?: string | null;
  salesOrder?: {
    _id: string;
    orderNumber: string;
    status: string;
    netTotalPaise: number;
  } | null;
}

const formatINR = (paise: number) =>
  `₹${Math.round((paise || 0) / 100).toLocaleString('en-IN')}`;

export function DealAccountsPage() {
  const [deals, setDeals] = useState<DealAccountItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [editingDeal, setEditingDeal] = useState<DealAccountItem | null>(null);

  const [discountRupees, setDiscountRupees] = useState('0');
  const [chargesRupees, setChargesRupees] = useState('0');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchDeals = async () => {
    setLoading(true);
    try {
      const data = await apiClient<DealAccountItem[]>('/quotations/deal-accounts');
      setDeals(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load deal accounts:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDeals();
  }, []);

  const filtered = useMemo(() => {
    return deals.filter((d) => {
      if (statusFilter !== 'ALL' && d.dealStatus !== statusFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const matchQ = d.quotationNumber?.toLowerCase().includes(q);
        const matchC = d.customer?.name?.toLowerCase().includes(q);
        const matchCode = d.customer?.customerCode?.toLowerCase().includes(q);
        const matchSO = d.salesOrder?.orderNumber?.toLowerCase().includes(q);
        if (!matchQ && !matchC && !matchCode && !matchSO) return false;
      }
      return true;
    });
  }, [deals, search, statusFilter]);

  const metrics = useMemo(() => {
    let totalOriginal = 0;
    let totalFinal = 0;
    let totalDiscount = 0;
    let pendingCount = 0;
    for (const d of deals) {
      totalOriginal += d.originalQuotationPaise || 0;
      totalFinal += d.finalDealPaise || 0;
      totalDiscount += d.negotiatedDiscountPaise || 0;
      if (d.dealStatus === 'DRAFT') pendingCount += 1;
    }
    return { totalOriginal, totalFinal, totalDiscount, pendingCount };
  }, [deals]);

  const openModal = (deal: DealAccountItem) => {
    setEditingDeal(deal);
    setDiscountRupees(String(Math.round((deal.negotiatedDiscountPaise || 0) / 100)));
    setChargesRupees(String(Math.round((deal.additionalChargesPaise || 0) / 100)));
    setReason(deal.negotiationReason || '');
  };

  const handleSave = async (approve: boolean) => {
    if (!editingDeal) return;
    setSaving(true);
    try {
      await apiClient(`/quotations/${editingDeal._id}/deal-negotiation`, {
        method: 'POST',
        body: JSON.stringify({
          negotiatedDiscountPaise: Math.max(0, Math.round((Number(discountRupees) || 0) * 100)),
          additionalChargesPaise: Math.max(0, Math.round((Number(chargesRupees) || 0) * 100)),
          negotiationReason: reason,
          approve
        })
      });
      setEditingDeal(null);
      await fetchDeals();
    } catch (err) {
      console.error('Failed to save deal negotiation:', err);
    } finally {
      setSaving(false);
    }
  };

  const previewFinalPaise = editingDeal
    ? Math.max(
        0,
        editingDeal.originalQuotationPaise -
          Math.max(0, Math.round((Number(discountRupees) || 0) * 100)) +
          Math.max(0, Math.round((Number(chargesRupees) || 0) * 100))
      )
    : 0;

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="erp-page-header">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-foreground tracking-tight">
            <FileSpreadsheet className="h-6 w-6 text-solar-600" />
            Deal Accounts &amp; Negotiation Register
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Track Original Quotation Amounts separately from Negotiated Final Deal Amounts.
          </p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="erp-card p-4">
          <p className="text-xs font-medium uppercase text-muted-foreground">Total Quotation Value</p>
          <p className="mt-1 text-2xl font-bold text-foreground tabular-nums">{formatINR(metrics.totalOriginal)}</p>
        </div>
        <div className="erp-card p-4">
          <p className="text-xs font-medium uppercase text-muted-foreground">Total Final Deal Value</p>
          <p className="mt-1 text-2xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">{formatINR(metrics.totalFinal)}</p>
        </div>
        <div className="erp-card p-4">
          <p className="text-xs font-medium uppercase text-muted-foreground">Total Negotiated Discount</p>
          <p className="mt-1 text-2xl font-bold text-solar-600 tabular-nums">{formatINR(metrics.totalDiscount)}</p>
        </div>
        <div className="erp-card p-4">
          <p className="text-xs font-medium uppercase text-muted-foreground">Pending Deal Approvals</p>
          <p className="mt-1 text-2xl font-bold text-foreground tabular-nums">{metrics.pendingCount}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="erp-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search quotation #, customer, or sales order..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-input bg-background py-2 pl-9 pr-3 text-sm focus:border-solar-500 focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-muted-foreground" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-input bg-background px-3 py-2 text-sm focus:border-solar-500 focus:outline-none"
          >
            <option value="ALL">All Deal Statuses</option>
            <option value="NONE">No Negotiation</option>
            <option value="DRAFT">Draft Negotiation</option>
            <option value="APPROVED">Approved Final Deal</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="erp-table-container">
        <table className="w-full text-left text-sm min-w-[900px]">
          <thead className="border-b border-border bg-muted/50 text-xs font-semibold uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Quotation #</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3 text-right">Original Quote</th>
              <th className="px-4 py-3 text-right">Negotiated Disc.</th>
              <th className="px-4 py-3 text-right">Addl. Charges</th>
              <th className="px-4 py-3 text-right">Final Deal</th>
              <th className="px-4 py-3">Sales Order</th>
              <th className="px-4 py-3">Deal Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={9} className="px-4 py-8 text-center text-slate-500">
                  Loading deal accounts...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-8 text-center text-slate-500">
                  No deal records found.
                </td>
              </tr>
            ) : (
              filtered.map((deal) => (
                <tr key={deal._id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {deal.quotationNumber}
                    <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-600">
                      R{deal.revisionNumber}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-900">{deal.customer?.name || '—'}</div>
                    <div className="text-xs text-slate-500">{deal.customer?.customerCode || ''}</div>
                  </td>
                  <td className="px-4 py-3 text-right font-medium text-slate-700">
                    {formatINR(deal.originalQuotationPaise)}
                  </td>
                  <td className="px-4 py-3 text-right text-amber-700">
                    {deal.negotiatedDiscountPaise > 0 ? `-${formatINR(deal.negotiatedDiscountPaise)}` : '₹0'}
                  </td>
                  <td className="px-4 py-3 text-right text-slate-600">
                    {deal.additionalChargesPaise > 0 ? `+${formatINR(deal.additionalChargesPaise)}` : '₹0'}
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-emerald-700">
                    {formatINR(deal.finalDealPaise)}
                  </td>
                  <td className="px-4 py-3 text-slate-700">
                    {deal.salesOrder ? (
                      <span className="rounded bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
                        {deal.salesOrder.orderNumber}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400">Not created</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {deal.dealStatus === 'APPROVED' ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Approved
                      </span>
                    ) : deal.dealStatus === 'DRAFT' ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                        <Clock className="h-3.5 w-3.5" /> Draft
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                        Standard
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {deal.salesOrder && deal.salesOrder.status !== 'CANCELLED' ? (
                      <span className="text-xs text-slate-400">Locked to order</span>
                    ) : (
                      <button
                        onClick={() => openModal(deal)}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        {deal.dealStatus === 'APPROVED' ? 'View / Amend' : 'Negotiate'}
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Deal Negotiation Modal */}
      {editingDeal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Deal Negotiation — {editingDeal.quotationNumber}
                </h2>
                <p className="text-xs text-slate-500">
                  Original Quotation Amount is preserved and never overwritten.
                </p>
              </div>
              <button
                onClick={() => setEditingDeal(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div className="flex items-center justify-between rounded-lg bg-slate-50 p-3">
                <span className="text-sm font-medium text-slate-600">Original Quotation Amount</span>
                <span className="text-base font-bold text-slate-900">
                  {formatINR(editingDeal.originalQuotationPaise)}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Negotiated Discount (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={discountRupees}
                    onChange={(e) => setDiscountRupees(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Additional Charges (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={chargesRupees}
                    onChange={(e) => setChargesRupees(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Negotiation Reason / Notes
                </label>
                <textarea
                  rows={2}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. Customer requested cash discount on final closure"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-amber-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 p-3">
                <span className="flex items-center gap-1.5 text-sm font-semibold text-emerald-900">
                  <IndianRupee className="h-4 w-4" /> Final Deal Amount
                </span>
                <span className="text-lg font-bold text-emerald-700">
                  {formatINR(previewFinalPaise)}
                </span>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                onClick={() => setEditingDeal(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                disabled={saving}
                onClick={() => handleSave(false)}
                className="rounded-lg border border-amber-600 px-4 py-2 text-sm font-medium text-amber-700 hover:bg-amber-50 disabled:opacity-50"
              >
                Save Draft
              </button>
              <button
                disabled={saving}
                onClick={() => handleSave(true)}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                Approve Final Deal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
