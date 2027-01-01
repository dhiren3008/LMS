import { Flame, Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';

interface StudentDashboardHeaderProps {
  streakDays: number;
  searchValue: string;
  onSearchChange: (value: string) => void;
}

/** Header row for the Student Dashboard Overview with derived streak pill and search input. */
export function StudentDashboardHeader({
  streakDays,
  searchValue,
  onSearchChange,
}: StudentDashboardHeaderProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          My Learning Portal
        </h2>

        {streakDays > 0 && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
            <Flame className="h-3.5 w-3.5" aria-hidden="true" />
            {streakDays}-day streak
          </span>
        )}
      </div>

      <div className="relative w-full sm:w-80">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          type="search"
          value={searchValue}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search courses, lessons, PDFs..."
          aria-label="Search courses, lessons, and PDFs"
          className="bg-card pl-9 pr-9"
        />
        {searchValue && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-sm p-0.5 text-muted-foreground transition-colors hover:text-foreground"
            aria-label="Clear search"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}