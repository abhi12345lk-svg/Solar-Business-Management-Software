import React from 'react';

export const ERP_INPUT_CLASS =
  'w-full h-9 px-3 rounded-lg border border-input bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-solar-500/40 focus:border-solar-500 transition-colors disabled:opacity-50';

export const ERP_SELECT_CLASS =
  'h-9 px-3 rounded-lg border border-input bg-background text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-solar-500/40 focus:border-solar-500 transition-colors disabled:opacity-50';

export const ERP_TEXTAREA_CLASS =
  'w-full p-3 rounded-lg border border-input bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-solar-500/40 focus:border-solar-500 transition-colors disabled:opacity-50';

export const ERP_BTN_PRIMARY =
  'h-9 px-4 inline-flex items-center justify-center gap-1.5 rounded-lg bg-solar-600 hover:bg-solar-700 text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap';

export const ERP_BTN_SECONDARY =
  'h-9 px-3.5 inline-flex items-center justify-center gap-1.5 rounded-lg border border-border bg-secondary/70 hover:bg-secondary text-foreground text-xs sm:text-sm font-medium transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap';

export const ERP_BTN_DANGER =
  'h-9 px-4 inline-flex items-center justify-center gap-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap';

export interface FormFieldProps {
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}

export const FormField: React.FC<FormFieldProps> = ({
  label,
  required = false,
  error,
  hint,
  children,
  className = ''
}) => {
  return (
    <div className={`space-y-1.5 ${className}`}>
      <label className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
        {required && <span className="text-rose-500 ml-0.5">*</span>}
      </label>
      {children}
      {hint && !error && <p className="text-[11px] text-muted-foreground">{hint}</p>}
      {error && <p className="text-xs font-medium text-rose-500">{error}</p>}
    </div>
  );
};
