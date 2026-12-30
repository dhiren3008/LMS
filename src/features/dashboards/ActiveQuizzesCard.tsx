import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { ActiveQuizItem } from '@/features/dashboards/instructorDashboardApi';

interface ActiveQuizzesCardProps {
  quizzes: ActiveQuizItem[];
  isLoading: boolean;
  hasSearchQuery: boolean;
}

/** Compact list of active quizzes across the instructor's assigned courses. */
export function ActiveQuizzesCard({
  quizzes,
  isLoading,
  hasSearchQuery,
}: ActiveQuizzesCardProps) {
  const visibleQuizzes = quizzes.slice(0, 3);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
        <CardTitle className="text-base">Active quizzes</CardTitle>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled
          title="Quiz builder coming next"
          className="text-primary"
        >
          <Plus className="h-3.5 w-3.5" />
          New quiz
        </Button>
      </CardHeader>

      <CardContent className="space-y-3">
        {isLoading ? (
          [1, 2].map((n) => (
            <div key={n} className="h-16 animate-pulse rounded-lg bg-muted" />
          ))
        ) : visibleQuizzes.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
            {hasSearchQuery
              ? 'No active quizzes match your search.'
              : 'No quizzes created for your courses yet.'}
          </p>
        ) : (
          visibleQuizzes.map((quiz) => {
            const qLabel = quiz.questionCount === 1 ? 'question' : 'questions';
            const aLabel = quiz.attemptCount === 1 ? 'attempt' : 'attempts';

            return (
              <div
                key={quiz.id}
                title={quiz.courseTitle}
                className="rounded-lg border border-border bg-background/60 p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-medium text-foreground">{quiz.title}</p>
                  <span className="shrink-0 text-xs font-medium text-muted-foreground">
                    {quiz.timeLimitMinutes}m
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {quiz.questionCount} {qLabel} · {quiz.passPercent}% pass ·{' '}
                  {quiz.attemptCount} {aLabel}
                </p>
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}
