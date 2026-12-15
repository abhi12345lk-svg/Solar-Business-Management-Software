/**
 * INS Solar Business Management Software — Subsidy Project Tab
 *
 * Streamlined Stage 8 Government Subsidy Status tracking:
 * - Zero manual create forms or sanction/DBT clutter
 * - Direct 1-click "Subsidy Submitted" / "Subsidy Disputed" status buttons
 * - Auto-initializes project subsidy record on first status click and records exact Date & Time
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  Landmark,
  Clock,
  AlertCircle,
  CheckCircle2,
  XCircle,
  X
} from 'lucide-react';
import { apiClient } from '../../lib/api.js';

interface SubsidyTabProps {
  projectId: string;
  isTerminal?: boolean;
  defaultCapacityKwp?: number;
}

interface SubsidyApp {
  _id: string;
  applicationNumber: string;
  projectId: string;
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

export const SubsidyTab: React.FC<SubsidyTabProps> = ({
  projectId,
  isTerminal = false,
  defaultCapacityKwp
}) => {
  const [selectedApp, setSelectedApp] = useState<SubsidyApp | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const fetchApplications = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await apiClient<any>(`/subsidies?projectId=${projectId}`);
      const apps = res.applications || res.data?.applications || (Array.isArray(res) ? res : []);
      setSelectedApp(apps.length > 0 ? apps[0]! : null);
    } catch (err: any) {
      setError(err.message || 'Failed to load subsidy status.');
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  const handleSetSubsidyStatus = async (targetStatus: 'CLAIM_SUBMITTED' | 'REJECTED') => {
    try {
      setSubmitting(true);
      setError(null);
      setSuccessMsg(null);

      let targetAppId = selectedApp?._id;
      if (!targetAppId) {
        const createdRes: any = await apiClient('/subsidies', {
          method: 'POST',
          body: JSON.stringify({
            projectId,
            schemeName: 'PM_SURYA_GHAR_MUFT_BIJLI_YOJANA',
            systemCapacityKw: Number(defaultCapacityKwp) || 5,
            estimatedAmountPaise: 7800000,
            requestedAmountPaise: 7800000
          })
        });
        const created = createdRes?.data || createdRes;
        targetAppId = created?._id || created?.id;
      }

      if (!targetAppId) {
        throw new Error('Could not initialize subsidy status record.');
      }

      await apiClient(`/subsidies/${targetAppId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: targetStatus })
      });

      setSuccessMsg(
        targetStatus === 'CLAIM_SUBMITTED'
          ? 'Subsidy status updated to Submitted.'
          : 'Subsidy status updated to Disputed.'
      );
      await fetchApplications();
    } catch (err: any) {
      setError(err.message || 'Failed to update subsidy status.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-muted-foreground flex items-center justify-center space-x-2">
        <Clock className="w-5 h-5 animate-spin text-solar-500" />
        <span>Loading subsidy status...</span>
      </div>
    );
  }

  const currentStatus = selectedApp?.status || 'NOT_SUBMITTED';
  const isSubmitted = SUBMITTED_STATUSES.has(currentStatus);
  const isDisputed = DISPUTED_STATUSES.has(currentStatus);
  const lastUpdatedTs = selectedApp?.updatedAt || selectedApp?.createdAt;

  return (
    <div className="space-y-4">
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl flex items-center justify-between text-xs shadow-sm">
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError(null)}
            className="font-bold hover:text-rose-900 ml-4 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-xl flex items-center justify-between text-xs shadow-sm">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMsg(null)}
            className="font-bold hover:text-emerald-900 ml-4 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="bg-card border rounded-xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start space-x-3">
          <div className="w-10 h-10 rounded-lg bg-solar-500/10 border border-solar-500/30 flex items-center justify-center text-solar-600 shrink-0">
            <Landmark className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="text-base font-extrabold text-foreground tracking-tight">
                {selectedApp?.applicationNumber || 'Government Subsidy Status'}
              </span>
              {isSubmitted ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Subsidy Submitted
                </span>
              ) : isDisputed ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-200">
                  <XCircle className="w-3.5 h-3.5" />
                  Subsidy Disputed
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
                  <Clock className="w-3.5 h-3.5" />
                  Not Submitted
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Scheme: <strong className="text-foreground">PM Surya Ghar Muft Bijli Yojana</strong>
              {selectedApp?.portalApplicationNumber
                ? ` • Portal Ref: ${selectedApp.portalApplicationNumber}`
                : ''}
            </p>
            <p className="text-[11px] text-muted-foreground">
              Last Updated:{' '}
              <span className="font-medium text-foreground">
                {lastUpdatedTs
                  ? new Date(lastUpdatedTs).toLocaleString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })
                  : 'Pending selection'}
              </span>
            </p>
          </div>
        </div>

        {!isTerminal && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleSetSubsidyStatus('CLAIM_SUBMITTED')}
              disabled={submitting || isSubmitted}
              className="px-3.5 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 disabled:opacity-50 transition-colors cursor-pointer"
            >
              Subsidy Submitted
            </button>
            <button
              type="button"
              onClick={() => handleSetSubsidyStatus('REJECTED')}
              disabled={submitting || isDisputed}
              className="px-3.5 py-2 rounded-lg bg-red-600 text-white text-xs font-bold hover:bg-red-700 disabled:opacity-50 transition-colors cursor-pointer"
            >
              Subsidy Disputed
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
