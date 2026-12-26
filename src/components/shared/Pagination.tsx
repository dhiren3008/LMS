import { cn } from 'cn';
import { Button } from '@/components/ui/button';

interface PaginationProps {
  page: number;
  totalPages: number;
  totalItems: number;
  itemLabel?: string;
  onPageChange: (page: number) => void;
  disabled?: boolean;
  className?: string;
}

/** Reusable page indicator and Previous/Next controls for tables and card grids. */
export function Pagination({
  page,
  totalPages,
  totalItems,
  itemLabel = 'items',
  onPageChange,
  disabled = false,
  className,
}: PaginationProps) {
  const safeTotalPages = Math.max(1, totalPages);
  const canGoPrev = page > 1 && !disabled;
  const canGoNext = page < safeTotalPages && !disabled;

  return (
    <div
      className={cn(
        'flex flex-col items-center justify-between gap-2 text-xs text-muted-foreground sm:flex-row',
        className,
      )}
    >
      <p>
        Page {page} of {safeTotalPages} ({totalItems} total {itemLabel})
      </p>

      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!canGoPrev}
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!canGoNext}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
