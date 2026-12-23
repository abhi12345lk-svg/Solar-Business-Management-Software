/**
 * Rarebox Solar — Project Required Documents Checklist (7 Upload Slots)
 *
 * Persists every uploaded file (image or PDF/document) as a real Document Vault record
 * linked to both projectId and customerId, storing binary bytes via the configured
 * storage adapter (Cloudinary on both local & Vercel when configured).
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  Upload,
  Eye,
  Download,
  FileText,
  CheckCircle2,
  Clock,
  Loader2,
  AlertCircle,
  RefreshCw,
  X,
  Image as ImageIcon,
  Trash2
} from 'lucide-react';
import {
  DocumentCategory,
  DocumentAccessClassification,
  ALLOWED_MIME_TYPES
} from '@ins-solar/shared';
import { apiClient, getFullApiUrl } from '../../lib/api.js';
import { useAuth } from '../../context/AuthContext.js';

export interface ProjectDocumentSlot {
  number: number;
  key: string;
  title: string;
  subtitle: string;
  category: DocumentCategory;
}

export const PROJECT_DOCUMENT_SLOTS: ProjectDocumentSlot[] = [
  {
    number: 1,
    key: 'DCR_UPLOAD',
    title: 'DCR Upload',
    subtitle: 'Domestic Content Requirement (DCR) certificate for solar panels',
    category: DocumentCategory.SUBSIDY_DOC
  },
  {
    number: 2,
    key: 'FEASIBILITY_DOC',
    title: 'Feasibility Document',
    subtitle: 'DISCOM technical feasibility approval document',
    category: DocumentCategory.NET_METERING_DOC
  },
  {
    number: 3,
    key: 'APPLICATION_ACKNOWLEDGEMENT',
    title: 'Application Acknowledgement',
    subtitle: 'PM Surya Ghar / DISCOM application acknowledgement slip',
    category: DocumentCategory.NET_METERING_DOC
  },
  {
    number: 4,
    key: 'E_TOKEN',
    title: 'E-Token',
    subtitle: 'Generated e-token receipt for inspection / net metering',
    category: DocumentCategory.NET_METERING_DOC
  },
  {
    number: 5,
    key: 'DIGITAL_APPROVAL_LETTER',
    title: 'Digital Approval Letter',
    subtitle: 'Official DISCOM digital approval / sanction letter',
    category: DocumentCategory.NET_METERING_DOC
  },
  {
    number: 6,
    key: 'SITE_VISIT_REPORT',
    title: 'Site Visit Report',
    subtitle: 'Signed field site visit / inspection verification report',
    category: DocumentCategory.INSTALLATION_QUALITY
  },
  {
    number: 7,
    key: 'NET_METERING_AGREEMENT',
    title: 'Net Metering Agreement',
    subtitle: 'Signed bi-directional net metering agreement with DISCOM',
    category: DocumentCategory.NET_METERING_DOC
  }
];

// Keep single-request uploads safely below Vercel's 4.5 MB serverless request body limit
const MAX_VERCEL_SAFE_BYTES = 4.2 * 1024 * 1024;
const IMAGE_COMPRESS_THRESHOLD_BYTES = 1.4 * 1024 * 1024;
const MAX_IMAGE_DIMENSION = 1800;

const EXT_TO_MIME: Record<string, string> = {
  pdf: 'application/pdf',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  txt: 'text/plain',
  csv: 'text/csv'
};

const MIME_TO_EXT: Record<string, string> = {
  'application/pdf': 'pdf',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'text/plain': 'txt',
  'text/csv': 'csv'
};

function getCsrfToken(): string | null {
  const match = document.cookie.match(new RegExp('(^| )XSRF-TOKEN=([^;]+)'));
  return match ? decodeURIComponent(match[2] || '') : null;
}

function resolveMimeType(file: File): string {
  if (file.type && (ALLOWED_MIME_TYPES as readonly string[]).includes(file.type)) {
    return file.type;
  }
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  return EXT_TO_MIME[ext] || file.type || 'application/octet-stream';
}

function ensureFilenameExtension(filename: string, mimeType: string): string {
  const requiredExt = MIME_TO_EXT[mimeType];
  if (!requiredExt) return filename;
  const cleanName = filename.trim() || `document.${requiredExt}`;
  const lower = cleanName.toLowerCase();
  if (mimeType === 'image/jpeg' && (lower.endsWith('.jpg') || lower.endsWith('.jpeg'))) {
    return cleanName;
  }
  if (lower.endsWith(`.${requiredExt}`)) {
    return cleanName;
  }
  const base = cleanName.replace(/\.[^.]+$/, '');
  return `${base}.${requiredExt}`;
}

function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function prepareUploadPayload(
  file: File
): Promise<{ blob: Blob; mimeType: string; filename: string }> {
  const initialMime = resolveMimeType(file);
  if (!(ALLOWED_MIME_TYPES as readonly string[]).includes(initialMime)) {
    throw new Error(
      'Unsupported file format. Please upload PDF, JPG, PNG, WEBP, DOCX, XLSX, CSV, or TXT.'
    );
  }

  // Compress large camera images client-side while preserving exact natural aspect ratio
  if (initialMime.startsWith('image/') && file.size > IMAGE_COMPRESS_THRESHOLD_BYTES) {
    const compressed = await new Promise<Blob | null>(resolve => {
      const reader = new FileReader();
      reader.onload = ev => {
        const img = new Image();
        img.onload = () => {
          let width = img.naturalWidth;
          let height = img.naturalHeight;
          if (width > MAX_IMAGE_DIMENSION || height > MAX_IMAGE_DIMENSION) {
            if (width >= height) {
              height = Math.round((height * MAX_IMAGE_DIMENSION) / width);
              width = MAX_IMAGE_DIMENSION;
            } else {
              width = Math.round((width * MAX_IMAGE_DIMENSION) / height);
              height = MAX_IMAGE_DIMENSION;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) return resolve(null);
          ctx.drawImage(img, 0, 0, width, height);
          canvas.toBlob(blob => resolve(blob), 'image/jpeg', 0.84);
        };
        img.onerror = () => resolve(null);
        img.src = ev.target?.result as string;
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    });

    if (compressed && compressed.size < file.size) {
      if (compressed.size > MAX_VERCEL_SAFE_BYTES) {
        throw new Error(
          `Image is still too large after optimization (${formatBytes(compressed.size)}). Please select a file under 4.2 MB.`
        );
      }
      return {
        blob: compressed,
        mimeType: 'image/jpeg',
        filename: ensureFilenameExtension(file.name, 'image/jpeg')
      };
    }
  }

  if (file.size > MAX_VERCEL_SAFE_BYTES) {
    throw new Error(
      `File is too large (${formatBytes(file.size)}). Please upload a file under 4.2 MB for reliable upload on both local and Vercel.`
    );
  }

  return {
    blob: file,
    mimeType: initialMime,
    filename: ensureFilenameExtension(file.name, initialMime)
  };
}

interface SignedUrls {
  viewUrl: string;
  downloadUrl: string;
}

interface ProjectDocumentsChecklistProps {
  projectId: string;
  customerId?: string;
  projectCode?: string;
  customerName?: string;
}

export const ProjectDocumentsChecklist: React.FC<ProjectDocumentsChecklistProps> = ({
  projectId,
  customerId,
  projectCode,
  customerName
}) => {
  const { hasPermission } = useAuth();
  const canUpload = hasPermission('document:upload');
  const canRemove = hasPermission('document:archive');

  const [slotDocs, setSlotDocs] = useState<Record<string, any>>({});
  const [signedUrls, setSignedUrls] = useState<Record<string, SignedUrls>>({});
  const [loading, setLoading] = useState(true);
  const [uploadingSlot, setUploadingSlot] = useState<string | null>(null);
  const [removingSlot, setRemovingSlot] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [previewModal, setPreviewModal] = useState<{
    title: string;
    filename: string;
    mimeType: string;
    viewUrl: string;
    downloadUrl: string;
  } | null>(null);

  const loadChecklistDocs = useCallback(async () => {
    if (!projectId) return;
    try {
      setLoading(true);
      setError(null);

      const res: any = await apiClient<any>(
        `/documents?projectId=${encodeURIComponent(projectId)}&isArchived=false&isLatestVersion=true&limit=100`
      );
      const items: any[] = Array.isArray(res)
        ? res
        : res?.items || res?.documents || res?.data || [];

      const bySlot: Record<string, any> = {};
      for (const doc of items) {
        const slotKey = doc?.metadata?.slotKey;
        if (!slotKey) continue;
        // Items are sorted newest-first; keep the newest doc for each slot
        if (!bySlot[slotKey]) {
          bySlot[slotKey] = doc;
        }
      }
      setSlotDocs(bySlot);

      // Fetch fresh signed view/download URLs in parallel so thumbnails and previews work everywhere
      const entries = await Promise.all(
        Object.entries(bySlot).map(async ([slotKey, doc]) => {
          try {
            const urlRes: any = await apiClient<any>(`/documents/${doc._id}/access-url`);
            const rawView = urlRes?.viewUrl || urlRes?.downloadUrl || '';
            const rawDownload = urlRes?.downloadUrl || urlRes?.viewUrl || '';
            if (!rawView) return null;
            return [
              slotKey,
              {
                viewUrl: getFullApiUrl(rawView),
                downloadUrl: getFullApiUrl(rawDownload)
              }
            ] as const;
          } catch {
            return null;
          }
        })
      );

      const nextUrls: Record<string, SignedUrls> = {};
      for (const entry of entries) {
        if (entry) nextUrls[entry[0]] = entry[1];
      }
      setSignedUrls(nextUrls);
    } catch (err: any) {
      setError(err?.message || 'Failed to load project documents.');
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    void loadChecklistDocs();
  }, [loadChecklistDocs]);

  const handleUpload = async (slot: ProjectDocumentSlot, file: File) => {
    setError(null);
    setSuccessMsg(null);
    setUploadingSlot(slot.key);

    try {
      const prepared = await prepareUploadPayload(file);
      const existingDoc = slotDocs[slot.key];
      const safeDisplayName = `${slot.number}. ${slot.title}${projectCode ? ` - ${projectCode}` : ''}`;

      const metadata = {
        source: 'PROJECT_DOCUMENTS_CHECKLIST',
        slotKey: slot.key,
        slotNumber: slot.number,
        slotTitle: slot.title
      };

      let targetDoc: any;
      if (existingDoc?._id) {
        // Upload as a new version so history is preserved and works without archive/delete role
        targetDoc = await apiClient<any>(`/documents/${existingDoc._id}/new-version`, {
          method: 'POST',
          body: JSON.stringify({
            originalFilename: prepared.filename,
            safeDisplayName,
            mimeType: prepared.mimeType,
            fileSizeBytes: prepared.blob.size,
            metadata
          })
        });
      } else {
        targetDoc = await apiClient<any>('/documents', {
          method: 'POST',
          body: JSON.stringify({
            originalFilename: prepared.filename,
            safeDisplayName,
            category: slot.category,
            accessClassification: DocumentAccessClassification.CUSTOMER_VISIBLE,
            mimeType: prepared.mimeType,
            fileSizeBytes: prepared.blob.size,
            projectId,
            ...(customerId ? { customerId } : {}),
            metadata
          })
        });
      }

      const docId = targetDoc?._id || targetDoc?.id;
      if (!docId) {
        throw new Error('Server did not return a document ID.');
      }

      const csrfToken = getCsrfToken();
      const uploadRes = await fetch(getFullApiUrl(`/documents/${docId}/content`), {
        method: 'PUT',
        credentials: 'include',
        headers: {
          'Content-Type': prepared.mimeType,
          ...(csrfToken ? { 'X-CSRF-Token': csrfToken } : {})
        },
        body: prepared.blob
      });

      if (!uploadRes.ok) {
        let serverMsg = `Upload failed with status ${uploadRes.status}`;
        try {
          const errBody = await uploadRes.json();
          serverMsg = errBody?.error?.message || serverMsg;
        } catch {
          // keep fallback status message
        }
        throw new Error(serverMsg);
      }

      await loadChecklistDocs();
      setSuccessMsg(`${slot.number}. ${slot.title} uploaded successfully and saved to Document Vault.`);
      setTimeout(() => setSuccessMsg(null), 5000);
    } catch (err: any) {
      setError(`Failed to upload ${slot.title}: ${err?.message || 'Unknown error'}`);
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleOpenPreview = async (slot: ProjectDocumentSlot) => {
    const doc = slotDocs[slot.key];
    if (!doc?._id) return;
    try {
      const urlRes: any = await apiClient<any>(`/documents/${doc._id}/access-url`);
      const viewUrl = getFullApiUrl(urlRes?.viewUrl || urlRes?.downloadUrl || '');
      const downloadUrl = getFullApiUrl(urlRes?.downloadUrl || urlRes?.viewUrl || '');
      setSignedUrls(prev => ({ ...prev, [slot.key]: { viewUrl, downloadUrl } }));
      setPreviewModal({
        title: `${slot.number}. ${slot.title}`,
        filename: doc.originalFilename || slot.title,
        mimeType: doc.mimeType || 'application/octet-stream',
        viewUrl,
        downloadUrl
      });
    } catch (err: any) {
      setError(err?.message || `Could not open preview for ${slot.title}.`);
    }
  };

  const handleDownload = async (slot: ProjectDocumentSlot) => {
    const doc = slotDocs[slot.key];
    if (!doc?._id) return;
    try {
      const urlRes: any = await apiClient<any>(`/documents/${doc._id}/access-url`);
      const downloadUrl = getFullApiUrl(urlRes?.downloadUrl || urlRes?.viewUrl || '');
      if (downloadUrl) {
        window.open(downloadUrl, '_blank', 'noopener,noreferrer');
      }
    } catch (err: any) {
      setError(err?.message || `Could not download ${slot.title}.`);
    }
  };

  const handleRemove = async (slot: ProjectDocumentSlot) => {
    const doc = slotDocs[slot.key];
    if (!doc?._id) return;
    const confirmed = window.confirm(
      `Remove "${doc.originalFilename || slot.title}" from ${slot.number}. ${slot.title}?`
    );
    if (!confirmed) return;

    setError(null);
    setSuccessMsg(null);
    setRemovingSlot(slot.key);
    try {
      await apiClient(`/documents/${doc._id}/archive`, {
        method: 'PATCH',
        body: JSON.stringify({
          reason: `Removed from project documents checklist (${slot.title})`
        })
      });
      setSlotDocs(prev => {
        const next = { ...prev };
        delete next[slot.key];
        return next;
      });
      setSignedUrls(prev => {
        const next = { ...prev };
        delete next[slot.key];
        return next;
      });
      setSuccessMsg(`${slot.number}. ${slot.title} removed successfully.`);
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      setError(`Failed to remove ${slot.title}: ${err?.message || 'Unknown error'}`);
    } finally {
      setRemovingSlot(null);
    }
  };

  const uploadedCount = PROJECT_DOCUMENT_SLOTS.filter(s => Boolean(slotDocs[s.key])).length;

  return (
    <div className="bg-card border border-border/80 rounded-xl p-4 sm:p-5 shadow-sm space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-3">
        <div className="flex items-start gap-2.5">
          <div className="p-2 rounded-lg bg-solar-500/10 text-solar-600 shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base font-bold text-foreground">
                Project Documents Upload Checklist
              </h3>
              <span
                className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                  uploadedCount === PROJECT_DOCUMENT_SLOTS.length
                    ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                    : 'bg-solar-500/10 text-solar-700 dark:text-solar-300 border-solar-500/30'
                }`}
              >
                {uploadedCount}/{PROJECT_DOCUMENT_SLOTS.length} Uploaded
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Upload PDF, JPG, PNG, or WEBP files{customerName ? ` for ${customerName}` : ''}. Saved files sync automatically to Document Vault and stay visible across local &amp; Vercel.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void loadChecklistDocs()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-background hover:bg-muted text-xs font-semibold text-foreground transition-colors self-start sm:self-center shrink-0 cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Status Alerts */}
      {error && (
        <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/30 text-destructive text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span className="font-medium">{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError(null)}
            className="font-bold hover:opacity-75 cursor-pointer"
            aria-label="Dismiss error"
          >
            ✕
          </button>
        </div>
      )}

      {successMsg && (
        <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span className="font-semibold">{successMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessMsg(null)}
            className="font-bold hover:opacity-75 cursor-pointer"
            aria-label="Dismiss success message"
          >
            ✕
          </button>
        </div>
      )}

      {/* 7 Required Document Cards */}
      {loading && uploadedCount === 0 ? (
        <div className="py-10 text-center text-xs text-muted-foreground flex flex-col items-center gap-2">
          <Loader2 className="w-5 h-5 animate-spin text-solar-600" />
          <span>Loading project documents...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {PROJECT_DOCUMENT_SLOTS.map(slot => {
            const doc = slotDocs[slot.key];
            const urls = signedUrls[slot.key];
            const isUploaded = Boolean(doc);
            const isUploading = uploadingSlot === slot.key;
            const isRemoving = removingSlot === slot.key;
            const isImage = Boolean(doc?.mimeType?.startsWith('image/'));
            const isPdf = doc?.mimeType === 'application/pdf';

            return (
              <div
                key={slot.key}
                className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 transition-colors ${
                  isUploaded
                    ? 'bg-emerald-50/40 dark:bg-emerald-950/15 border-emerald-200 dark:border-emerald-800/70'
                    : 'bg-background border-border hover:border-solar-500/40'
                }`}
              >
                {/* Top Info */}
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0">
                      <span
                        className={`w-6 h-6 rounded-full text-[11px] font-black flex items-center justify-center shrink-0 mt-0.5 ${
                          isUploaded
                            ? 'bg-emerald-600 text-white'
                            : 'bg-solar-500/15 text-solar-700 dark:text-solar-300 border border-solar-500/30'
                        }`}
                      >
                        {slot.number}
                      </span>
                      <div className="min-w-0">
                        <h4 className="text-xs sm:text-sm font-bold text-foreground leading-snug">
                          {slot.title}
                        </h4>
                        <p className="text-[11px] text-muted-foreground leading-snug mt-0.5">
                          {slot.subtitle}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 border ${
                        isUploaded
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                          : 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30'
                      }`}
                    >
                      {isUploaded ? (
                        <>
                          <CheckCircle2 className="w-3 h-3" />
                          Uploaded
                        </>
                      ) : (
                        <>
                          <Clock className="w-3 h-3" />
                          Pending
                        </>
                      )}
                    </span>
                  </div>

                  {/* Preview Area */}
                  {isUploaded && isImage && urls?.viewUrl ? (
                    <button
                      type="button"
                      onClick={() => void handleOpenPreview(slot)}
                      className="w-full h-36 rounded-lg overflow-hidden border border-border/70 bg-slate-950/90 flex items-center justify-center group relative cursor-pointer"
                      title={`Preview ${slot.title}`}
                    >
                      <img
                        src={urls.viewUrl}
                        alt={slot.title}
                        className="max-h-full max-w-full w-auto h-auto object-contain"
                        loading="lazy"
                      />
                      <span className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-semibold gap-1">
                        <Eye className="w-4 h-4" />
                        View Full
                      </span>
                    </button>
                  ) : isUploaded ? (
                    <div className="p-2.5 rounded-lg bg-card border border-border/70 flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-lg bg-solar-500/10 text-solar-600 flex items-center justify-center shrink-0">
                        {isImage ? (
                          <ImageIcon className="w-4 h-4" />
                        ) : (
                          <FileText className="w-4 h-4" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-foreground truncate">
                          {doc.originalFilename}
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                          {formatBytes(doc.fileSizeBytes)}
                          {doc.version > 1 ? ` • v${doc.version}` : ''}
                          {doc.createdAt
                            ? ` • ${new Date(doc.createdAt).toLocaleDateString('en-IN')}`
                            : ''}
                          {isPdf ? ' • PDF' : ''}
                        </p>
                      </div>
                    </div>
                  ) : null}

                  {/* File meta under image thumbnail */}
                  {isUploaded && isImage && (
                    <p className="text-[10px] text-muted-foreground truncate px-0.5">
                      {doc.originalFilename} • {formatBytes(doc.fileSizeBytes)}
                      {doc.version > 1 ? ` • v${doc.version}` : ''}
                    </p>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="flex items-center flex-wrap gap-2 pt-2 border-t border-border/50">
                  {canUpload && (
                    <label
                      className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                        isUploaded
                          ? 'bg-background hover:bg-muted text-foreground border border-border'
                          : 'bg-solar-600 hover:bg-solar-700 text-white shadow-sm flex-1'
                      } ${isUploading ? 'opacity-60 pointer-events-none' : ''}`}
                    >
                      {isUploading ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Uploading...</span>
                        </>
                      ) : (
                        <>
                          <Upload className="w-3.5 h-3.5" />
                          <span>{isUploaded ? 'Replace File' : 'Upload File'}</span>
                        </>
                      )}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,application/pdf,.pdf,.jpg,.jpeg,.png,.webp,.docx,.xlsx,.csv,.txt"
                        className="hidden"
                        disabled={isUploading}
                        onChange={e => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (file) {
                            void handleUpload(slot, file);
                          }
                        }}
                      />
                    </label>
                  )}

                  {isUploaded && (
                    <>
                      <button
                        type="button"
                        onClick={() => void handleOpenPreview(slot)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDownload(slot)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-border bg-card hover:bg-muted text-foreground text-xs font-semibold transition-colors cursor-pointer"
                        title={`Download ${slot.title}`}
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      {canRemove && (
                        <button
                          type="button"
                          onClick={() => void handleRemove(slot)}
                          disabled={isRemoving || isUploading}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-rose-600 dark:text-rose-400 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                          title={`Remove ${slot.title}`}
                          aria-label={`Remove ${slot.title}`}
                        >
                          {isRemoving ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* In-App Preview Modal (Images & PDFs) */}
      {previewModal && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
          onClick={e => {
            if (e.target === e.currentTarget) setPreviewModal(null);
          }}
        >
          <div className="bg-card border border-border rounded-2xl max-w-4xl w-full max-h-[92vh] overflow-hidden shadow-2xl flex flex-col">
            <div className="px-4 py-3 border-b border-border flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-foreground truncate">{previewModal.title}</h3>
                <p className="text-[11px] text-muted-foreground truncate">{previewModal.filename}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={previewModal.downloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-solar-600 hover:bg-solar-700 text-white text-xs font-bold transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewModal(null)}
                  className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
                  aria-label="Close preview"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-auto p-3 bg-slate-950 flex items-center justify-center min-h-[420px]">
              {previewModal.mimeType.startsWith('image/') ? (
                <img
                  src={previewModal.viewUrl}
                  alt={previewModal.title}
                  className="max-w-full max-h-[75vh] w-auto h-auto object-contain rounded-lg"
                />
              ) : previewModal.mimeType === 'application/pdf' ? (
                <iframe
                  src={previewModal.viewUrl}
                  title={previewModal.title}
                  className="w-full h-[75vh] border-0 rounded-lg bg-white"
                />
              ) : (
                <div className="text-center text-white space-y-3 p-6">
                  <FileText className="w-10 h-10 mx-auto text-solar-400" />
                  <p className="text-sm font-semibold">{previewModal.filename}</p>
                  <p className="text-xs text-slate-300">
                    Preview is not available for this file type. Click Download to open it.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
