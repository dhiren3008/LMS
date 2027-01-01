import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { cn } from 'cn';
import { CourseCard } from '@/components/shared/CourseCard';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import type { StudentCourseCardItem } from '@/features/dashboards/studentDashboardApi';
import type { Category } from '@/types';

const MAX_DASHBOARD_COURSES = 6;

interface CoursesForYouSectionProps {
  courses: StudentCourseCardItem[];
  parentCategories: Category[];
  searchQuery: string;
}

/** Filtered published courses grid reusing CourseCard across all 3 student states. */
export function CoursesForYouSection({
  courses,
  parentCategories,
  searchQuery,
}: CoursesForYouSectionProps) {
  const [activeFilter, setActiveFilter] = useState<string>('all');

  const filterPills = useMemo(
    () => [
      { id: 'all', label: 'All courses' },
      { id: 'in_progress', label: 'In progress' },
      { id: 'free', label: 'Free' },
      ...parentCategories.map((cat) => ({ id: cat.id, label: cat.name })),
    ],
    [parentCategories],
  );

  const filtered = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return courses.filter((item) => {
      if (query) {
        const haystack = [
          item.course.title,
          item.course.description,
          item.categoryName,
          item.instructorName,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }

      if (activeFilter === 'all') return true;
      if (activeFilter === 'in_progress') return item.state === 'in_progress';
      if (activeFilter === 'free') return item.course.isFree;
      return item.parentCategoryId === activeFilter;
    });
  }, [courses, searchQuery, activeFilter]);

  const visibleCourses = filtered.slice(0, MAX_DASHBOARD_COURSES);
  const hasMore = filtered.length > MAX_DASHBOARD_COURSES;

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-baseline gap-3">
          <h3 className="text-lg font-bold tracking-tight text-foreground">
            Courses for you
          </h3>
          <Link
            to="/courses"
            className="text-xs font-medium text-primary hover:underline"
          >
            View all in catalog
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {filterPills.map((pill) => {
            const isActive = activeFilter === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => setActiveFilter(pill.id)}
                className={cn(
                  'rounded-full px-3 py-1.5 text-xs font-medium transition-colors',
                  isActive
                    ? 'bg-primary text-primary-foreground'
                    : 'border border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
              >
                {pill.label}
              </button>
            );
          })}
        </div>
      </div>

      {visibleCourses.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-10 text-center">
            <p className="text-sm text-muted-foreground">
              No published courses match your current search or filter.
            </p>
            {activeFilter !== 'all' && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setActiveFilter('all')}
              >
                Show all courses
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visibleCourses.map((item) => {
            const previewText =
              item.freePreviewCount === 1
                ? '1 free preview lesson'
                : `${item.freePreviewCount} free preview lessons`;
            const moduleText =
              item.moduleCount === 1 ? '1 module' : `${item.moduleCount} modules`;

            return (
              <CourseCard
                key={item.course.id}
                course={item.course}
                categoryName={item.categoryName}
                instructorName={item.instructorName}
                statsText={
                  item.state === 'available'
                    ? `${moduleText} · ${previewText}`
                    : moduleText
                }
                progressPercent={
                  item.state === 'in_progress' ? item.progressPercent : undefined
                }
                headerRight={
                  item.state === 'completed' ? (
                    <StatusBadge status="completed" />
                  ) : undefined
                }
                actionSlot={
                  item.state === 'completed' ? (
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="truncate text-xs text-muted-foreground">
                        {item.certificateCode
                          ? `ID: ${item.certificateCode}`
                          : 'Course completed'}
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled
                        title="Certificates coming in Phase 6"
                      >
                        View certificate
                      </Button>
                    </div>
                  ) : item.state === 'in_progress' ? (
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="text-xs font-medium text-success">
                        Enrolled
                      </span>
                      <Button
                        type="button"
                        size="sm"
                        disabled
                        title="Video player coming next"
                      >
                        Continue
                      </Button>
                    </div>
                  ) : (
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="text-xs text-muted-foreground">
                        {item.course.isFree ? 'Free access' : 'Paid course'}
                      </span>
                      <Link
                        to={`/courses/${item.course.id}`}
                        className="inline-flex h-8 items-center justify-center rounded-lg bg-primary px-3 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                      >
                        Enroll now
                      </Link>
                    </div>
                  )
                }
              />
            );
          })}
        </div>
      )}

      {hasMore && (
        <p className="text-center text-xs text-muted-foreground">
          Showing {visibleCourses.length} of {filtered.length} matching courses.{' '}
          <Link to="/courses" className="font-medium text-primary hover:underline">
            Browse all courses
          </Link>
        </p>
      )}
    </section>
  );
}
