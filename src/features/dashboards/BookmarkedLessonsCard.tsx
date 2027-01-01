import { useMemo } from 'react';
import { BookmarkX, PlayCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { StudentBookmarkItem } from '@/features/dashboards/studentDashboardApi';

interface BookmarkedLessonsCardProps {
  bookmarks: StudentBookmarkItem[];
  searchQuery: string;
  removingId: string | null;
  onRemoveBookmark: (bookmark: StudentBookmarkItem) => void;
}

/** Shows the student's bookmarked published lessons with live remove support. */
export function BookmarkedLessonsCard({
  bookmarks,
  searchQuery,
  removingId,
  onRemoveBookmark,
}: BookmarkedLessonsCardProps) {
  const filtered = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return bookmarks;
    return bookmarks.filter(
      (bookmark) =>
        bookmark.lessonTitle.toLowerCase().includes(query) ||
        bookmark.courseTitle.toLowerCase().includes(query),
    );
  }, [bookmarks, searchQuery]);

  return (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-bold">Bookmarked lessons</CardTitle>
      </CardHeader>

      <CardContent className="pt-0">
        {filtered.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            {searchQuery.trim()
              ? 'No bookmarked lessons match your search.'
              : 'Bookmark any lesson to keep it handy here.'}
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {filtered.map((bookmark) => {
              const isRemoving = removingId === bookmark.id;
              return (
                <li
                  key={bookmark.id}
                  className="flex items-center justify-between gap-3 py-3.5 first:pt-1 last:pb-1"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {bookmark.lessonTitle}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {bookmark.courseTitle}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onRemoveBookmark(bookmark)}
                      disabled={isRemoving}
                      aria-label={`Remove bookmark for ${bookmark.lessonTitle}`}
                      title="Remove bookmark"
                      className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-destructive disabled:opacity-50"
                    >
                      <BookmarkX className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      disabled
                      aria-label={`Play ${bookmark.lessonTitle}`}
                      title="Video player coming next"
                      className="rounded-md p-1.5 text-muted-foreground opacity-60 disabled:cursor-not-allowed"
                    >
                      <PlayCircle className="h-5 w-5" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
