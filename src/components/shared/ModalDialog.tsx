import { useEffect, useId, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { cn } from 'cn';

interface ModalDialogProps {
  open: boolean;
  title: string;
  description?: string;
  icon?: ReactNode;
  disabled?: boolean;
  onClose: () => void;
  children: ReactNode;
  className?: string;
}

/** Reusable accessible modal shell with backdrop, Escape close, and header. */
export function ModalDialog({
  open,
  title,
  description,
  icon,
  disabled = false,
  onClose,
  children,
  className,
}: ModalDialogProps) {
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !disabled) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, disabled, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div
        className="fixed inset-0 bg-foreground/40 backdrop-blur-[1px]"
        onClick={() => {
          if (!disabled) onClose();
        }}
        aria-hidden="true"
      />

      <div
        className={cn(
          'relative z-10 w-full max-w-md rounded-xl border border-border bg-card p-6 text-card-foreground shadow-xl',
          className,
        )}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            {icon}
            <div>
              <h2 id={titleId} className="text-base font-semibold">
                {title}
              </h2>
              {description && (
                <p className="mt-1 text-sm text-muted-foreground">{description}</p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={disabled}
            className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50"
            aria-label="Close dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5">{children}</div>
      </div>
    </div>
  );
}
