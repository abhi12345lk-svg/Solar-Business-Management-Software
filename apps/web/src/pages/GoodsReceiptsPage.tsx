import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { PackageCheck, ChevronDown, ChevronUp } from 'lucide-react';
import { apiClient } from '../lib/api.js';
import { PageHeader, FilterBar, DataTableContainer } from '../components/ui/index.js';

interface GoodsReceiptItem {
  _id: string;
  grnNumber: string;
  receiptDate: string;
  status: string;
  deliveryChallanNumber?: string;
  vehicleNumber?: string;
  purchaseOrderId?: {
    _id: string;
    poNumber: string;
    status: string;
  };
  vendorId?: {
    _id: string;
    name: string;
    vendorCode: string;
    gstin?: string;
  };
  destinationWarehouseId?: {
    _id: string;
    name: string;
    code: string;
  };
  receivedBy?: {
    firstName: string;
    lastName: string;
  };
  lineItems: Array<{
    sku: string;
    productName: string;
    orderedQuantity: number;
    deliveredQuantity: number;
    acceptedQuantity: number;
    rejectedQuantity: number;
    rejectionReason?: string;
    serialNumbers?: string[];
  }>;
}

export function GoodsReceiptsPage() {
  const [grnList, setGrnList] = useState<GoodsReceiptItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [expandedRow, setExpandedRow] = useState<string | null>(null);

  const fetchGRNs = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await apiClient<any>('/goods-receipts?limit=50');
      const list = res?.items || res?.data?.items || res?.data || (Array.isArray(res) ? res : []);
      setGrnList(Array.isArray(list) ? list : []);
    } catch (err: any) {
      setError(err.message || 'Failed to load Goods Receipt Notes');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGRNs();
  }, []);

  const toggleRow = (id: string) => {
    setExpandedRow(expandedRow === id ? null : id);
  };

  const filteredGRNs = grnList.filter(g => {
    if (!search.trim()) return true;
    const s = search.toLowerCase();
    return (
      g.grnNumber.toLowerCase().includes(s) ||
      g.purchaseOrderId?.poNumber.toLowerCase().includes(s) ||
      g.vendorId?.name.toLowerCase().includes(s) ||
      g.destinationWarehouseId?.name.toLowerCase().includes(s)
    );
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Goods Receipt Notes (GRN)"
        subtitle="Audited warehouse intake records, QA inspection reports, and serial-tracked inventory movements."
        icon={<PackageCheck className="w-6 h-6" />}
      />

      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search GRN, PO number, or vendor..."
        hasActiveFilters={Boolean(search.trim())}
        onReset={() => setSearch('')}
      />

      {error && (
        <div className="p-4 rounded-xl border border-destructive/30 bg-destructive/10 text-destructive text-sm">
          {error}
        </div>
      )}

      <DataTableContainer
        loading={loading}
        loadingMessage="Loading Goods Receipt Notes..."
        isEmpty={filteredGRNs.length === 0}
        emptyIcon={<PackageCheck className="w-10 h-10" />}
        emptyTitle="No Goods Receipt Notes found."
        emptyDescription="Open an approved purchase order and use Receive Goods. Accepted quantity is added to inventory. Rejected quantity is not."
      >
        <table className="w-full text-left text-sm min-w-[780px]">
          <thead className="bg-muted/40 text-muted-foreground border-b border-border text-xs uppercase tracking-wider">
            <tr>
              <th className="py-3 px-4">GRN Number</th>
              <th className="py-3 px-4">PO Reference</th>
              <th className="py-3 px-4">Supplier / Vendor</th>
              <th className="py-3 px-4">Warehouse</th>
              <th className="py-3 px-4">Receipt Date</th>
              <th className="py-3 px-4">Received By</th>
              <th className="py-3 px-4 text-right">Items Intake</th>
              <th className="py-3 px-4 text-right">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filteredGRNs.map(grn => {
              const isExpanded = expandedRow === grn._id;
              const totalAccepted = grn.lineItems.reduce(
                (acc, l) => acc + l.acceptedQuantity,
                0
              );
              const totalRejected = grn.lineItems.reduce(
                (acc, l) => acc + l.rejectedQuantity,
                0
              );

              return (
                <React.Fragment key={grn._id}>
                  <tr className="hover:bg-muted/30 transition-colors">
                    <td className="py-3 px-4 font-mono font-semibold text-foreground whitespace-nowrap">
                      {grn.grnNumber}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs whitespace-nowrap">
                      {grn.purchaseOrderId ? (
                        <Link
                          to={`/purchase-orders/${grn.purchaseOrderId._id}`}
                          className="text-solar-600 dark:text-solar-400 hover:underline font-semibold"
                        >
                          {grn.purchaseOrderId.poNumber}
                        </Link>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-foreground">
                        {grn.vendorId?.name || '—'}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-foreground">
                      {grn.destinationWarehouseId?.name || '—'}
                    </td>
                    <td className="py-3 px-4 text-xs text-muted-foreground whitespace-nowrap">
                      {new Date(grn.receiptDate).toLocaleDateString('en-IN')}
                    </td>
                    <td className="py-3 px-4 text-xs text-muted-foreground whitespace-nowrap">
                      {grn.receivedBy?.firstName} {grn.receivedBy?.lastName}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                      <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                        +{totalAccepted}
                      </span>
                      {totalRejected > 0 && (
                        <span className="text-xs font-semibold text-rose-500 ml-1">
                          ({totalRejected} rej)
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => toggleRow(grn._id)}
                        className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground font-medium p-1.5 rounded-lg hover:bg-muted cursor-pointer"
                      >
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </button>
                    </td>
                  </tr>

                  {isExpanded && (
                    <tr className="bg-muted/20">
                      <td colSpan={8} className="p-4 border-b border-border">
                        <div className="space-y-3">
                          <div className="flex justify-between items-center text-xs text-muted-foreground">
                            <span>Challan: {grn.deliveryChallanNumber || 'N/A'}</span>
                            <span>Vehicle: {grn.vehicleNumber || 'N/A'}</span>
                          </div>

                          <div className="rounded-lg border border-border bg-card overflow-x-auto">
                            <table className="w-full text-left text-xs min-w-[600px]">
                              <thead className="bg-muted/40 text-muted-foreground border-b border-border">
                                <tr>
                                  <th className="py-2 px-3">Item SKU / Name</th>
                                  <th className="py-2 px-3 text-right">Delivered</th>
                                  <th className="py-2 px-3 text-right text-emerald-600">
                                    Accepted (Stock In)
                                  </th>
                                  <th className="py-2 px-3 text-right text-rose-500">
                                    Rejected
                                  </th>
                                  <th className="py-2 px-3">Rejection Remarks</th>
                                  <th className="py-2 px-3 font-mono">Serial Numbers</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-border">
                                {grn.lineItems.map((line, lIdx) => (
                                  <tr key={lIdx}>
                                    <td className="py-2 px-3 font-medium text-foreground">
                                      {line.sku} — {line.productName}
                                    </td>
                                    <td className="py-2 px-3 text-right font-mono tabular-nums">
                                      {line.deliveredQuantity}
                                    </td>
                                    <td className="py-2 px-3 text-right font-mono tabular-nums text-emerald-600 dark:text-emerald-400 font-semibold">
                                      +{line.acceptedQuantity}
                                    </td>
                                    <td className="py-2 px-3 text-right font-mono tabular-nums text-rose-500 font-semibold">
                                      {line.rejectedQuantity}
                                    </td>
                                    <td className="py-2 px-3 text-muted-foreground italic">
                                      {line.rejectionReason || '—'}
                                    </td>
                                    <td className="py-2 px-3 font-mono text-[11px] text-muted-foreground">
                                      {line.serialNumbers && line.serialNumbers.length > 0
                                        ? line.serialNumbers.join(', ')
                                        : '—'}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </DataTableContainer>
    </div>
  );
}
