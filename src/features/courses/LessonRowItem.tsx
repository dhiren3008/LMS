import { ArrowDown, ArrowUp, FileText, Pencil, Trash2, Video } from 'lucide-react';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import type { Lesson } from '@/types';

interface LessonRowItemProps {
  lesson: Lesson;
  index: number;
  total: number;
  isReordering: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

/** Single lesson row inside a module with status, preview badge, Up/Down reorder, and Edit/Delete. */
export function LessonRowItem({
  lesson,
  index,
  total,
  isReordering,
  onMoveUp,
  onMoveDown,
  onEdit,
  onDelete,
}: LessonRowItemProps) {
  return (
    <div className="flex flex-col justify-between gap-3 rounded-lg border border-border bg-background/60 p-3 sm:flex-row sm:items-center">
      <div className="flex min-w-0 items-start gap-3">
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-muted text-xs font-semibold text-foreground">
          {index + 1}
        </span>

        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-medium text-foreground">{lesson.title}</p>
            <StatusBadge status={lesson.published ? 'published' : 'draft'} />
            {lesson.isPreview && (
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                Free Preview
              </span>
            )}
          </div>

          <p className="line-clamp-1 text-xs text-muted-foreground">{lesson.description}</p>

          <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Video className="h-3.5 w-3.5" />
              Video linked
            </span>
            {lesson.attachmentName && (
              <span className="inline-flex items-center gap-1">
                <FileText className="h-3.5 w-3.5" />
                {lesson.attachmentName}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 self-end sm:self-center">
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          disabled={index === 0 || isReordering}
          onClick={onMoveUp}
          aria-label={`Move ${lesson.title} up`}
          title="Move lesson up"
        >
          <ArrowUp className="h-3.5 w-3.5" />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          disabled={index === total - 1 || isReordering}
          onClick={onMoveDown}
          aria-label={`Move ${lesson.title} down`}
          title="Move lesson down"
        >
          <ArrowDown className="h-3.5 w-3.5" />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          onClick={onEdit}
          aria-label={`Edit ${lesson.title}`}
          title="Edit lesson"
        >
          <Pencil className="h-3.5 w-3.5" />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          onClick={onDelete}
          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
          aria-label={`Delete ${lesson.title}`}
          title="Delete lesson"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}
