import { cn } from 'cn';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import type { StudentQuestionPrompt } from '@/features/quizzes/studentQuizzesApi';

interface QuizQuestionCardProps {
  question: StudentQuestionPrompt;
  currentIndex: number;
  totalQuestions: number;
  passPercent: number;
  attemptNo: number;
  maxAttempts: number;
  selectedIds: string[];
  disabled: boolean;
  onToggleOption: (questionId: string, optionId: string, type: 'single' | 'multiple') => void;
  onPrevious: () => void;
  onNext: () => void;
  onOpenSubmit: () => void;
}

/** Renders the active quiz question with accessible answer options and navigation controls. */
export function QuizQuestionCard({
  question,
  currentIndex,
  totalQuestions,
  passPercent,
  attemptNo,
  maxAttempts,
  selectedIds,
  disabled,
  onToggleOption,
  onPrevious,
  onNext,
  onOpenSubmit,
}: QuizQuestionCardProps) {
  const isLastQuestion = currentIndex === totalQuestions - 1;

  return (
    <Card>
      <CardContent className="space-y-5 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-primary">
            Question {currentIndex + 1} of {totalQuestions} ·{' '}
            {question.type === 'multiple' ? 'Multiple correct answers' : 'Single choice'}
          </span>
          <span className="text-muted-foreground">
            Passing score: {passPercent}% · Attempt {attemptNo} of {maxAttempts}
          </span>
        </div>

        <p className="text-base font-semibold text-foreground">{question.text}</p>

        <div className="space-y-2.5">
          {question.options.map((option) => {
            const checked = selectedIds.includes(option.id);
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={checked}
                onClick={() => onToggleOption(question.id, option.id, question.type)}
                disabled={disabled}
                className={cn(
                  'flex w-full items-center gap-3 rounded-lg border px-4 py-3 text-left text-sm transition-colors',
                  checked
                    ? 'border-primary bg-primary/5 font-medium text-foreground'
                    : 'border-border bg-card text-foreground hover:bg-muted/50',
                )}
              >
                <span
                  className={cn(
                    'flex h-4 w-4 shrink-0 items-center justify-center border',
                    question.type === 'single' ? 'rounded-full' : 'rounded',
                    checked ? 'border-primary bg-primary' : 'border-input bg-background',
                  )}
                >
                  {checked && (
                    <span className="h-1.5 w-1.5 rounded-full bg-primary-foreground" />
                  )}
                </span>
                <span>{option.text}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between border-t border-border pt-4">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={currentIndex === 0 || disabled}
            onClick={onPrevious}
          >
            Previous
          </Button>

          {isLastQuestion ? (
            <Button type="button" size="sm" disabled={disabled} onClick={onOpenSubmit}>
              Submit assessment
            </Button>
          ) : (
            <Button type="button" size="sm" disabled={disabled} onClick={onNext}>
              Next question
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
