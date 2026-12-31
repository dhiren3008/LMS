import { useState } from 'react';
import {
  CheckCircle2,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Circle,
  Pencil,
  Square,
} from 'lucide-react';
import { cn } from 'cn';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { QuizRow } from '@/features/quizzes/quizzesApi';

interface QuizQuestionPreviewCardProps {
  quiz: QuizRow | null;
  isLoading: boolean;
  onEditQuiz: (quizId: string) => void;
}

/** Read-only question inspector with Prev/Next stepping for the selected quiz row. */
export function QuizQuestionPreviewCard({
  quiz,
  isLoading,
  onEditQuiz,
}: QuizQuestionPreviewCardProps) {
  const [questionIndex, setQuestionIndex] = useState(0);

  if (isLoading) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <div className="h-5 w-44 animate-pulse rounded bg-muted" />
        </CardHeader>
        <CardContent className="space-y-2.5">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-11 animate-pulse rounded-lg bg-muted" />
          ))}
        </CardContent>
      </Card>
    );
  }

  if (!quiz || quiz.questions.length === 0) {
    return (
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">
            {quiz ? quiz.title : 'Question Preview'}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-lg border border-dashed border-border p-5 text-center">
            <p className="text-xs text-muted-foreground">
              {quiz
                ? 'This quiz has no questions yet.'
                : 'Select a quiz from the table to preview its questions.'}
            </p>
            {quiz && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="mt-3"
                onClick={() => onEditQuiz(quiz.id)}
              >
                <Pencil className="h-3.5 w-3.5" />
                Add questions
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  const total = quiz.questions.length;
  const safeIndex = Math.min(questionIndex, total - 1);
  const question = quiz.questions[safeIndex];
  const isMultiple = question.type === 'multiple';

  return (
    <Card>
      <CardHeader className="space-y-1 pb-3">
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="text-base">
            Question {safeIndex + 1} ({isMultiple ? 'Multiple answers' : 'Single choice'})
          </CardTitle>
          <span className="shrink-0 text-xs font-medium text-primary">
            {safeIndex + 1} of {total}
          </span>
        </div>
        <p className="truncate text-xs text-muted-foreground">
          {quiz.title} · Max {quiz.maxAttempts}{' '}
          {quiz.maxAttempts === 1 ? 'attempt' : 'attempts'}
        </p>
      </CardHeader>

      <CardContent className="space-y-3">
        <p className="text-sm leading-relaxed text-foreground">{question.text}</p>

        <div className="space-y-2">
          {question.options.map((option) => {
            const Icon = option.isCorrect
              ? isMultiple
                ? CheckSquare
                : CheckCircle2
              : isMultiple
                ? Square
                : Circle;

            return (
              <div
                key={option.id}
                className={cn(
                  'flex items-start gap-2.5 rounded-lg border px-3 py-2.5 text-sm',
                  option.isCorrect
                    ? 'border-success/50 bg-success/10 text-foreground'
                    : 'border-border bg-background/60 text-muted-foreground',
                )}
              >
                <Icon
                  className={cn(
                    'mt-0.5 h-4 w-4 shrink-0',
                    option.isCorrect ? 'text-success' : 'text-muted-foreground',
                  )}
                />
                <span>{option.text}</span>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              disabled={safeIndex === 0}
              onClick={() => setQuestionIndex((prev) => Math.max(0, prev - 1))}
              aria-label="Previous question"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              disabled={safeIndex >= total - 1}
              onClick={() => setQuestionIndex((prev) => Math.min(total - 1, prev + 1))}
              aria-label="Next question"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          <Button
            type="button"
            size="sm"
            onClick={() => onEditQuiz(quiz.id)}
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit quiz
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
