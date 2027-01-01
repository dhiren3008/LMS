import { CourseCard } from '@/components/shared/CourseCard';
import { Button } from '@/components/ui/button';
import type { StudentCourseCardItem } from '@/features/dashboards/studentDashboardApi';

interface CatalogCourseCardProps {
  item: StudentCourseCardItem;
  onEnrollClick: (item: StudentCourseCardItem) => void;
}

/** Catalog course card rendering available, enrolled, and in-progress/completed states. */
export function CatalogCourseCard({ item, onEnrollClick }: CatalogCourseCardProps) {
  const {
    course,
    categoryName,
    instructorName,
    moduleCount,
    freePreviewCount,
    isEnrolled,
    isCompleted,
    progressPercent = 0,
  } = item;

  const moduleLabel = `${moduleCount} ${moduleCount === 1 ? 'module' : 'modules'}`;
  const previewLabel =
    freePreviewCount > 0
      ? ` · ${freePreviewCount} free preview ${freePreviewCount === 1 ? 'lesson' : 'lessons'}`
      : '';
  const statsText = `${instructorName} · ${moduleLabel}${previewLabel}`;

  const actionSlot = !isEnrolled ? (
    <div className="flex w-full items-center justify-between gap-3">
      <button
        type="button"
        disabled
        title="Course details page coming next"
        className="cursor-not-allowed text-xs font-medium text-primary/60"
      >
        View details
      </button>
      <Button type="button" size="sm" onClick={() => onEnrollClick(item)}>
        Enroll now
      </Button>
    </div>
  ) : isCompleted ? (
    <div className="flex w-full items-center justify-between gap-3">
      <span className="text-xs font-semibold text-success">Completed</span>
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled
        title="Learning player coming next"
      >
        Continue
      </Button>
    </div>
  ) : progressPercent > 0 ? (
    <div className="flex w-full items-center justify-between gap-3">
      <span className="text-xs font-medium text-muted-foreground">
        {progressPercent}% complete
      </span>
      <Button
        type="button"
        size="sm"
        disabled
        title="Learning player coming next"
      >
        Continue
      </Button>
    </div>
  ) : (
    <div className="flex w-full items-center justify-between gap-3">
      <span className="text-xs font-semibold text-success">Enrolled</span>
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled
        title="Learning player coming next"
      >
        Open course
      </Button>
    </div>
  );

  return (
    <CourseCard
      course={course}
      categoryName={categoryName}
      statsText={statsText}
      actionSlot={actionSlot}
    />
  );
}
