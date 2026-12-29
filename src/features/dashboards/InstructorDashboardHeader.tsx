import { Plus, Search, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface InstructorDashboardHeaderProps {
  assignedCoursesCount: number;
  isLoading: boolean;
  search: string;
  onSearchChange: (value: string) => void;
  addLessonPath: string;
}

/** Action header with assigned-course count pill, search bar, and Add lesson link. */
export function InstructorDashboardHeader({
  assignedCoursesCount,
  isLoading,
  search,
  onSearchChange,
  addLessonPath,
}: InstructorDashboardHeaderProps) {
  const courseLabel =
    assignedCoursesCount === 1 ? '1 Assigned Course' : `${assignedCoursesCount} Assigned Courses`;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="inline-flex items-center rounded-full border border-border bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
          {isLoading ? 'Loading courses...' : courseLabel}
        </span>
        <p className="text-sm text-muted-foreground">
          Manage lessons, active quizzes, and pending student reviews
        </p>
      </div>

      <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
        <div className="relative min-w-56 flex-1 sm:flex-initial">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search lessons, students..."
            aria-label="Search lessons, students, courses, or quizzes"
            className="h-8 bg-card pl-8 pr-8"
          />
          {search && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear dashboard search"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <Link to={addLessonPath} className={buttonVariants()}>
          <Plus className="h-4 w-4" />
          Add lesson
        </Link>
      </div>
    </div>
  );
}