import { useCallback } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { cn } from 'cn';
import { useAppSelector } from '@/app/hooks';
import { ErrorStateCard } from '@/components/shared/ErrorStateCard';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getQuizResultsData } from '@/features/quizzes/studentQuizzesApi';
import { useAsyncData } from '@/hooks/useAsyncData';

function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
}

/** Student Quiz Results & Question Feedback page (/student/quizzes/:quizId/results/:attemptId). */
export function StudentQuizResultsPage() {
  const { quizId = '', attemptId = '' } = useParams<{ quizId: string; attemptId: string }>();
  const navigate = useNavigate();
  const currentUser = useAppSelector((state) => state.auth.currentUser);
  const userId = currentUser?.id ?? '';

  const loadResults = useCallback(
    () => getQuizResultsData(userId, quizId, attemptId),
    [userId, quizId, attemptId],
  );
  const { data, loading, error, reload } = useAsyncData(
    loadResults,
    'Could not load quiz results. Please try again.',
  );

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-28 animate-pulse rounded-xl bg-muted" />
        <div className="h-64 animate-pulse rounded-xl bg-muted" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <ErrorStateCard
        title="Results Unavailable"
        message={error ?? 'Could not load these quiz results.'}
        onRetry={reload}
        onBack={() => navigate('/student/quizzes')}
        backLabel="Back to quizzes"
      />
    );
  }

  const score = data.attempt.scorePercent ?? 0;
  const passed = Boolean(data.attempt.passed);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            to="/student/quizzes"
            className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Quizzes &amp; tasks
          </Link>
          <span className="text-muted-foreground">/</span>
          <h2 className="truncate text-lg font-bold text-foreground">
            Quiz Results: {data.quiz.title}
          </h2>
        </div>

        <Link to="/student/quizzes">
          <Button type="button" size="sm">
            Back to quizzes
          </Button>
        </Link>
      </div>

      <Card>
        <CardContent className="grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">Final Score</p>
            <div className="flex items-center gap-2">
              <span className="text-3xl font-bold text-foreground">{score}%</span>
              <StatusBadge status={passed ? 'passed' : 'failed'} />
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">Correct Answers</p>
            <p className="text-2xl font-bold text-foreground">
              {data.correctCount} / {data.totalQuestions}
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">Time Taken</p>
            <p className="text-2xl font-bold text-foreground">
              {formatDuration(data.timeTakenSeconds)}
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">Submission Lock</p>
            <p className="text-sm font-semibold text-foreground">
              Attempt {data.attempt.attemptNo} of {data.quiz.maxAttempts} recorded
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-bold">Question Feedback</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {data.feedback.map((item, idx) => (
            <div
              key={item.questionId}
              className={cn(
                'space-y-1.5 rounded-lg border p-4',
                item.isCorrect
                  ? 'border-success/30 bg-success/5'
                  : 'border-destructive/30 bg-destructive/5',
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-semibold text-foreground">
                  Q{idx + 1}. {item.text}
                </p>
                <span
                  className={cn(
                    'shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold',
                    item.isCorrect
                      ? 'bg-success/15 text-success'
                      : 'bg-destructive/15 text-destructive',
                  )}
                >
                  {item.isCorrect ? 'Correct' : 'Incorrect'}
                </span>
              </div>

              <p className="text-xs text-foreground">
                Your answer:{' '}
                <span className="font-medium">
                  {item.selectedTexts.length > 0 ? item.selectedTexts.join(', ') : 'No answer'}
                </span>
                {!item.isCorrect && (
                  <>
                    {' '}
                    · Correct answer:{' '}
                    <span className="font-semibold text-success">
                      {item.correctTexts.join(', ')}
                    </span>
                  </>
                )}
              </p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
