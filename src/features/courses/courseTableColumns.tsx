import { BookOpen, ListVideo, Pencil, Trash2 } from 'lucide-react';
import type { DataTableColumn } from '@/components/shared/DataTable';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import type { CourseManagementRow } from '@/features/courses/coursesApi';

interface CourseColumnActions {
  onManageContent: (course: CourseManagementRow) => void;
  onEdit?: (course: CourseManagementRow) => void;
  onDelete?: (course: CourseManagementRow) => void;
}

/** Build table columns for the Admin/Instructor Course Management table. */
export function getCourseManagementColumns({
  onManageContent,
  onEdit,
  onDelete,
}: CourseColumnActions): DataTableColumn<CourseManagementRow>[] {
  return [
    {
      key: 'course',
      header: 'Course & Thumbnail',
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-16 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-muted text-muted-foreground">
            {row.thumbnail ? (
              <img
                src={row.thumbnail}
                alt={row.title}
                className="h-full w-full object-cover"
              />
            ) : (
              <BookOpen className="h-4 w-4" />
            )}
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-foreground">{row.title}</p>
            <p className="text-xs text-muted-foreground">
              {row.moduleCount} {row.moduleCount === 1 ? 'module' : 'modules'} ·{' '}
              {row.lessonCount} {row.lessonCount === 1 ? 'lesson' : 'lessons'}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'categoryLevel',
      header: 'Category / Level',
      render: (row) => (
        <span className="capitalize text-muted-foreground">
          {row.categoryName} / {row.level}
        </span>
      ),
    },
    {
      key: 'instructor',
      header: 'Assigned Instructor',
      render: (row) => <span className="text-foreground">{row.instructorName}</span>,
    },
    {
      key: 'pricing',
      header: 'Pricing',
      render: (row) =>
        row.isFree ? (
          <span className="font-medium text-success">Free</span>
        ) : (
          <span className="font-medium text-foreground">${row.price.toFixed(2)}</span>
        ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      headerClassName: 'text-right',
      className: 'text-right',
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={() => onManageContent(row)}
            aria-label={`Manage modules and lessons for ${row.title}`}
            title="Manage modules & lessons"
          >
            <ListVideo className="h-3.5 w-3.5" />
          </Button>
          {onEdit && (
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              onClick={() => onEdit(row)}
              aria-label={`Edit ${row.title}`}
              title="Edit course"
            >
              <Pencil className="h-3.5 w-3.5" />
            </Button>
          )}
          {onDelete && (
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              onClick={() => onDelete(row)}
              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
              aria-label={`Delete ${row.title}`}
              title="Delete course"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      ),
    },
  ];
}
