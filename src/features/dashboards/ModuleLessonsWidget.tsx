import { useState } from 'react';
import { ArrowDown, ArrowUp, Eye } from 'lucide-react';
import { Link } from 'react-router-dom';
import { FormAlert } from '@/components/shared/FormAlert';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { swapPositions, toggleLessonPreview } from '@/features/courses/contentApi';
import type { InstructorModuleOption } from '@/features/dashboards/instructorDashboardApi';

interface ModuleLessonsWidgetProps {
  modules: InstructorModuleOption[];
  isLoading: boolean;
  hasSearchQuery: boolean;
  onMutated: () => void;
}

/** Quick module lesson widget to reorder lessons or toggle free preview from the dashboard. */
export function ModuleLessonsWidget({
  modules,
  isLoading,
  hasSearchQuery,
  onMutated,
}: ModuleLessonsWidgetProps) {
  const [selectedModuleId, setSelectedModuleId] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const activeModule = modules.find((m) => m.id === selectedModuleId) ?? modules[0] ?? null;

  const handleMoveLesson = async (index: number, direction: -1 | 1) => {
    if (!activeModule) return;
    const current = activeModule.lessons[index];
    const target = activeModule.lessons[index + direction];
    if (!current || !target) return;

    setIsUpdating(true);
    setActionError(null);
    try {
      await swapPositions('lessons', current, target);
      onMutated();
    } catch {
      setActionError('Could not reorder lessons. Please try again.');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleTogglePreview = async (lessonId: string, nextPreview: boolean) => {
    setIsUpdating(true);
    setActionError(null);
    try {
      await toggleLessonPreview(lessonId, nextPreview);
      onMutated();
    } catch {
      setActionError('Could not update free preview flag. Please try again.');
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <Card>
      <CardHeader className="space-y-2 pb-3">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-base">Module lessons</CardTitle>
          {activeModule && (
            <Link
              to={`/instructor/courses/${activeModule.courseId}/content`}
              className="text-xs font-medium text-primary hover:underline"
            >
              Open builder
            </Link>
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          Use arrows to reorder lessons or toggle free preview
        </p>

        {modules.length > 1 && (
          <select
            aria-label="Select module"
            value={activeModule?.id ?? ''}
            onChange={(e) => setSelectedModuleId(e.target.value)}
            className="h-8 w-full rounded-lg border border-input bg-background px-2.5 text-xs text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {modules.map((mod) => (
              <option key={mod.id} value={mod.id}>
                {mod.courseTitle} — {mod.title}
              </option>
            ))}
          </select>
        )}
      </CardHeader>

      <CardContent className="space-y-2.5">
        {actionError && <FormAlert message={actionError} variant="error" />}

        {isLoading ? (
          [1, 2, 3].map((n) => (
            <div key={n} className="h-12 animate-pulse rounded-lg bg-muted" />
          ))
        ) : !activeModule || activeModule.lessons.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
            {hasSearchQuery
              ? 'No module lessons match your search.'
              : 'No lessons in this module yet.'}
          </p>
        ) : (
          activeModule.lessons.map((lesson, idx) => (
            <div
              key={lesson.id}
              className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background/60 p-2.5"
            >
              <div className="flex min-w-0 items-center gap-1.5">
                <div className="flex shrink-0 items-center gap-0.5">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    disabled={idx === 0 || isUpdating}
                    onClick={() => handleMoveLesson(idx, -1)}
                    aria-label={`Move ${lesson.title} up`}
                    title="Move up"
                  >
                    <ArrowUp className="h-3 w-3" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    disabled={idx === activeModule.lessons.length - 1 || isUpdating}
                    onClick={() => handleMoveLesson(idx, 1)}
                    aria-label={`Move ${lesson.title} down`}
                    title="Move down"
                  >
                    <ArrowDown className="h-3 w-3" />
                  </Button>
                </div>

                <span className="truncate text-xs font-medium text-foreground" title={lesson.title}>
                  {lesson.title}
                </span>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  disabled={isUpdating}
                  onClick={() => handleTogglePreview(lesson.id, !lesson.isPreview)}
                  aria-label={
                    lesson.isPreview
                      ? `Disable free preview for ${lesson.title}`
                      : `Enable free preview for ${lesson.title}`
                  }
                  title={lesson.isPreview ? 'Disable free preview' : 'Mark as free preview'}
                >
                  <Eye
                    className={
                      lesson.isPreview ? 'h-3.5 w-3.5 text-primary' : 'h-3.5 w-3.5 text-muted-foreground'
                    }
                  />
                </Button>

                <StatusBadge
                  status={
                    lesson.isPreview ? 'preview' : lesson.published ? 'published' : 'draft'
                  }
                />
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
