import { useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAppSelector } from '@/app/hooks';
import { ErrorStateCard } from '@/components/shared/ErrorStateCard';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StudentAssignmentPanel } from '@/features/quizzes/StudentAssignmentPanel';
import { getStudentQuizzesHubData } from '@/features/quizzes/studentQuizzesApi';
import { useAsyncData } from '@/hooks/useAsyncData';

/** Student Quizzes & Assignments hub page (/student/quizzes). */
export function StudentQuizzesPage() {
  const currentUser = useAppSelector((state) => state.auth.currentUser);
  const userId = currentUser?.id ?? '';

  const loadHub = useCallback(() => getStudentQuizzesHubData(userId), [userId]);
  const { data, loading, error, reload } = useAsyncData(
    loadHub,
    'Could not load quizzes and assignments. Please try again.',
  );

  if (loading) {
    return (
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="h-72 animate-pulse rounded-xl bg-muted lg:col-span-7" />
        <div className="h-72 animate-pulse rounded-xl bg-muted lg:col-span-5" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <ErrorStateCard
        title="Could not load tasks"
        message={error ?? 'Please try again.'}
        onRetry={reload}
      />
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="lg:col-span-7">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-bold">Course quizzes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.quizzes.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No quizzes are available for your enrolled courses yet.
              </p>
            ) : (
              data.quizzes.map((item) => {
                const { quiz, courseTitle, questionCount, attemptsUsed, latestCompletedAttempt } =
                  item;
                const badgeStatus = item.hasPassed
                  ? 'passed'
                  : item.activeAttemptId
                    ? 'active'
                    : latestCompletedAttempt
                      ? 'failed'
                      : null;

                return (
                  <div
                    key={quiz.id}
                    className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {quiz.title}
                        </p>
                        {badgeStatus && <StatusBadge status={badgeStatus} />}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {courseTitle} · {questionCount}{' '}
                        {questionCount === 1 ? 'question' : 'questions'} ·{' '}
                        {quiz.timeLimitMinutes} min · {quiz.passPercent}% to pass
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Attempts: {attemptsUsed} / {quiz.maxAttempts}
                        {latestCompletedAttempt?.scorePercent !== null &&
                        latestCompletedAttempt?.scorePercent !== undefined
                          ? ` · Latest score: ${latestCompletedAttempt.scorePercent}%`
                          : ''}
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      {latestCompletedAttempt && (
                        <Link to={`/student/quizzes/${quiz.id}/results/${latestCompletedAttempt.id}`}>
                          <Button type="button" variant="outline" size="sm">
                            View results
                          </Button>
                        </Link>
                      )}
                      {item.activeAttemptId ? (
                        <Link to={`/student/quizzes/${quiz.id}`}>
                          <Button type="button" size="sm">
                            Resume quiz
                          </Button>
                        </Link>
                      ) : item.canStartOrRetake ? (
                        <Link to={`/student/quizzes/${quiz.id}`}>
                          <Button type="button" size="sm">
                            {attemptsUsed > 0 ? 'Retake quiz' : 'Start quiz'}
                          </Button>
                        </Link>
                      ) : null}
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>

      <div className="lg:col-span-5">
        <StudentAssignmentPanel
          userId={userId}
          assignments={data.assignments}
          onSubmitted={reload}
        />
      </div>
    </div>
  );
}
