import type { ReactNode } from 'react';
import { ArrowDown, ArrowUp, Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import type { Module } from '@/types';

interface ModuleCardProps {
  module: Module;
  index: number;
  total: number;
  lessonCount: number;
  isReordering: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onRename: () => void;
  onDelete: () => void;
  children?: ReactNode;
}

/** Module container card with reorder, rename, delete actions and a slot for its lessons. */
export function ModuleCard({
  module,
  index,
  total,
  lessonCount,
  isReordering,
  onMoveUp,
  onMoveDown,
  onRename,
  onDelete,
  children,
}: ModuleCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground">
            {index + 1}
          </span>
          <div className="min-w-0">
            <h3 className="truncate text-base font-semibold text-foreground">{module.title}</h3>
            <p className="text-xs text-muted-foreground">
              {lessonCount} {lessonCount === 1 ? 'lesson' : 'lessons'}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 self-end sm:self-center">
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            disabled={index === 0 || isReordering}
            onClick={onMoveUp}
            aria-label={`Move ${module.title} up`}
            title="Move module up"
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            disabled={index === total - 1 || isReordering}
            onClick={onMoveDown}
            aria-label={`Move ${module.title} down`}
            title="Move module down"
          >
            <ArrowDown className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={onRename}
            aria-label={`Rename ${module.title}`}
            title="Rename module"
          >
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={onDelete}
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
            aria-label={`Delete ${module.title}`}
            title="Delete module"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </CardHeader>

      <CardContent className="pt-4">{children}</CardContent>
    </Card>
  );
}
