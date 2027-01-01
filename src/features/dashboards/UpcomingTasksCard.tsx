import { useMemo } from 'react';
import { cn } from 'cn';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { StudentUpcomingTask } from '@/features/dashboards/studentDashboardApi';
import { formatDateTimeIST } from '@/lib/utils';

interface UpcomingTasksCardProps {
  tasks: StudentUpcomingTask[];
  searchQuery: string;
}

/** Lists pending quizzes and unsubmitted assignments for the student's enrolled courses. */
export function UpcomingTasksCard({ tasks, searchQuery }: UpcomingTasksCardProps) {
  const filtered = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return tasks;
    return tasks.filter(
      (task) =>
        task.title.toLowerCase().includes(query) ||
        task.courseTitle.toLowerCase().includes(query),
    );
  }, [tasks, searchQuery]);

  return (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-bold">
          Upcoming quizzes &amp; assignments
        </CardTitle>
      </CardHeader>

      <CardContent className="pt-0">
        {filtered.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            {searchQuery.trim()
              ? 'No quizzes or assignments match your search.'
              : 'You are all caught up — no pending quizzes or assignments.'}
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {filtered.map((task) => {
              const isQuiz = task.kind === 'quiz';
              return (
                <li
                  key={`${task.kind}-${task.id}`}
                  className="flex flex-col gap-3 py-3.5 first:pt-1 last:pb-1 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {isQuiz ? task.title : `Assignment: ${task.title}`}
                    </p>
                    {isQuiz ? (
                      <p className="text-xs text-muted-foreground">
                        {task.questionCount}{' '}
                        {task.questionCount === 1 ? 'question' : 'questions'} ·{' '}
                        {task.timeLimitMinutes} min timer · {task.passPercent}% to pass
                      </p>
                    ) : (
                      <p
                        className={cn(
                          'text-xs',
                          task.isPastDue
                            ? 'font-medium text-destructive'
                            : 'text-warning',
                        )}
                      >
                        Due {formatDateTimeIST(task.deadline)} · {task.maxMarks} marks
                        {task.isPastDue ? ' (Past due)' : ''}
                      </p>
                    )}
                  </div>

                  {isQuiz ? (
                    <Button
                      type="button"
                      size="sm"
                      disabled
                      title="Quiz player coming in Phase 5"
                      className="shrink-0"
                    >
                      Start quiz
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled
                      title="Assignment upload coming in Phase 5"
                      className="shrink-0"
                    >
                      Upload work
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
