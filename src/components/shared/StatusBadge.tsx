import { cn } from 'cn';

export type BadgeStatus =
  | 'admin'
  | 'instructor'
  | 'student'
  | 'active'
  | 'inactive'
  | 'draft'
  | 'published'
  | 'completed'
  | 'passed'
  | 'failed'
  | 'late'
  | 'on time'
  | 'preview'
  | 'graded';

const STATUS_STYLES: Record<BadgeStatus, string> = {
  admin: 'bg-primary/15 text-primary border-primary/30',
  instructor: 'bg-secondary text-secondary-foreground border-border',
  student: 'bg-muted text-foreground border-border',
  active: 'bg-success/15 text-success border-success/30',
  inactive: 'bg-destructive/15 text-destructive border-destructive/30',
  draft: 'bg-warning/15 text-foreground border-warning/40',
  published: 'bg-success/15 text-success border-success/30',
  completed: 'bg-success/15 text-success border-success/30',
  passed: 'bg-success/15 text-success border-success/30',
  failed: 'bg-destructive/15 text-destructive border-destructive/30',
  late: 'bg-warning/15 text-foreground border-warning/40',
  'on time': 'bg-success/15 text-success border-success/30',
  preview: 'bg-primary/15 text-primary border-primary/30',
  graded: 'bg-primary/15 text-primary border-primary/30',
};

interface StatusBadgeProps {
  status: BadgeStatus;
  label?: string;
  className?: string;
}

/** Reusable status/role pill styled with Electric Violet theme tokens. */
export function StatusBadge({ status, label, className }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize',
        STATUS_STYLES[status],
        className,
      )}
    >
      {label ?? status}
    </span>
  );
}
