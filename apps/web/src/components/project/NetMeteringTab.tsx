/**
 * INS Solar Business Management Software — Net Metering Project Tab
 *
 * Streamlined Stage 6 Net Metering File Upload & Status tracking:
 * - Shows clear Uploaded vs Pending Upload status synchronized with /net-metering and Document Vault
 * - Allows 1-click Net Metering file upload (PDF/image) with zero redundant DISCOM sub-workflows
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  Zap,
  Clock,
  AlertCircle,
  FileText,
  Upload,
  CheckCircle2,
  X,
  ExternalLink
} from 'lucide-react';
import { apiClient, getFullApiUrl } from '../../lib/api.js';

interface NetMeteringTabProps {
  projectId: string;
  customerId?: string;
  isTerminal?: boolean;
  defaultConsumerNumber?: string;
  defaultCapacityKwp?: number;
}

interface ApplicationDoc {
  id: string;
  documentType: string;
  title: string;
  isRequired: boolean;
  status: string;
  storageKey?: string;
  fileName?: string;
  uploadedAt?: string;
  rejectionReason?: string;
}

interface NetMeteringApp {
  _id: string;
  applicationNumber: string;
  discomName: string;
  consumerNumber: string;
  proposedCapacityKw?: number;
  status: string;
  documents: ApplicationDoc[];
  updatedAt?: string;
  createdAt: string;
}

export const NetMeteringTab: React.FC<NetMeteringTabProps> = ({
  projectId,
  customerId,
  isTerminal = false,
  defaultConsumerNumber = '',
  defaultCapacityKwp
}) => {
  const [selectedApp, setSelectedApp] = useState<NetMeteringApp | null>(null);
  const [vaultNetDocs, setVaultNetDocs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Upload Modal State
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadDocType, setUploadDocType] = useState<string>('OTHER');
  const [uploadFileForm, setUploadFileForm] = useState({
    fileName: 'net_metering_document.pdf',
    mimeType: 'application/pdf',
    fileSize: 1024 * 250,
    consumerNumber: defaultConsumerNumber || '',
    discomName: 'CSPDCL'
  });

  useEffect(() => {
    setUploadFileForm(prev => ({
      ...prev,
      consumerNumber: prev.consumerNumber || defaultConsumerNumber || ''
    }));
  }, [defaultConsumerNumber]);

  const fetchApplications = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [nmRes, docsRes] = await Promise.all([
        apiClient<any>(`/net-metering?projectId=${projectId}`),
        customerId
          ? apiClient<any>(`/documents?customerId=${customerId}&category=NET_METERING_DOC&limit=20`).catch(
              () => null
            )
          : Promise.resolve(null)
      ]);
      const apps =
        nmRes?.applications || nmRes?.data?.applications || (Array.isArray(nmRes) ? nmRes : []);
      setSelectedApp(apps.length > 0 ? apps[0]! : null);

      const vaultList = Array.isArray(docsRes)
        ? docsRes
        : docsRes?.items || docsRes?.documents || [];
      setVaultNetDocs(
        vaultList.filter((d: any) => {
          if (d.isArchived || d.reviewStatus === 'REJECTED') return false;
          const slotId = d.metadata?.checklistSlotId;
          if (slotId && slotId !== 'net_metering_agreement') return false;
          return true;
        })
      );
    } catch (err: any) {
      setError(err.message || 'Failed to load net metering status.');
    } finally {
      setLoading(false);
    }
  }, [projectId, customerId]);

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  const openUploadModal = (docType = 'OTHER', suggestedName = 'net_metering_document.pdf') => {
    setError(null);
    setSelectedFile(null);
    setUploadDocType(docType);
    setUploadFileForm({
      fileName: suggestedName,
      mimeType: 'application/pdf',
      fileSize: 1024 * 250,
      consumerNumber: selectedApp?.consumerNumber || defaultConsumerNumber || '',
      discomName: selectedApp?.discomName || 'CSPDCL'
    });
    setShowUploadModal(true);
  };

  const handleUploadDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setUploading(true);
      setError(null);
      setSuccessMsg(null);

      let targetApp = selectedApp;
      if (!targetApp) {
        const created: any = await apiClient('/net-metering', {
          method: 'POST',
          body: JSON.stringify({
            projectId,
            discomName: uploadFileForm.discomName.trim() || 'CSPDCL',
            consumerNumber: uploadFileForm.consumerNumber.trim() || defaultConsumerNumber || 'BP-PENDING',
            sanctionedLoadKw: Number(defaultCapacityKwp) || 5,
            proposedCapacityKw: Number(defaultCapacityKwp) || 5
          })
        });
        targetApp = created?.data || created;
      }

      if (!targetApp?._id) {
        throw new Error('Could not initialize Net Metering record.');
      }

      const finalFileName =
        selectedFile?.name || uploadFileForm.fileName.trim() || 'net_metering_document.pdf';
      const finalMimeType = selectedFile?.type || uploadFileForm.mimeType || 'application/pdf';
      const finalSize = selectedFile?.size || uploadFileForm.fileSize || 1024 * 250;
      const safeKey = `evidence/documents/net-metering/${targetApp._id}/${uploadDocType}/${Date.now()}-${finalFileName.replace(/[^a-zA-Z0-9.-]/g, '_')}`;

      // 1. Register upload on Net Metering record so /net-metering & Project Stage 6 sync immediately
      await apiClient(`/net-metering/${targetApp._id}/documents`, {
        method: 'POST',
        body: JSON.stringify({
          documentType: uploadDocType || 'OTHER',
          storageKey: safeKey,
          fileName: finalFileName,
          fileSize: finalSize,
          mimeType: finalMimeType
        })
      });

      // 2. If a physical file was chosen and customerId is known, also store actual file in Document Vault
      if (selectedFile && customerId) {
        const vaultDoc: any = await apiClient('/documents', {
          method: 'POST',
          body: JSON.stringify({
            originalFilename: finalFileName,
            safeDisplayName: `Net Metering File - ${finalFileName}`,
            category: 'NET_METERING_DOC',
            accessClassification: 'CUSTOMER_VISIBLE',
            mimeType: finalMimeType,
            fileSizeBytes: finalSize,
            customerId,
            projectId,
            relatedEntityType: 'Project',
            relatedEntityId: projectId,
            metadata: {
              source: 'NET_METERING_TAB',
              applicationNumber: targetApp.applicationNumber
            }
          })
        });
        const vaultDocId = vaultDoc?._id || vaultDoc?.id;
        if (vaultDocId) {
          const csrfToken = document.cookie.match(new RegExp('(^| )XSRF-TOKEN=([^;]+)'))?.[2];
          await fetch(getFullApiUrl(`/documents/${vaultDocId}/content`), {
            method: 'PUT',
            credentials: 'include',
            headers: {
              'Content-Type': finalMimeType,
              ...(csrfToken ? { 'X-CSRF-Token': decodeURIComponent(csrfToken) } : {})
            },
            body: selectedFile
          });
        }
      }

      setSuccessMsg('Net Metering file uploaded and status synced.');
      setShowUploadModal(false);
      await fetchApplications();
    } catch (err: any) {
      setSuccessMsg(null);
      setError(err.message || 'Failed to upload Net Metering file.');
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-muted-foreground flex items-center justify-center space-x-2">
        <Clock className="w-5 h-5 animate-spin text-solar-500" />
        <span>Loading net metering status...</span>
      </div>
    );
  }

  const uploadedNmaDocs = (selectedApp?.documents || []).filter(
    d => d.status && d.status !== 'REQUIRED' && d.status !== 'REJECTED'
  );
  const totalUploadedCount = uploadedNmaDocs.length + vaultNetDocs.length;
  const isUploaded = totalUploadedCount > 0;

  return (
    <div className="space-y-6">
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl flex items-center justify-between text-xs shadow-sm">
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button type="button" onClick={() => setError(null)} className="font-bold ml-4 cursor-pointer">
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
          <button type="button" onClick={() => setSuccessMsg(null)} className="font-bold ml-4 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Net Metering File Status Card */}
      <div className="bg-card border rounded-xl p-5 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-lg bg-solar-500/10 border border-solar-500/30 flex items-center justify-center text-solar-600 shrink-0">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-base font-bold text-foreground">
                  {selectedApp?.applicationNumber || 'Net Metering File Upload'}
                </h2>
                {isUploaded ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Uploaded
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
                    <Clock className="w-3.5 h-3.5" />
                    Pending Upload
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Consumer / BP No:{' '}
                <strong className="font-mono text-foreground">
                  {selectedApp?.consumerNumber || defaultConsumerNumber || '—'}
                </strong>
                {selectedApp?.discomName ? (
                  <>
                    {' • '}DISCOM: <strong className="text-foreground">{selectedApp.discomName}</strong>
                  </>
                ) : null}
              </p>
            </div>
          </div>

          {!isTerminal && (
            <button
              type="button"
              onClick={() => openUploadModal('OTHER', 'net_metering_document.pdf')}
              className="inline-flex items-center px-4 py-2 rounded-lg bg-solar-600 hover:bg-solar-700 text-white text-xs font-bold transition-colors shadow-sm cursor-pointer shrink-0"
            >
              <Upload className="w-4 h-4 mr-1.5" />
              {isUploaded ? 'Upload / Add Net Metering File' : 'Upload Net Metering File'}
            </button>
          )}
        </div>

        {/* Uploaded Net Metering Files List */}
        {!isUploaded ? (
          <div className="p-8 text-center bg-muted/20 border border-dashed rounded-xl space-y-2.5">
            <FileText className="w-8 h-8 text-amber-500/70 mx-auto" />
            <p className="text-sm font-semibold text-foreground">Net Metering File Pending Upload</p>
            <p className="text-xs text-muted-foreground max-w-md mx-auto">
              Upload the Net Metering file to mark Stage 6 as Uploaded and unlock Stage 7 (Final Payment).
            </p>
          </div>
        ) : (
          <div className="divide-y text-xs">
            {uploadedNmaDocs.map(doc => (
              <div key={doc.id} className="py-3 flex items-center justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <div className="font-semibold text-foreground truncate">
                    {doc.fileName || doc.title}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {doc.title}
                    {doc.uploadedAt
                      ? ` • Uploaded ${new Date(doc.uploadedAt).toLocaleString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}`
                      : ''}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    ✓ Uploaded
                  </span>
                  {!isTerminal && (
                    <button
                      type="button"
                      onClick={() => openUploadModal(doc.documentType || 'OTHER', doc.fileName || 'net_metering_document.pdf')}
                      className="px-2.5 py-1 rounded bg-secondary text-secondary-foreground hover:bg-secondary/80 text-[11px] font-semibold flex items-center cursor-pointer"
                    >
                      <Upload className="w-3 h-3 mr-1" />
                      Replace
                    </button>
                  )}
                </div>
              </div>
            ))}

            {vaultNetDocs.map((vdoc: any) => (
              <div key={vdoc._id} className="py-3 flex items-center justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <div className="font-semibold text-foreground truncate">
                    {vdoc.safeDisplayName || vdoc.originalFilename}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    Document Vault • {vdoc.originalFilename}
                    {vdoc.createdAt
                      ? ` • Uploaded ${new Date(vdoc.createdAt).toLocaleString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}`
                      : ''}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    ✓ Uploaded
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        const res = await apiClient<{ downloadUrl?: string; viewUrl?: string }>(
                          `/documents/${vdoc._id}/access-url`
                        );
                        const targetUrl = res?.viewUrl || res?.downloadUrl;
                        if (targetUrl) window.open(targetUrl, '_blank', 'noopener,noreferrer');
                      } catch (err: any) {
                        setError(err?.message || 'Could not open file.');
                      }
                    }}
                    className="px-2.5 py-1 rounded bg-secondary text-secondary-foreground hover:bg-secondary/80 text-[11px] font-semibold flex items-center cursor-pointer"
                  >
                    <ExternalLink className="w-3 h-3 mr-1" />
                    View
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Upload Net Metering File Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
          <div className="bg-card border rounded-2xl w-full max-w-md shadow-xl overflow-hidden max-h-[92vh] flex flex-col animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between p-5 border-b">
              <h3 className="font-bold text-sm text-foreground">Upload Net Metering File</h3>
              <button
                type="button"
                onClick={() => setShowUploadModal(false)}
                className="text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleUploadDocument} className="p-5 space-y-4 text-xs">
              {!selectedApp && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="font-semibold text-foreground">DISCOM</label>
                    <input
                      type="text"
                      required
                      value={uploadFileForm.discomName}
                      onChange={e =>
                        setUploadFileForm({ ...uploadFileForm, discomName: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-background border rounded-lg"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-semibold text-foreground">Consumer / BP No.</label>
                    <input
                      type="text"
                      required
                      value={uploadFileForm.consumerNumber}
                      onChange={e =>
                        setUploadFileForm({ ...uploadFileForm, consumerNumber: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-background border rounded-lg font-mono"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1">
                <label className="font-semibold text-foreground">Select File (PDF / Image)</label>
                <input
                  type="file"
                  accept=".pdf,image/*"
                  onChange={e => {
                    const f = e.target.files?.[0];
                    if (f) {
                      setSelectedFile(f);
                      setUploadFileForm(prev => ({
                        ...prev,
                        fileName: f.name,
                        mimeType: f.type || 'application/pdf',
                        fileSize: f.size || 1024
                      }));
                    }
                  }}
                  className="w-full px-3 py-2 bg-background border rounded-lg text-xs cursor-pointer"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-foreground">File Name</label>
                <input
                  type="text"
                  required
                  value={uploadFileForm.fileName}
                  onChange={e => setUploadFileForm({ ...uploadFileForm, fileName: e.target.value })}
                  className="w-full px-3 py-2 bg-background border rounded-lg"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  className="px-4 py-2 border rounded-lg text-foreground hover:bg-muted cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploading}
                  className="px-4 py-2 bg-solar-600 text-white rounded-lg hover:bg-solar-700 font-semibold disabled:opacity-50 cursor-pointer"
                >
                  {uploading ? 'Uploading...' : 'Upload & Mark Uploaded'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
