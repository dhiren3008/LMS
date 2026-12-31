import { CheckCircle2, CheckSquare, Circle, Plus, Square, Trash2 } from 'lucide-react';
import type {
  FieldErrors,
  UseFormRegister,
  UseFormSetValue,
  UseFormWatch,
} from 'react-hook-form';
import { cn } from 'cn';
import { FormField } from '@/components/shared/FormField';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getNextOptionId, type QuizFormValues } from '@/features/quizzes/quizSchemas';
import type { QuestionType } from '@/types';

interface QuestionBuilderCardProps {
  index: number;
  canRemove: boolean;
  register: UseFormRegister<QuizFormValues>;
  watch: UseFormWatch<QuizFormValues>;
  setValue: UseFormSetValue<QuizFormValues>;
  errors: FieldErrors<QuizFormValues>;
  onRemove: () => void;
}

/** Interactive question editor supporting single/multiple choice and dynamic options. */
export function QuestionBuilderCard({
  index,
  canRemove,
  register,
  watch,
  setValue,
  errors,
  onRemove,
}: QuestionBuilderCardProps) {
  const questionType = watch(`questions.${index}.type`);
  const options = watch(`questions.${index}.options`);
  const questionErrors = errors.questions?.[index];

  const handleTypeChange = (nextType: QuestionType) => {
    setValue(`questions.${index}.type`, nextType, { shouldDirty: true, shouldValidate: true });

    if (nextType === 'single') {
      const firstCorrectIdx = options.findIndex((opt) => opt.isCorrect);
      const keepIndex = firstCorrectIdx >= 0 ? firstCorrectIdx : 0;
      const normalized = options.map((opt, idx) => ({
        ...opt,
        isCorrect: idx === keepIndex,
      }));
      setValue(`questions.${index}.options`, normalized, {
        shouldDirty: true,
        shouldValidate: true,
      });
    }
  };

  const handleToggleCorrect = (optIndex: number) => {
    const updated = options.map((opt, idx) => {
      if (questionType === 'single') {
        return { ...opt, isCorrect: idx === optIndex };
      }
      return idx === optIndex ? { ...opt, isCorrect: !opt.isCorrect } : opt;
    });
    setValue(`questions.${index}.options`, updated, {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  const handleAddOption = () => {
    const nextId = getNextOptionId(options);
    setValue(
      `questions.${index}.options`,
      [...options, { id: nextId, text: '', isCorrect: false }],
      { shouldDirty: true },
    );
  };

  const handleRemoveOption = (optIndex: number) => {
    if (options.length <= 2) return;
    const filtered = options.filter((_, idx) => idx !== optIndex);
    setValue(`questions.${index}.options`, filtered, {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  return (
    <div className="space-y-4 rounded-xl border border-border bg-background/50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm font-semibold text-primary">
            Question {index + 1}
          </span>
          <div className="inline-flex rounded-lg border border-border bg-card p-0.5 text-xs">
            {(['single', 'multiple'] as const).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => handleTypeChange(type)}
                className={cn(
                  'rounded-md px-2.5 py-1 font-medium transition-colors',
                  questionType === type
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {type === 'single' ? 'Single correct answer' : 'Multiple correct answers'}
              </button>
            ))}
          </div>
        </div>

        {canRemove && (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={onRemove}
            className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
            aria-label={`Remove question ${index + 1}`}
            title="Delete question"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        )}
      </div>

      <FormField
        label="Question prompt"
        htmlFor={`question-${index}-text`}
        required
        error={questionErrors?.text?.message}
      >
        <Input
          id={`question-${index}-text`}
          placeholder="Enter your question..."
          aria-invalid={Boolean(questionErrors?.text)}
          {...register(`questions.${index}.text`)}
        />
      </FormField>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-muted-foreground">
            Answer options (click icon to mark correct)
          </span>
          <Button type="button" variant="ghost" size="sm" onClick={handleAddOption}>
            <Plus className="h-3.5 w-3.5" />
            Add option
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
          {options.map((opt, optIndex) => {
            const optError = questionErrors?.options?.[optIndex]?.text?.message;
            return (
              <div key={opt.id} className="space-y-1">
                <div
                  className={cn(
                    'flex items-center gap-2 rounded-lg border p-2 transition-colors',
                    opt.isCorrect
                      ? 'border-success/50 bg-success/10'
                      : 'border-border bg-card',
                  )}
                >
                  <button
                    type="button"
                    onClick={() => handleToggleCorrect(optIndex)}
                    className={cn(
                      'shrink-0 rounded p-0.5 transition-colors',
                      opt.isCorrect ? 'text-success' : 'text-muted-foreground hover:text-foreground',
                    )}
                    aria-label={
                      opt.isCorrect
                        ? `Unmark option ${optIndex + 1} as correct`
                        : `Mark option ${optIndex + 1} as correct`
                    }
                    title={opt.isCorrect ? 'Correct answer' : 'Mark as correct'}
                  >
                    {questionType === 'single' ? (
                      opt.isCorrect ? (
                        <CheckCircle2 className="h-4 w-4" />
                      ) : (
                        <Circle className="h-4 w-4" />
                      )
                    ) : opt.isCorrect ? (
                      <CheckSquare className="h-4 w-4" />
                    ) : (
                      <Square className="h-4 w-4" />
                    )}
                  </button>

                  <Input
                    placeholder={`Option ${optIndex + 1}`}
                    aria-invalid={Boolean(optError)}
                    className="h-8 border-0 bg-transparent px-1 shadow-none focus-visible:ring-0"
                    {...register(`questions.${index}.options.${optIndex}.text`)}
                  />

                  {options.length > 2 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveOption(optIndex)}
                      className="shrink-0 rounded p-1 text-muted-foreground hover:text-destructive"
                      aria-label={`Remove option ${optIndex + 1}`}
                      title="Remove option"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {optError && (
                  <p role="alert" className="text-xs text-destructive">
                    {optError}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {questionErrors?.options?.message && (
          <p role="alert" className="text-xs text-destructive">
            {questionErrors.options.message}
          </p>
        )}
      </div>
    </div>
  );
}
