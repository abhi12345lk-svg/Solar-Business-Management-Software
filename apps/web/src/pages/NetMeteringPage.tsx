/**
 * INS Solar Business Management Software — Net Metering Register Page
 *
 * Clean File Upload Status register synchronized with Project Stage 6 (Net Metering):
 * - Displays whether Net Metering document has been Uploaded or is Pending Upload per project
 * - Search, filter (All / Uploaded / Pending Upload), pagination, and direct link to project tab
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Zap,
  Clock,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { apiClient } from '../lib/api.js';
import {
  PageHeader,
  KpiStatCard,
  FilterBar,
  ERP_SELECT_CLASS
} from '../components/ui/index.js';

interface NetMeteringRecord {
  _id: string;
  applicationNumber: string;
  projectId: {
    _id: string;
    projectCode: string;
    name: string;
  };
  customerId: {
    _id: string;
    name: string;
    phone?: string;
  };
  discomName: string;
  division?: string;
  consumerNumber: string;
  status: string;
  documents?: Array<{
    id?: string;
    status: string;
    uploadedAt?: string;
  }>;
  updatedAt?: string;
  createdAt: string;
}

export const NetMeteringPage: React.FC = () => {
  const [applications, setApplications] = useState<NetMeteringRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [uploadFilter, setUploadFilter] = useState<'ALL' | 'UPLOADED' | 'PENDING'>('ALL');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 15;

  const fetchApplications = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      let query = `/net-metering?page=${page}&limit=${limit}`;
      if (searchTerm) query += `&search=${encodeURIComponent(searchTerm)}`;

      const res = await apiClient<any>(query);
      const list = res.applications || res.data?.applications || [];
      const count = res.total ?? res.data?.total ?? list.length;
      setApplications(list);
      setTotal(count);
    } catch (err: any) {
      setError(err.message || 'Failed to load net metering status.');
    } finally {
      setLoading(false);
    }
  }, [page, searchTerm]);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  const getUploadedCount = (app: NetMeteringRecord) =>
    (app.documents || []).filter(
      d => d.status && d.status !== 'REQUIRED' && d.status !== 'REJECTED'
    ).length;

  const uploadedCount = useMemo(
    () => applications.filter(a => getUploadedCount(a) > 0).length,
    [applications]
  );
  const pendingCount = applications.length - uploadedCount;

  const filteredApplications = useMemo(() => {
    return applications.filter(app => {
      const hasFiles = getUploadedCount(app) > 0;
      if (uploadFilter === 'UPLOADED') return hasFiles;
      if (uploadFilter === 'PENDING') return !hasFiles;
      return true;
    });
  }, [applications, uploadFilter]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Net Metering Applications"
        subtitle="Project-wise Net Metering document upload status (Uploaded vs Pending Upload)"
        icon={<Zap className="w-5 h-5" />}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiStatCard
          label="Total Projects"
          value={total}
          subtext="Linked net metering records"
          icon={<Zap className="w-4 h-4 text-solar-500" />}
        />
        <KpiStatCard
          label="Files Uploaded"
          value={uploadedCount}
          valueClassName="text-emerald-600 dark:text-emerald-400"
          subtext="Net metering document received"
          icon={<CheckCircle2 className="w-4 h-4 text-emerald-500" />}
        />
        <KpiStatCard
          label="Pending Upload"
          value={pendingCount}
          valueClassName="text-amber-600 dark:text-amber-400"
          subtext="Awaiting net metering file"
          icon={<Clock className="w-4 h-4 text-amber-500" />}
        />
      </div>

      <FilterBar
        searchValue={searchTerm}
        onSearchChange={val => {
          setSearchTerm(val);
          setPage(1);
        }}
        searchPlaceholder="Search by consumer #, BP number, or application..."
        hasActiveFilters={Boolean(searchTerm || uploadFilter !== 'ALL')}
        onReset={() => {
          setSearchTerm('');
          setUploadFilter('ALL');
          setPage(1);
        }}
        filters={
          <select
            value={uploadFilter}
            onChange={e => {
              setUploadFilter(e.target.value as 'ALL' | 'UPLOADED' | 'PENDING');
              setPage(1);
            }}
            className={ERP_SELECT_CLASS}
          >
            <option value="ALL">All Statuses</option>
            <option value="UPLOADED">Uploaded</option>
            <option value="PENDING">Pending Upload</option>
          </select>
        }
      />

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="bg-card border rounded-xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-muted-foreground text-xs flex items-center justify-center space-x-2">
            <Clock className="w-5 h-5 animate-spin text-solar-500" />
            <span>Loading net metering records...</span>
          </div>
        ) : filteredApplications.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <Zap className="w-8 h-8 text-muted-foreground/40 mx-auto" />
            <p className="text-sm font-semibold text-foreground">No net metering records found</p>
            <p className="text-xs text-muted-foreground">
              Upload a Net Metering file inside any Project (Stage 6) to track its status here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/50 border-b text-muted-foreground font-semibold">
                <tr>
                  <th className="py-3 px-4">Application #</th>
                  <th className="py-3 px-4">Project &amp; Customer</th>
                  <th className="py-3 px-4">Consumer / BP #</th>
                  <th className="py-3 px-4">File Upload Status</th>
                  <th className="py-3 px-4">Last Updated</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filteredApplications.map(app => {
                  const uploadedFiles = getUploadedCount(app);
                  const latestUploadDate =
                    app.documents
                      ?.filter(d => d.uploadedAt)
                      .sort(
                        (a, b) =>
                          new Date(b.uploadedAt!).getTime() - new Date(a.uploadedAt!).getTime()
                      )[0]?.uploadedAt ||
                    app.updatedAt ||
                    app.createdAt;

                  return (
                    <tr key={app._id} className="hover:bg-muted/30 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-foreground whitespace-nowrap">
                        {app.applicationNumber}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-foreground">
                          {app.projectId?.name || app.projectId?.projectCode || 'Project'}
                        </div>
                        <span className="text-muted-foreground text-[11px]">
                          {app.customerId?.name || 'Customer'}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono font-semibold text-foreground whitespace-nowrap">
                        {app.consumerNumber}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {uploadedFiles > 0 ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3" />
                            Uploaded ({uploadedFiles})
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800 border border-amber-200">
                            <Clock className="w-3 h-3" />
                            Pending Upload
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-[11px] text-muted-foreground whitespace-nowrap">
                        {latestUploadDate
                          ? new Date(latestUploadDate).toLocaleString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })
                          : '—'}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {app.projectId?._id && (
                          <Link
                            to={`/projects/${app.projectId._id}?tab=net-metering`}
                            className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-secondary hover:bg-secondary/80 text-foreground font-semibold text-xs border transition-colors whitespace-nowrap"
                          >
                            <span>Open Net Metering</span>
                            <ExternalLink className="w-3 h-3 text-solar-500" />
                          </Link>
                        )}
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
              Showing {(page - 1) * limit + 1} to {Math.min(page * limit, total)} of {total}{' '}
              records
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
