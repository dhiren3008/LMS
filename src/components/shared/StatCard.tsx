import type { LucideIcon } from 'lucide-react';
import { cn } from 'cn';

interface StatCardProps {
  title: string;
  value: number | string;
  icon: LucideIcon;
  subtitle?: string;
  iconClassName?: string;
  isLoading?: boolean;
  active?: boolean;
  onClick?: () => void;
  className?: string;
}

/** Reusable KPI stat card with loading skeleton and optional click-to-filter action. */
export function StatCard({
  title,
  value,
  icon: Icon,
  subtitle,
  iconClassName,
  isLoading = false,
  active = false,
  onClick,
  className,
}: StatCardProps) {
  const content = (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0 space-y-1">
        <p className="text-xs font-medium text-muted-foreground">{title}</p>
        {isLoading ? (
          <div className="h-8 w-20 animate-pulse rounded-md bg-muted" />
        ) : (
          <p className="text-2xl font-bold tracking-tight text-foreground">{value}</p>
        )}
        {subtitle && !isLoading && (
          <p className="text-xs text-muted-foreground">{subtitle}</p>
        )}
      </div>

      <div
        className={cn(
          'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary',
          iconClassName,
        )}
      >
        <Icon className="h-5 w-5" />
      </div>
    </div>
  );

  const cardClasses = cn(
    'w-full rounded-xl border bg-card p-5 text-left transition-colors',
    active ? 'border-primary ring-2 ring-primary/20' : 'border-border',
    onClick && 'cursor-pointer hover:border-primary/50',
    className,
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={active}
        className={cardClasses}
      >
        {content}
      </button>
    );
  }

  return <div className={cardClasses}>{content}</div>;
}
