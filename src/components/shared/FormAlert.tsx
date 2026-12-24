import { cn } from 'cn';

interface FormAlertProps {
  message: string | null;
  variant?: 'error' | 'success';
}

/** Simple reusable feedback banner for forms and async actions. */
export function FormAlert({ message, variant = 'error' }: FormAlertProps) {
  if (!message) return null;

  return (
    <div
      className={cn(
        'rounded-md border px-3 py-2 text-sm',
        variant === 'success'
          ? 'border-success/40 bg-success/10 text-success'
          : 'border-destructive/40 bg-destructive/10 text-destructive',
      )}
    >
      {message}
    </div>
  );
}
