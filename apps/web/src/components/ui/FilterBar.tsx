import React from 'react';
import { Search, RotateCcw } from 'lucide-react';

export interface FilterTabOption {
  id: string;
  label: string;
  count?: number;
}

export interface FilterBarProps {
  tabs?: FilterTabOption[];
  activeTab?: string;
  onTabChange?: (tabId: string) => void;
  searchValue?: string;
  onSearchChange?: (val: string) => void;
  searchPlaceholder?: string;
  filters?: React.ReactNode;
  onReset?: () => void;
  hasActiveFilters?: boolean;
  className?: string;
}

export const FilterBar: React.FC<FilterBarProps> = ({
  tabs,
  activeTab,
  onTabChange,
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Search records...',
  filters,
  onReset,
  hasActiveFilters = false,
  className = ''
}) => {
  return (
    <div
      className={`bg-card border border-border/80 rounded-xl p-3 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${className}`}
    >
      {tabs && tabs.length > 0 && onTabChange && (
        <div className="flex flex-wrap items-center gap-1 bg-muted/60 p-1 rounded-lg border border-border/60 shrink-0">
          {tabs.map(tab => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-background text-foreground shadow-sm font-bold'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && (
                  <span className="ml-1.5 text-[11px] opacity-75 tabular-nums">({tab.count})</span>
                )}
              </button>
            );
          })}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2.5 flex-1 justify-end">
        {onSearchChange !== undefined && (
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchValue ?? ''}
              onChange={e => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full h-9 pl-9 pr-3 rounded-lg border border-input bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-solar-500/40 focus:border-solar-500 transition-colors"
            />
          </div>
        )}

        {filters}

        {onReset && hasActiveFilters && (
          <button
            type="button"
            onClick={onReset}
            title="Reset filters"
            className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg border border-border bg-secondary/60 hover:bg-secondary text-xs font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        )}
      </div>
    </div>
  );
};
