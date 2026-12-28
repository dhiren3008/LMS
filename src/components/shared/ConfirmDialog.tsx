import { AlertTriangle } from 'lucide-react';
import { FormAlert } from '@/components/shared/FormAlert';
import { ModalDialog } from '@/components/shared/ModalDialog';
import { Button } from '@/components/ui/button';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'default' | 'destructive';
  isLoading?: boolean;
  error?: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Reusable confirmation modal with loading guard and inline error display. */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'default',
  isLoading = false,
  error = null,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const icon =
    variant === 'destructive' ? (
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <AlertTriangle className="h-5 w-5" />
      </div>
    ) : undefined;

  return (
    <ModalDialog
      open={open}
      title={title}
      description={description}
      icon={icon}
      disabled={isLoading}
      onClose={onCancel}
    >
      {error && (
        <div className="mb-4">
          <FormAlert message={error} variant="error" />
        </div>
      )}

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isLoading}>
          {cancelLabel}
        </Button>
        <Button
          type="button"
          variant={variant === 'destructive' ? 'destructive' : 'default'}
          onClick={onConfirm}
          disabled={isLoading}
        >
          {isLoading ? 'Please wait...' : confirmLabel}
        </Button>
      </div>
    </ModalDialog>
  );
}
