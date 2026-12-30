import type { ReactNode } from 'react';
import { BookOpen } from 'lucide-react';
import { cn } from 'cn';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type { Course } from '@/types';

interface CourseCardProps {
  course: Course;
  categoryName?: string;
  instructorName?: string;
  /** When provided, switches the card into enrolled progress mode (0-100). */
  progressPercent?: number;
  progressLabel?: string;
  headerRight?: ReactNode;
  statsText?: string;
  showStatus?: boolean;
  actionLabel?: string;
  onAction?: (course: Course) => void;
  actionSlot?: ReactNode;
  className?: string;
}

/** Reusable course card supporting catalogue mode and enrolled-with-progress mode. */
export function CourseCard({
  course,
  categoryName,
  instructorName,
  progressPercent,
  progressLabel = 'Course progress',
  headerRight,
  statsText,
  showStatus = false,
  actionLabel = 'View Course',
  onAction,
  actionSlot,
  className,
}: CourseCardProps) {
  const isEnrolledMode = typeof progressPercent === 'number';
  const clampedProgress = isEnrolledMode
    ? Math.min(100, Math.max(0, Math.round(progressPercent)))
    : 0;

  return (
    <Card className={cn('flex flex-col justify-between overflow-hidden pt-0', className)}>
      <div>
        {/* Thumbnail */}
        <div className="relative aspect-video w-full overflow-hidden border-b border-border bg-muted">
          {course.thumbnail ? (
            <img
              src={course.thumbnail}
              alt={course.title}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-muted-foreground">
              <BookOpen className="h-8 w-8" />
            </div>
          )}

          {showStatus && (
            <div className="absolute right-3 top-3">
              <StatusBadge status={course.status} />
            </div>
          )}
        </div>

        <CardHeader className="pt-4">
          <div className="mb-1.5 flex items-center justify-between gap-2 text-xs font-medium">
            <span className="rounded-full bg-secondary px-2.5 py-0.5 capitalize text-secondary-foreground">
              {categoryName ? `${categoryName} · ${course.level}` : course.level}
            </span>
              {headerRight ??
                (!isEnrolledMode && (
                  <span
                    className={cn(
                      'font-semibold',
                      course.isFree ? 'text-success' : 'text-primary',
                    )}
                  >
                    {course.isFree ? 'Free' : `$${course.price.toFixed(2)}`}
                  </span>
                ))
              }
          </div>

          <CardTitle className="line-clamp-1">{course.title}</CardTitle>
          <CardDescription className="line-clamp-2">{course.description}</CardDescription>
          {statsText && (
            <p className="pt-1 text-xs font-medium text-muted-foreground">{statsText}</p>
          )}
        </CardHeader>

        {(instructorName || isEnrolledMode) && (
          <CardContent className="space-y-3 pt-0">
            {instructorName && (
              <p className="text-xs text-muted-foreground">
                Instructor: <span className="font-medium text-foreground">{instructorName}</span>
              </p>
            )}

            {isEnrolledMode && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">{progressLabel}</span>
                  <span className="font-medium text-foreground">{clampedProgress}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${clampedProgress}%` }}
                  />
                </div>
              </div>
            )}
          </CardContent>
        )}
      </div>

      <CardFooter className="pt-2">
        {actionSlot ?? (
          <Button
            type="button"
            className="w-full"
            onClick={() => onAction?.(course)}
          >
            {actionLabel}
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
