/**
 * Rarebox Solar Business Management Software — Sales Orders Directory
 *
 * Provides responsive order management, filtering by status and stock reservation,
 * quick order creation from accepted quotation revisions, and financial metric overviews.
 */

import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ShoppingCart,
  ArrowRight,
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  FileSpreadsheet,
  PackageCheck,
  Plus
} from 'lucide-react';
import { apiClient } from '../lib/api.js';
import { CANONICAL_SOLAR_WORKFLOW } from '@ins-solar/shared';
import {
  PageHeader,
  FilterBar,
  ERP_SELECT_CLASS,
  ERP_BTN_PRIMARY
} from '../components/ui/index.js';

interface OrderItem {
  _id: string;
  orderNumber: string;
  orderDate: string;
  status: string;
  reservationStatus: string;
  systemCapacityKwp: number;
  netTotalPaise: number;
  allocatedAmountPaise?: number;
  paymentPercent?: number;
  paymentStatus?: 'PAID' | 'PARTIALLY_PAID' | 'UNPAID';
  linkedProject?: {
    _id: string;
    projectCode: string;
    currentStage: string;
    workflowStep?: number;
    status: string;
  } | null;
  customerId?: {
    _id: string;
    legalName: string;
    customerCode?: string;
  };
  createdBy?: {
    firstName: string;
    lastName: string;
  };
  createdAt: string;
}

function getOrderProjectStageText(proj?: OrderItem['linkedProject']): string | null {
  if (!proj) return null;
  if (proj.status === 'COMPLETED') {
    return `${proj.projectCode} · 8/8 Completed`;
  }
  const stageFloorMap: Record<string, number> = {
    STAGE_1_DESIGN_APPROVAL: 1,
    STAGE_2_MATERIAL_DISPATCH: 3,
    STAGE_3_SITE_INSTALLATION: 4,
    STAGE_4_NET_METER_SYNC: 6,
    STAGE_5_HANDOVER_COMMISSIONING: 8
  };
  const floor = stageFloorMap[proj.currentStage] || 1;
  const step = Math.min(8, Math.max(floor, proj.workflowStep || 1));
  const label = CANONICAL_SOLAR_WORKFLOW[step - 1]?.label || proj.currentStage;
  return `${proj.projectCode} · Stage ${step}/8: ${label}`;
}

export const OrdersPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const customerIdParam = searchParams.get('customerId');

  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [reservationFilter, setReservationFilter] = useState('');

  // Order creation from quotation modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [allQuotations, setAllQuotations] = useState<any[]>([]);
  const [loadingQuotations, setLoadingQuotations] = useState(false);
  const [selectedQuoteId, setSelectedQuoteId] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [creatingOrder, setCreatingOrder] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const fetchOrders = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (statusFilter) params.append('status', statusFilter);
      if (reservationFilter) params.append('reservationStatus', reservationFilter);
      if (customerIdParam) params.append('customerId', customerIdParam);

      const endpoint = `/orders?${params.toString()}`;
      const data = await apiClient(endpoint);
      const list = Array.isArray(data) ? data : data?.items || data?.data || [];
      setOrders(list);
    } catch (err: any) {
      setError(err.message || 'Failed to load sales orders.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [statusFilter, reservationFilter, customerIdParam]);

  const openCreateModal = async () => {
    setShowCreateModal(true);
    setCreateError(null);
    setLoadingQuotations(true);
    try {
      const res = await apiClient<any>('/quotations?limit=50');
      const list = Array.isArray(res) ? res : res?.items || res?.data || [];
      setAllQuotations(list);
      const accepted = list.filter((q: any) => q.status === 'ACCEPTED');
      if (accepted.length > 0) {
        setSelectedQuoteId(accepted[0]._id || accepted[0].id);
      } else if (list.length > 0) {
        setSelectedQuoteId(list[0]._id || list[0].id);
      }
    } catch {
      setCreateError('Failed to fetch quotations.');
    } finally {
      setLoadingQuotations(false);
    }
  };

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedQuoteId) {
      setCreateError('Please select a quotation to generate an order.');
      return;
    }

    setCreatingOrder(true);
    setCreateError(null);
    try {
      const selectedQuote = allQuotations.find(
        q => (q._id || q.id) === selectedQuoteId
      );

      // If quotation is not yet accepted, accept it first
      if (selectedQuote && selectedQuote.status !== 'ACCEPTED') {
        await apiClient(`/quotations/${selectedQuoteId}/customer-decision`, {
          method: 'POST',
          body: JSON.stringify({
            decision: 'ACCEPT',
            notes: orderNotes.trim() || 'Formally accepted upon sales order creation.'
          })
        });
      }

      const newOrder = await apiClient('/orders', {
        method: 'POST',
        body: JSON.stringify({
          quotationId: selectedQuoteId,
          quotationRevisionId: selectedQuoteId,
          notes: orderNotes.trim() || undefined
        })
      });
      setShowCreateModal(false);
      navigate(`/orders/${newOrder._id || newOrder.id}`);
    } catch (err: any) {
      setCreateError(err.message || 'Failed to convert quotation to sales order.');
    } finally {
      setCreatingOrder(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'CONFIRMED':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
            <CheckCircle2 className="w-3 h-3 mr-1" /> Confirmed
          </span>
        );
      case 'IN_PROGRESS':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-500/10 text-amber-400 border border-amber-500/30">
            <Clock className="w-3 h-3 mr-1" /> In Progress
          </span>
        );
      case 'COMPLETED':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-500/10 text-blue-400 border border-blue-500/30">
            <CheckCircle2 className="w-3 h-3 mr-1" /> Completed
          </span>
        );
      case 'CANCELLED':
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-rose-500/10 text-rose-400 border border-rose-500/30">
            <XCircle className="w-3 h-3 mr-1" /> Cancelled
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-500/10 text-gray-400 border border-gray-500/30">
            {status}
          </span>
        );
    }
  };

  const getReservationBadge = (status: string) => {
    switch (status) {
      case 'FULLY_RESERVED':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            <PackageCheck className="w-3 h-3 mr-1 text-indigo-400" /> Fully Reserved
          </span>
        );
      case 'PARTIALLY_RESERVED':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20">
            Partially Reserved
          </span>
        );
      case 'RELEASED':
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-500/10 text-gray-400 border border-gray-500/20">
            Released
          </span>
        );
      case 'NONE':
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-muted text-muted-foreground">
            No Allocation
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sales Orders"
        subtitle="Track confirmed customer solar projects, commercial snapshots, and inventory reservations."
        icon={<ShoppingCart className="w-6 h-6" />}
        actions={
          <button type="button" onClick={openCreateModal} className={ERP_BTN_PRIMARY}>
            <Plus className="w-4 h-4" />
            <span>Create Order from Quotation</span>
          </button>
        }
      />

      <FilterBar
        tabs={[
          { id: '', label: `All Orders (${orders.length})` },
          { id: 'CONFIRMED', label: 'Confirmed' },
          { id: 'IN_PROGRESS', label: 'In Progress' },
          { id: 'COMPLETED', label: 'Completed' }
        ]}
        activeTab={statusFilter}
        onTabChange={setStatusFilter}
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by order #..."
        filters={
          <select
            value={reservationFilter}
            onChange={e => setReservationFilter(e.target.value)}
            className={ERP_SELECT_CLASS}
          >
            <option value="">All Allocations</option>
            <option value="NONE">No Stock Reserved</option>
            <option value="PARTIALLY_RESERVED">Partially Reserved</option>
            <option value="FULLY_RESERVED">Fully Reserved</option>
            <option value="RELEASED">Released</option>
          </select>
        }
        hasActiveFilters={Boolean(search.trim() || statusFilter || reservationFilter)}
        onReset={() => {
          setSearch('');
          setStatusFilter('');
          setReservationFilter('');
        }}
      />

        {customerIdParam && (
          <div className="flex items-center justify-between text-xs bg-solar-500/10 text-solar-700 dark:text-solar-300 px-3 py-1.5 rounded-lg border border-solar-500/20">
            <span>Filtered by Customer Account (ID: {customerIdParam})</span>
            <button
              type="button"
              onClick={() => {
                const next = new URLSearchParams(searchParams);
                next.delete('customerId');
                setSearchParams(next);
              }}
              className="hover:underline font-semibold cursor-pointer"
            >
              Clear Filter ✕
            </button>
          </div>
        )}

      {/* Error display */}
      {error && (
        <div className="p-4 rounded-lg bg-destructive/10 border border-destructive/30 text-destructive text-sm flex items-center">
          <AlertTriangle className="w-4 h-4 mr-2 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Orders Table & Mobile Cards */}
      <div className="border rounded-xl bg-card overflow-hidden">
        {loading ? (
          <div className="px-6 py-12 text-center text-muted-foreground">
            <div className="inline-flex items-center space-x-2">
              <div className="w-4 h-4 border-2 border-solar-500 border-t-transparent rounded-full animate-spin" />
              <span>Loading orders...</span>
            </div>
          </div>
        ) : orders.length === 0 ? (
          <div className="px-6 py-12 text-center text-muted-foreground">
            No sales orders found matching your filters.
          </div>
        ) : (
          <>
            {/* Mobile Cards (< md) */}
            <div className="block md:hidden divide-y divide-border">
              {orders.map(order => (
                <div
                  key={order._id}
                  className="p-4 hover:bg-muted/30 transition-colors space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        to={`/orders/${order._id}`}
                        className="font-mono font-bold text-solar-600 hover:text-solar-700 text-xs block"
                      >
                        {order.orderNumber}
                      </Link>
                      <h4 className="font-bold text-sm text-foreground truncate mt-0.5">
                        {(order.customerId as any)?.name || (order.customerId as any)?.companyName || order.customerId?.legalName || 'N/A'}
                      </h4>
                      {order.customerId?.customerCode && (
                        <p className="text-[11px] text-muted-foreground font-mono">
                          {order.customerId.customerCode}
                        </p>
                      )}
                    </div>
                    <div className="shrink-0 flex flex-col items-end gap-1">
                      {getStatusBadge(order.status)}
                      {order.paymentStatus && (
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            order.paymentStatus === 'PAID'
                              ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                              : order.paymentStatus === 'PARTIALLY_PAID'
                                ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30'
                                : 'bg-muted text-muted-foreground border-border'
                          }`}
                        >
                          {order.paymentPercent ?? 0}% Paid
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs bg-muted/30 p-2.5 rounded-lg border">
                    <div>
                      <span className="text-[11px] text-muted-foreground block">
                        System Capacity
                      </span>
                      <span className="font-semibold text-foreground">
                        {order.systemCapacityKwp} kWp
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-muted-foreground block">
                        Net Agreed Total
                      </span>
                      <span className="font-bold text-foreground text-sm">
                        ₹{(order.netTotalPaise / 100).toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs gap-2 flex-wrap">
                    <span className="text-muted-foreground">EPC / Stock:</span>
                    <div className="flex items-center gap-1.5 flex-wrap justify-end">
                      {order.linkedProject && (
                        <Link
                          to={`/projects/${order.linkedProject._id}`}
                          className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/20"
                        >
                          {getOrderProjectStageText(order.linkedProject)}
                        </Link>
                      )}
                      {getReservationBadge(order.reservationStatus)}
                    </div>
                  </div>

                  <div className="pt-2 flex items-center justify-between border-t border-border/50 text-xs gap-2">
                    <span className="text-[11px] text-muted-foreground">
                      {new Date(order.orderDate || order.createdAt).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric'
                      })}
                    </span>
                    <div className="flex items-center gap-2">
                      <Link
                        to={`/orders/${order._id}`}
                        className="inline-flex items-center font-bold text-solar-600 hover:text-solar-700 bg-solar-50 dark:bg-solar-950/40 px-3 py-1.5 rounded-md border border-solar-200 dark:border-solar-800 text-xs"
                      >
                        <span>View Order</span>
                        <ArrowRight className="w-3.5 h-3.5 ml-1" />
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table (>= md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-muted/50 border-b text-xs uppercase font-medium text-muted-foreground">
                  <tr>
                    <th className="px-6 py-3">Order Number</th>
                    <th className="px-6 py-3">Customer</th>
                    <th className="px-6 py-3">Capacity</th>
                    <th className="px-6 py-3 text-right">Net Agreed Total</th>
                    <th className="px-6 py-3">Order &amp; Payment</th>
                    <th className="px-6 py-3">EPC Stage / Stock</th>
                    <th className="px-6 py-3">Date</th>
                    <th className="px-6 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {orders.map(order => (
                    <tr key={order._id} className="hover:bg-muted/40 transition-colors">
                      <td className="px-6 py-4 font-semibold text-foreground">
                        <Link
                          to={`/orders/${order._id}`}
                          className="text-solar-500 hover:text-solar-400 flex items-center group"
                        >
                          <span>{order.orderNumber}</span>
                          <ArrowRight className="w-3.5 h-3.5 ml-1 opacity-0 group-hover:opacity-100 transition-opacity" />
                        </Link>
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-medium text-foreground">
                          {(order.customerId as any)?.name || (order.customerId as any)?.companyName || order.customerId?.legalName || 'N/A'}
                        </div>
                        {order.customerId?.customerCode && (
                          <div className="text-xs text-muted-foreground">
                            {order.customerId.customerCode}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 font-medium text-foreground whitespace-nowrap">
                        {order.systemCapacityKwp} kWp
                      </td>
                      <td className="px-6 py-4 text-right font-mono font-bold text-foreground whitespace-nowrap">
                        ₹{(order.netTotalPaise / 100).toLocaleString('en-IN')}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex flex-col items-start gap-1">
                          {getStatusBadge(order.status)}
                          {order.paymentStatus && (
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                order.paymentStatus === 'PAID'
                                  ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                                  : order.paymentStatus === 'PARTIALLY_PAID'
                                    ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30'
                                    : 'bg-muted text-muted-foreground border-border'
                              }`}
                            >
                              {order.paymentStatus === 'PAID'
                                ? '100% Paid'
                                : order.paymentStatus === 'PARTIALLY_PAID'
                                  ? `${order.paymentPercent ?? 0}% Paid · Partial`
                                  : 'Unpaid'}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex flex-col items-start gap-1">
                          {order.linkedProject && (
                            <Link
                              to={`/projects/${order.linkedProject._id}`}
                              className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/20"
                            >
                              {getOrderProjectStageText(order.linkedProject)}
                            </Link>
                          )}
                          {getReservationBadge(order.reservationStatus)}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-xs text-muted-foreground whitespace-nowrap">
                        {new Date(order.orderDate || order.createdAt).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric'
                        })}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end">
                          <Link
                            to={`/orders/${order._id}`}
                            className="inline-flex items-center text-xs font-semibold px-3 py-1.5 rounded-lg bg-solar-500/10 hover:bg-solar-500/20 text-solar-700 dark:text-solar-300 border border-solar-500/20 transition-all shadow-sm"
                          >
                            <span>View Order</span>
                            <ArrowRight className="w-3.5 h-3.5 ml-1" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Create Order From Quotation Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card border rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center space-x-2">
              <FileSpreadsheet className="w-5 h-5 text-solar-500" />
              <h2 className="text-lg font-bold text-foreground">
                Convert Accepted Quotation to Sales Order
              </h2>
            </div>
            <p className="text-xs text-muted-foreground">
              Select an accepted quotation revision. The agreed BOM scope, unit rates, milestones,
              and financial totals will be immutably snapshotted onto the sales order.
            </p>

            {createError && (
              <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/30 text-destructive text-xs">
                {createError}
              </div>
            )}

            <form onSubmit={handleCreateOrder} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">
                  Select Quotation Proposal *
                </label>
                {loadingQuotations ? (
                  <p className="text-xs text-muted-foreground">Loading quotation proposals...</p>
                ) : allQuotations.length === 0 ? (
                  <div className="p-3 bg-amber-500/10 rounded-lg text-xs text-amber-700 dark:text-amber-400 border border-amber-500/20 space-y-2">
                    <p>No quotation proposals found. Please create a proposal in the Quotations Suite first.</p>
                    <Link
                      to="/quotations"
                      className="inline-block px-3 py-1 bg-solar-600 text-white rounded font-bold text-xs hover:bg-solar-700 shadow-sm"
                    >
                      Go to Quotation Suite →
                    </Link>
                  </div>
                ) : (
                  <>
                    <select
                      value={selectedQuoteId}
                      onChange={e => setSelectedQuoteId(e.target.value)}
                      required
                      className="w-full px-3 py-2 rounded-lg bg-background border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-solar-500 font-medium"
                    >
                      {allQuotations.map((q: any) => (
                        <option key={q._id || q.id} value={q._id || q.id}>
                          {q.fullQuotationCode} — {q.customerId?.name || q.customerId?.companyName || q.customerId?.legalName || 'Client'} (
                          {q.systemCapacityKwp} kWp, ₹
                          {(q.netTotalPaise / 100).toLocaleString('en-IN')}) [{q.status}]
                        </option>
                      ))}
                    </select>
                    {allQuotations.find(q => (q._id || q.id) === selectedQuoteId)?.status !== 'ACCEPTED' && (
                      <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-1">
                        * Note: This proposal will be formally marked as Accepted upon generating the sales order.
                      </p>
                    )}
                  </>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">
                  Order Booking Notes (Optional)
                </label>
                <textarea
                  rows={3}
                  value={orderNotes}
                  onChange={e => setOrderNotes(e.target.value)}
                  placeholder="Special fulfillment directives, dispatch priorities, etc."
                  className="w-full px-3 py-2 rounded-lg bg-background border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-solar-500"
                />
              </div>

              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-lg border text-sm font-medium hover:bg-muted text-foreground transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingOrder || allQuotations.length === 0}
                  className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-50 transition-colors shadow-sm cursor-pointer"
                >
                  {creatingOrder ? 'Generating Order...' : 'Confirm & Generate Sales Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
