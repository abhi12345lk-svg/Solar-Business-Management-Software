import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface DataTableContainerProps {
  children: React.ReactNode;
  loading?: boolean;
  loadingMessage?: string;
  isEmpty?: boolean;
  emptyIcon?: React.ReactNode;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}

export const DataTableContainer: React.FC<DataTableContainerProps> = ({
  children,
  loading = false,
  loadingMessage = 'Loading records...',
  isEmpty = false,
  emptyIcon,
  emptyTitle = 'No records found',
  emptyDescription,
  emptyAction,
  footer,
  className = ''
}) => {
  return (
    <div
      className={`bg-card border border-border/80 rounded-xl shadow-sm overflow-hidden ${className}`}
    >
      {loading ? (
        <div className="p-12 text-center text-muted-foreground">
          <div className="inline-flex items-center gap-2 text-sm">
            <div className="w-4 h-4 border-2 border-solar-500 border-t-transparent rounded-full animate-spin" />
            <span>{loadingMessage}</span>
          </div>
        </div>
      ) : isEmpty ? (
        <div className="p-12 text-center text-muted-foreground space-y-2">
          {emptyIcon && <div className="flex justify-center text-muted-foreground/50">{emptyIcon}</div>}
          <p className="text-sm font-semibold text-foreground">{emptyTitle}</p>
          {emptyDescription && <p className="text-xs text-muted-foreground max-w-md mx-auto">{emptyDescription}</p>}
          {emptyAction && <div className="pt-2">{emptyAction}</div>}
        </div>
      ) : (
        <div className="w-full overflow-x-auto">{children}</div>
      )}

      {footer && !loading && !isEmpty && (
        <div className="px-4 py-3 border-t border-border/70 bg-muted/20">{footer}</div>
      )}
    </div>
  );
};

export interface PaginationBarProps {
  page: number;
  totalPages: number;
  totalItems?: number;
  onPageChange: (nextPage: number) => void;
}

export const PaginationBar: React.FC<PaginationBarProps> = ({
  page,
  totalPages,
  totalItems,
  onPageChange
}) => {
  if (totalPages <= 1 && totalItems === undefined) return null;

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-muted-foreground">
      <div className="tabular-nums">
        Page <span className="font-semibold text-foreground">{page}</span> of{' '}
        <span className="font-semibold text-foreground">{Math.max(1, totalPages)}</span>
        {typeof totalItems === 'number' && (
          <span className="ml-2">({totalItems.toLocaleString('en-IN')} total)</span>
        )}
      </div>

      {totalPages > 1 && (
        <div className="inline-flex items-center gap-1.5">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            className="h-8 px-2.5 inline-flex items-center gap-1 rounded-lg border border-border bg-background hover:bg-muted disabled:opacity-40 disabled:pointer-events-none text-foreground font-medium transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Previous</span>
          </button>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            className="h-8 px-2.5 inline-flex items-center gap-1 rounded-lg border border-border bg-background hover:bg-muted disabled:opacity-40 disabled:pointer-events-none text-foreground font-medium transition-colors cursor-pointer"
          >
            <span>Next</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
