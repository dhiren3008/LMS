import { Bookmark, BookOpen, Download, Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from 'cn';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import type { ContinueLearningItem } from '@/features/dashboards/studentDashboardApi';
import { formatRelativeOrDateIST } from '@/lib/utils';

interface ContinueLearningCardProps {
  item: ContinueLearningItem | null;
  isTogglingBookmark: boolean;
  onToggleBookmark: () => void;
}

function formatSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/** Hero card highlighting the student's latest unfinished lesson with live bookmark toggle. */
export function ContinueLearningCard({
  item,
  isTogglingBookmark,
  onToggleBookmark,
}: ContinueLearningCardProps) {
  if (!item) {
    return (
      <Card>
        <CardContent className="flex flex-col items-start justify-between gap-4 py-6 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <h3 className="text-base font-semibold text-foreground">
              Ready to start your next course?
            </h3>
            <p className="text-sm text-muted-foreground">
              You have no unfinished lessons right now. Explore published courses to keep learning.
            </p>
          </div>
          <Link
            to="/courses"
            className="inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Browse courses
          </Link>
        </CardContent>
      </Card>
    );
  }

  const isBookmarked = Boolean(item.bookmarkId);
  const clampedProgress = Math.min(100, Math.max(0, Math.round(item.progressPercent)));

  return (
    <Card className="py-5">
      <CardContent className="grid gap-5 md:grid-cols-[260px_1fr] md:items-center">
        {/* Thumbnail */}
        <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-border bg-muted">
          {item.courseThumbnail ? (
            <img
              src={item.courseThumbnail}
              alt={item.courseTitle}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-muted-foreground">
              <BookOpen className="h-8 w-8" />
            </div>
          )}

          {item.lastSecond > 0 && (
            <span className="absolute bottom-2 right-2 rounded bg-sidebar/90 px-2 py-0.5 text-xs font-medium text-sidebar-foreground">
              {formatSeconds(item.lastSecond)}
            </span>
          )}
        </div>

        {/* Details & Actions */}
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <p className="text-xs font-semibold text-primary">
                Continue learning · Module {item.moduleNumber}, Lesson {item.lessonNumber}
              </p>
              <h3 className="truncate text-lg font-bold tracking-tight text-foreground sm:text-xl">
                {item.lessonTitle}
              </h3>
              <p className="truncate text-sm text-muted-foreground">
                {item.courseTitle} · {item.instructorName}
              </p>
            </div>

            <button
              type="button"
              onClick={onToggleBookmark}
              disabled={isTogglingBookmark}
              aria-pressed={isBookmarked}
              aria-label={isBookmarked ? 'Remove bookmark' : 'Bookmark lesson'}
              title={isBookmarked ? 'Remove bookmark' : 'Bookmark lesson'}
              className={cn(
                'shrink-0 rounded-md p-2 transition-colors hover:bg-muted disabled:opacity-50',
                isBookmarked ? 'text-primary' : 'text-muted-foreground',
              )}
            >
              <Bookmark className={cn('h-5 w-5', isBookmarked && 'fill-primary')} />
            </button>
          </div>

          {/* Progress bar */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">
                {item.completedCount} of {item.totalCount} lessons completed
              </span>
              <span className="font-semibold text-foreground">{clampedProgress}% complete</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-all"
                style={{ width: `${clampedProgress}%` }}
              />
            </div>
          </div>

          {/* Action Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                disabled
                title="Video player coming next"
                className="gap-1.5"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                Resume lesson
              </Button>

              {item.attachmentUrl && (
                <a
                  href={item.attachmentUrl}
                  download={item.attachmentName || undefined}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  {item.attachmentName || 'Lesson attachment'}
                </a>
              )}
            </div>

            <span className="text-xs text-muted-foreground">
              Auto-saved {formatRelativeOrDateIST(item.updatedAt).display}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}