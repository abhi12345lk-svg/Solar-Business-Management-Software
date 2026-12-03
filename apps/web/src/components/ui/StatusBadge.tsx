import React from 'react';

export type BadgeTone =
  | 'neutral'
  | 'info'
  | 'success'
  | 'warning'
  | 'danger'
  | 'solar'
  | 'purple';

const toneClasses: Record<BadgeTone, string> = {
  neutral: 'bg-muted text-muted-foreground border-border',
  info: 'bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/20',
  success: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
  warning: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20',
  danger: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20',
  solar: 'bg-solar-500/10 text-solar-700 dark:text-solar-300 border-solar-500/20',
  purple: 'bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/20'
};

export interface StatusBadgeProps {
  label: React.ReactNode;
  tone?: BadgeTone;
  icon?: React.ReactNode;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  label,
  tone = 'neutral',
  icon,
  className = ''
}) => {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${toneClasses[tone]} ${className}`}
    >
      {icon}
      <span>{label}</span>
    </span>
  );
};
