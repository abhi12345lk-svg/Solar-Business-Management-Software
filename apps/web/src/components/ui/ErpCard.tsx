import React from 'react';

export interface ErpCardProps {
  children: React.ReactNode;
  className?: string;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const paddingMap: Record<NonNullable<ErpCardProps['padding']>, string> = {
  none: '',
  sm: 'p-3 sm:p-4',
  md: 'p-4 sm:p-5',
  lg: 'p-5 sm:p-6'
};

export const ErpCard: React.FC<ErpCardProps> = ({
  children,
  className = '',
  padding = 'md'
}) => {
  return (
    <div
      className={`bg-card text-card-foreground border border-border/80 rounded-xl shadow-sm ${paddingMap[padding]} ${className}`}
    >
      {children}
    </div>
  );
};

export interface KpiStatCardProps {
  label: string;
  value: React.ReactNode;
  subtext?: React.ReactNode;
  icon?: React.ReactNode;
  valueClassName?: string;
  active?: boolean;
  onClick?: () => void;
  className?: string;
}

export const KpiStatCard: React.FC<KpiStatCardProps> = ({
  label,
  value,
  subtext,
  icon,
  valueClassName = 'text-foreground',
  active = false,
  onClick,
  className = ''
}) => {
  const baseClass = `bg-card border rounded-xl p-4 shadow-sm transition-all text-left w-full ${
    active
      ? 'border-solar-500 ring-2 ring-solar-500/20'
      : 'border-border/80 hover:border-border'
  } ${onClick ? 'cursor-pointer hover:bg-muted/30' : ''} ${className}`;

  const content = (
    <>
      <div className="flex items-center justify-between gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        <span className="truncate">{label}</span>
        {icon && <span className="shrink-0">{icon}</span>}
      </div>
      <div className={`text-2xl font-bold mt-2 tabular-nums tracking-tight ${valueClassName}`}>
        {value}
      </div>
      {subtext && <div className="text-xs text-muted-foreground mt-1 truncate">{subtext}</div>}
    </>
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={baseClass}>
        {content}
      </button>
    );
  }

  return <div className={baseClass}>{content}</div>;
};
