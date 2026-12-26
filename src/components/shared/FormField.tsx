import type { ReactNode } from 'react';
import { cn } from 'cn';
import { Label } from '@/components/ui/label';

interface FormFieldProps {
  label: string;
  htmlFor?: string;
  required?: boolean;
  labelRight?: ReactNode;
  error?: string;
  children: ReactNode;
  className?: string;
}

/** Reusable form field wrapper with label, required '*' indicator, and inline error message. */
export function FormField({
  label,
  htmlFor,
  required = false,
  labelRight,
  error,
  children,
  className,
}: FormFieldProps) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={htmlFor} className="gap-0">
          {label}
          {required && (
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          )}
        </Label>
        {labelRight}
      </div>

      {children}

      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
