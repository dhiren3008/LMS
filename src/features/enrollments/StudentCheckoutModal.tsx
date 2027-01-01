import { CreditCard } from 'lucide-react';
import { FormAlert } from '@/components/shared/FormAlert';
import { ModalDialog } from '@/components/shared/ModalDialog';
import { Button } from '@/components/ui/button';
import type { Course } from '@/types';

interface StudentCheckoutModalProps {
  open: boolean;
  course: Course | null;
  instructorName: string;
  isSubmitting: boolean;
  error: string | null;
  onConfirm: () => void;
  onClose: () => void;
}

/** Simulated checkout modal for paid course self-enrollment. */
export function StudentCheckoutModal({
  open,
  course,
  instructorName,
  isSubmitting,
  error,
  onConfirm,
  onClose,
}: StudentCheckoutModalProps) {
  if (!course) return null;

  const formattedPrice = `$${course.price.toFixed(2)}`;

  return (
    <ModalDialog
      open={open}
      title="Simulated Checkout"
      description="Review your course summary and complete enrollment."
      icon={
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <CreditCard className="h-4 w-4" />
        </div>
      }
      disabled={isSubmitting}
      onClose={onClose}
    >
      <div className="space-y-4">
        <div className="rounded-lg border border-border bg-muted/40 p-4">
          <p className="text-sm font-semibold text-foreground">{course.title}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Instructor: {instructorName}
          </p>
          <div className="mt-3 flex items-center justify-between border-t border-border pt-3 text-sm">
            <span className="text-muted-foreground">Total due</span>
            <span className="font-semibold text-foreground">{formattedPrice}</span>
          </div>
        </div>

        <FormAlert
          variant="info"
          message="Simulated payment mode: no real card is charged. A payment receipt and enrollment record will be saved to db.json."
        />

        {error && <FormAlert variant="error" message={error} />}

        <div className="flex justify-end gap-2 pt-1">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button type="button" onClick={onConfirm} disabled={isSubmitting}>
            {isSubmitting ? 'Processing...' : `Pay ${formattedPrice} & Enroll`}
          </Button>
        </div>
      </div>
    </ModalDialog>
  );
}
