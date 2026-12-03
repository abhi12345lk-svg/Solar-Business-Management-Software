import React from 'react';
import { X } from 'lucide-react';

export interface ErpModalProps {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  children: React.ReactNode;
  footer?: React.ReactNode;
}

const widthClasses: Record<NonNullable<ErpModalProps['maxWidth']>, string> = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
  '2xl': 'max-w-2xl'
};

export const ErpModal: React.FC<ErpModalProps> = ({
  open,
  onClose,
  title,
  subtitle,
  icon,
  maxWidth = 'lg',
  children,
  footer
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`bg-card text-card-foreground rounded-2xl border border-border shadow-2xl w-full ${widthClasses[maxWidth]} max-h-[92vh] flex flex-col overflow-hidden`}
      >
        <div className="px-5 sm:px-6 py-4 border-b border-border/70 flex items-start justify-between gap-3 shrink-0 bg-card">
          <div className="flex items-start gap-2.5 min-w-0">
            {icon && <div className="mt-0.5 shrink-0">{icon}</div>}
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-bold text-foreground leading-snug">
                {title}
              </h3>
              {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto space-y-4 flex-1">{children}</div>

        {footer && (
          <div className="px-5 sm:px-6 py-3.5 border-t border-border/70 bg-muted/20 flex flex-wrap items-center justify-end gap-2.5 shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
