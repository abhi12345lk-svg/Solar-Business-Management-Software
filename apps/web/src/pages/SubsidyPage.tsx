/**
 * INS Solar Business Management Software — Subsidy Registry Page
 *
 * Streamlined Government Subsidy Status Register synced with Project Stage 8:
 * - Tracks whether project subsidy is Submitted, Disputed, or Pending / Not Submitted
 * - Displays exact Date & Time of status update and Customer/Project linkage
 * - Direct inline status toggle & link to Project Stage 8 (?tab=handover-subsidy)
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Landmark,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Clock,
  ExternalLink
} from 'lucide-react';
import { apiClient } from '../lib/api.js';
import {
  PageHeader,
  KpiStatCard,
  FilterBar,
  ERP_SELECT_CLASS,
  ERP_BTN_SECONDARY
} from '../components/ui/index.js';

interface SubsidyRecord {
  _id: string;
  applicationNumber: string;
  projectId?: {
    _id: string;
    projectCode: string;
    name: string;
  };
  customerId?: {
    _id: string;
    name: string;
    phone?: string;
    primaryPhone?: string;
    customerCode?: string;
    bpNumber?: string;
    billingAddress?: {
      city?: string;
      state?: string;
    };
  };
  schemeName: string;
  portalApplicationNumber?: string;
  systemCapacityKw: number;
  status: string;
  updatedAt?: string;
  createdAt: string;
}

const SUBMITTED_STATUSES = new Set([
  'CLAIM_SUBMITTED',
  'APPLIED',
  'SANCTIONED',
  'PARTIALLY_DISBURSED',
  'FULLY_DISBURSED'
]);
const DISPUTED_STATUSES = new Set(['REJECTED', 'CANCELLED']);

export const SubsidyPage: React.FC = () => {
  const [subsidies, setSubsidies] = useState<SubsidyRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'SUBMITTED' | 'DISPUTED' | 'PENDING'>('ALL');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 25;

  const fetchSubsidies = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await apiClient<any>(`/subsidies?page=${page}&limit=${limit}`);
      const list = res.applications || res.data?.applications || [];
      const count = res.total ?? res.data?.total ?? list.length;
      setSubsidies(list);
      setTotal(count);
    } catch (err: any) {
      setError(err.message || 'Failed to load subsidy statuses.');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchSubsidies();
  }, [fetchSubsidies]);

  const handleToggleStatus = async (sub: SubsidyRecord, targetStatus: 'CLAIM_SUBMITTED' | 'REJECTED') => {
    try {
      setUpdatingId(sub._id);
      setError(null);
      await apiClient(`/subsidies/${sub._id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: targetStatus })
      });
      setActionSuccess(
        `${sub.applicationNumber} marked as ${targetStatus === 'CLAIM_SUBMITTED' ? 'Subsidy Submitted' : 'Subsidy Disputed'}.`
      );
      await fetchSubsidies();
      setTimeout(() => setActionSuccess(null), 4000);
    } catch (err: any) {
      setError(err.message || 'Failed to update subsidy status.');
    } finally {
      setUpdatingId(null);
    }
  };

  const submittedCount = useMemo(
    () => subsidies.filter(s => SUBMITTED_STATUSES.has(s.status)).length,
    [subsidies]
  );
  const disputedCount = useMemo(
    () => subsidies.filter(s => DISPUTED_STATUSES.has(s.status)).length,
    [subsidies]
  );
  const pendingCount = subsidies.length - submittedCount - disputedCount;

  const filteredSubsidies = useMemo(() => {
    return subsidies.filter(sub => {
      const isSub = SUBMITTED_STATUSES.has(sub.status);
      const isDisp = DISPUTED_STATUSES.has(sub.status);
      if (statusFilter === 'SUBMITTED' && !isSub) return false;
      if (statusFilter === 'DISPUTED' && !isDisp) return false;
      if (statusFilter === 'PENDING' && (isSub || isDisp)) return false;

      if (searchTerm.trim()) {
        const q = searchTerm.trim().toLowerCase();
        const name = (sub.customerId?.name || '').toLowerCase();
        const phone = (sub.customerId?.primaryPhone || sub.customerId?.phone || '').toLowerCase();
        const bp = (sub.customerId?.bpNumber || '').toLowerCase();
        const appNo = (sub.applicationNumber || '').toLowerCase();
        const portalNo = (sub.portalApplicationNumber || '').toLowerCase();
        const projCode = (sub.projectId?.projectCode || '').toLowerCase();
        return (
          name.includes(q) ||
          phone.includes(q) ||
          bp.includes(q) ||
          appNo.includes(q) ||
          portalNo.includes(q) ||
          projCode.includes(q)
        );
      }
      return true;
    });
  }, [subsidies, statusFilter, searchTerm]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Government Subsidy Status"
        subtitle="Project-wise Subsidy tracking (Submitted vs Disputed) synced live with Stage 8"
        icon={<Landmark className="w-5 h-5" />}
      />

      {actionSuccess && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-700 dark:text-emerald-400 text-xs flex items-center justify-between shadow-sm">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span className="font-semibold">{actionSuccess}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionSuccess(null)}
            className="font-bold cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiStatCard
          label="Total Tracked"
          value={total}
          subtext="Projects in subsidy register"
          icon={<Landmark className="w-4 h-4 text-solar-500" />}
          active={statusFilter === 'ALL'}
          onClick={() => setStatusFilter('ALL')}
        />
        <KpiStatCard
          label="Subsidy Submitted"
          value={submittedCount}
          valueClassName="text-emerald-600 dark:text-emerald-400"
          subtext="Submitted on portal"
          icon={<CheckCircle2 className="w-4 h-4 text-emerald-500" />}
          active={statusFilter === 'SUBMITTED'}
          onClick={() => setStatusFilter(statusFilter === 'SUBMITTED' ? 'ALL' : 'SUBMITTED')}
        />
        <KpiStatCard
          label="Subsidy Disputed"
          value={disputedCount}
          valueClassName="text-rose-600 dark:text-rose-400"
          subtext="Dispute / Rejected"
          icon={<XCircle className="w-4 h-4 text-rose-500" />}
          active={statusFilter === 'DISPUTED'}
          onClick={() => setStatusFilter(statusFilter === 'DISPUTED' ? 'ALL' : 'DISPUTED')}
        />
        <KpiStatCard
          label="Pending"
          value={pendingCount}
          valueClassName="text-amber-600 dark:text-amber-400"
          subtext="Not submitted yet"
          icon={<Clock className="w-4 h-4 text-amber-500" />}
          active={statusFilter === 'PENDING'}
          onClick={() => setStatusFilter(statusFilter === 'PENDING' ? 'ALL' : 'PENDING')}
        />
      </div>

      <FilterBar
        searchValue={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder="Search customer name, phone, BP #, project code..."
        hasActiveFilters={Boolean(statusFilter !== 'ALL' || searchTerm)}
        onReset={() => {
          setStatusFilter('ALL');
          setSearchTerm('');
        }}
        filters={
          <>
            <select
              value={statusFilter}
              onChange={e => {
                setStatusFilter(e.target.value as 'ALL' | 'SUBMITTED' | 'DISPUTED' | 'PENDING');
                setPage(1);
              }}
              className={ERP_SELECT_CLASS}
            >
              <option value="ALL">All Statuses</option>
              <option value="SUBMITTED">Subsidy Submitted</option>
              <option value="DISPUTED">Subsidy Disputed</option>
              <option value="PENDING">Pending</option>
            </select>

            <button
              type="button"
              onClick={fetchSubsidies}
              title="Refresh"
              className={ERP_BTN_SECONDARY}
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </>
        }
      />

      <div className="bg-card border rounded-2xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-xs text-muted-foreground flex flex-col items-center justify-center space-y-2">
            <RefreshCw className="w-5 h-5 animate-spin text-solar-500" />
            <span>Loading subsidy statuses...</span>
          </div>
        ) : error ? (
          <div className="p-8 text-center text-xs text-destructive space-y-2">
            <AlertCircle className="w-5 h-5 mx-auto" />
            <p className="font-semibold">{error}</p>
            <button onClick={fetchSubsidies} className="text-xs text-solar-600 underline cursor-pointer">
              Try Again
            </button>
          </div>
        ) : filteredSubsidies.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <Landmark className="w-8 h-8 text-muted-foreground/40 mx-auto" />
            <p className="text-sm font-bold text-foreground">No subsidy records found</p>
            <p className="text-xs text-muted-foreground">
              Mark Subsidy Submitted or Disputed in any Project&apos;s Stage 8 (Handover &amp; Subsidy) tab to track it here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b bg-muted/40 text-muted-foreground font-semibold">
                  <th className="py-3 px-4">Ref #</th>
                  <th className="py-3 px-4">Customer &amp; Phone</th>
                  <th className="py-3 px-4">Project &amp; Size</th>
                  <th className="py-3 px-4">Subsidy Status</th>
                  <th className="py-3 px-4">Date &amp; Time</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredSubsidies.map(sub => {
                  const isSub = SUBMITTED_STATUSES.has(sub.status);
                  const isDisp = DISPUTED_STATUSES.has(sub.status);
                  const customerPhone = sub.customerId?.primaryPhone || sub.customerId?.phone || '';
                  const lastTs = sub.updatedAt || sub.createdAt;

                  return (
                    <tr key={sub._id} className="hover:bg-muted/30 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-foreground whitespace-nowrap">
                        <div>{sub.applicationNumber}</div>
                        {sub.portalApplicationNumber && (
                          <div className="text-[10px] font-normal text-muted-foreground">
                            {sub.portalApplicationNumber}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-foreground">
                          {sub.customerId?.name || 'Customer'}
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          {customerPhone || 'No Phone'}
                          {sub.customerId?.bpNumber ? ` • BP: ${sub.customerId.bpNumber}` : ''}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-foreground">
                          {sub.projectId?.projectCode || 'Project'}
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          {sub.systemCapacityKw || 5} kWp
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {isSub ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3" />
                            Submitted
                          </span>
                        ) : isDisp ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                            <XCircle className="w-3 h-3" />
                            Disputed
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                            <Clock className="w-3 h-3" />
                            Pending
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-[11px] text-muted-foreground whitespace-nowrap">
                        {lastTs
                          ? new Date(lastTs).toLocaleString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })
                          : '—'}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={updatingId === sub._id || isSub}
                            onClick={() => handleToggleStatus(sub, 'CLAIM_SUBMITTED')}
                            className="px-2 py-1 rounded bg-emerald-600 text-white text-[11px] font-semibold hover:bg-emerald-700 disabled:opacity-40 cursor-pointer"
                          >
                            Submitted
                          </button>
                          <button
                            type="button"
                            disabled={updatingId === sub._id || isDisp}
                            onClick={() => handleToggleStatus(sub, 'REJECTED')}
                            className="px-2 py-1 rounded bg-red-600 text-white text-[11px] font-semibold hover:bg-red-700 disabled:opacity-40 cursor-pointer"
                          >
                            Disputed
                          </button>
                          {sub.projectId?._id && (
                            <Link
                              to={`/projects/${sub.projectId._id}?tab=handover-subsidy`}
                              className="inline-flex items-center space-x-1 px-2 py-1 rounded bg-secondary hover:bg-secondary/80 text-foreground text-[11px] font-semibold border"
                            >
                              <span>Project</span>
                              <ExternalLink className="w-3 h-3 text-solar-500" />
                            </Link>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {total > limit && (
          <div className="p-4 border-t flex items-center justify-between text-xs text-muted-foreground">
            <span>
              Showing {(page - 1) * limit + 1} to {Math.min(page * limit, total)} of {total}
            </span>
            <div className="flex items-center space-x-1">
              <button
                disabled={page === 1}
                onClick={() => setPage(p => Math.max(1, p - 1))}
                className="p-1.5 rounded border hover:bg-muted disabled:opacity-50"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-2 font-medium">Page {page}</span>
              <button
                disabled={page * limit >= total}
                onClick={() => setPage(p => p + 1)}
                className="p-1.5 rounded border hover:bg-muted disabled:opacity-50"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
