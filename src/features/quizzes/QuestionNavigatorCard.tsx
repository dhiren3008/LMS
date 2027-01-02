import { cn } from 'cn';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { StudentQuestionPrompt } from '@/features/quizzes/studentQuizzesApi';

interface QuestionNavigatorCardProps {
  questions: StudentQuestionPrompt[];
  answers: Record<string, string[]>;
  currentIndex: number;
  onSelectIndex: (index: number) => void;
}

/** Numbered grid allowing students to jump between quiz questions and see answered status. */
export function QuestionNavigatorCard({
  questions,
  answers,
  currentIndex,
  onSelectIndex,
}: QuestionNavigatorCardProps) {
  return (
    <Card className="h-fit lg:sticky lg:top-6">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-bold">Question Navigator</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-5 gap-2">
          {questions.map((question, idx) => {
            const isCurrent = idx === currentIndex;
            const isAnswered = (answers[question.id] ?? []).length > 0;

            return (
              <button
                key={question.id}
                type="button"
                onClick={() => onSelectIndex(idx)}
                aria-label={`Go to question ${idx + 1}${isAnswered ? ' (answered)' : ''}`}
                aria-current={isCurrent ? 'step' : undefined}
                className={cn(
                  'flex h-9 items-center justify-center rounded-lg border text-xs font-semibold transition-colors',
                  isCurrent
                    ? 'border-primary bg-primary text-primary-foreground'
                    : isAnswered
                      ? 'border-success/40 bg-success/15 text-success hover:bg-success/20'
                      : 'border-border bg-card text-foreground hover:bg-muted',
                )}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>

        <p className="text-xs text-muted-foreground">
          Timer state persists automatically across page reloads.
        </p>
      </CardContent>
    </Card>
  );
}
