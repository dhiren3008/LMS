import { cn } from 'cn';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { TrackCompletionItem } from '@/features/dashboards/adminDashboardApi';

interface CompletionByTrackCardProps {
  tracks: TrackCompletionItem[];
  isLoading: boolean;
}

const TRACK_BAR_COLORS = [
  'bg-primary',
  'bg-success',
  'bg-chart-4',
  'bg-warning',
] as const;

/** Category-level enrollment completion progress bars derived from db.json. */
export function CompletionByTrackCard({
  tracks,
  isLoading,
}: CompletionByTrackCardProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Completion by track</CardTitle>
        <p className="text-xs text-muted-foreground">
          Completed enrollments across parent categories
        </p>
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <div className="space-y-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="space-y-1.5">
                <div className="flex justify-between">
                  <div className="h-3.5 w-28 animate-pulse rounded bg-muted" />
                  <div className="h-3.5 w-10 animate-pulse rounded bg-muted" />
                </div>
                <div className="h-2 w-full animate-pulse rounded-full bg-muted" />
              </div>
            ))}
          </div>
        ) : tracks.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No category tracks available yet.
          </p>
        ) : (
          <div className="space-y-4">
            {tracks.map((track, idx) => {
              const barColor = TRACK_BAR_COLORS[idx % TRACK_BAR_COLORS.length];

              return (
                <div key={track.categoryId} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="truncate font-medium text-foreground">
                      {track.categoryName}
                    </span>
                    <span
                      title={`${track.completedEnrollments} of ${track.totalEnrollments} completed`}
                      className="shrink-0 text-xs font-semibold text-foreground"
                    >
                      {track.completionPercent}%
                    </span>
                  </div>

                  <div
                    role="progressbar"
                    aria-label={`${track.categoryName} completion`}
                    aria-valuenow={track.completionPercent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="h-2 w-full overflow-hidden rounded-full bg-muted"
                  >
                    <div
                      className={cn('h-full rounded-full transition-all', barColor)}
                      style={{ width: `${track.completionPercent}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
