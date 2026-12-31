import { useCallback, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Check, Plus } from 'lucide-react';
import { useFieldArray, useForm } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAppSelector } from '@/app/hooks';
import { ErrorStateCard } from '@/components/shared/ErrorStateCard';
import { FormAlert } from '@/components/shared/FormAlert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { InstructorCourseOption } from '@/features/assignments/assignmentsApi';
import { QuestionBuilderCard } from '@/features/quizzes/QuestionBuilderCard';
import {
  createEmptyQuestion,
  quizFormSchema,
  type QuizFormValues,
} from '@/features/quizzes/quizSchemas';
import { QuizSettingsCard } from '@/features/quizzes/QuizSettingsCard';
import {
  getQuizBuilderData,
  saveQuizWithQuestions,
} from '@/features/quizzes/quizzesApi';
import { useAsyncData } from '@/hooks/useAsyncData';
import type { Question, Quiz } from '@/types';

/** Create or Edit Quiz Assessment page with dynamic Question Builder. */
export function QuizBuilderPage() {
  const { quizId } = useParams<{ quizId: string }>();
  const navigate = useNavigate();
  const instructorId = useAppSelector((state) => state.auth.currentUser?.id ?? '');

  const fetchBuilder = useCallback(
    () => (instructorId ? getQuizBuilderData(instructorId, quizId) : Promise.resolve(null)),
    [instructorId, quizId],
  );

  const { data, loading, error, reload } = useAsyncData(
    fetchBuilder,
    'Unable to load quiz builder. Please check that json-server is running and try again.',
  );

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-10 w-64 animate-pulse rounded-lg bg-muted" />
        <Card className="h-44 animate-pulse bg-card" />
        <Card className="h-64 animate-pulse bg-card" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <ErrorStateCard
        title="Unable to Load Quiz Builder"
        message={error ?? 'Quiz data could not be loaded.'}
        onRetry={reload}
        backLabel="Back to Quizzes"
        onBack={() => navigate('/instructor/quizzes')}
      />
    );
  }

  if (data.courses.length === 0) {
    return (
      <ErrorStateCard
        title="No Assigned Courses"
        message="You need at least one assigned course before creating a quiz."
        onRetry={reload}
        backLabel="Back to Quizzes"
        onBack={() => navigate('/instructor/quizzes')}
      />
    );
  }

  return (
    <QuizBuilderForm
      key={data.quiz?.id ?? 'new'}
      instructorId={instructorId}
      courses={data.courses}
      initialQuiz={data.quiz}
      initialQuestions={data.questions}
    />
  );
}

interface QuizBuilderFormProps {
  instructorId: string;
  courses: InstructorCourseOption[];
  initialQuiz: Quiz | null;
  initialQuestions: Question[];
}

function QuizBuilderForm({
  instructorId,
  courses,
  initialQuiz,
  initialQuestions,
}: QuizBuilderFormProps) {
  const navigate = useNavigate();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const isEditMode = Boolean(initialQuiz);

  const {
    register,
    control,
    watch,
    setValue,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<QuizFormValues>({
    resolver: zodResolver(quizFormSchema),
    mode: 'onTouched',
    defaultValues: {
      courseId: initialQuiz?.courseId ?? courses[0]?.id ?? '',
      title: initialQuiz?.title ?? '',
      timeLimitMinutes: initialQuiz?.timeLimitMinutes ?? 20,
      passPercent: initialQuiz?.passPercent ?? 75,
      maxAttempts: initialQuiz?.maxAttempts ?? 3,
      questions:
        initialQuestions.length > 0
          ? initialQuestions.map((q) => ({
              id: q.id,
              text: q.text,
              type: q.type,
              options: q.options.map((opt) => ({ ...opt })),
            }))
          : [createEmptyQuestion('single')],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'questions',
  });

  const onSubmit = async (values: QuizFormValues) => {
    setSubmitError(null);
    try {
      await saveQuizWithQuestions(instructorId, values, initialQuiz?.id);
      navigate('/instructor/quizzes');
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Failed to save quiz. Please try again.',
      );
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm">
          <Link
            to="/instructor/quizzes"
            className="inline-flex items-center gap-1.5 font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Quizzes
          </Link>
          <span className="text-muted-foreground">/</span>
          <h2 className="text-lg font-semibold text-foreground">
            {isEditMode ? 'Edit Quiz Assessment' : 'Create Quiz Assessment'}
          </h2>
        </div>

        <Button type="submit" disabled={isSubmitting}>
          <Check className="h-4 w-4" />
          {isSubmitting ? 'Saving...' : isEditMode ? 'Save changes' : 'Save & publish quiz'}
        </Button>
      </div>

      {submitError && <FormAlert message={submitError} variant="error" />}

      <QuizSettingsCard register={register} errors={errors} courses={courses} />

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3 pb-4">
          <div>
            <CardTitle className="text-base">
              Questions ({fields.length})
            </CardTitle>
            {errors.questions?.message && (
              <p role="alert" className="mt-1 text-xs text-destructive">
                {errors.questions.message}
              </p>
            )}
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => append(createEmptyQuestion('single'))}
          >
            <Plus className="h-4 w-4" />
            Add question
          </Button>
        </CardHeader>

        <CardContent className="space-y-4">
          {fields.map((field, index) => (
            <QuestionBuilderCard
              key={field.id}
              index={index}
              canRemove={fields.length > 1}
              register={register}
              watch={watch}
              setValue={setValue}
              errors={errors}
              onRemove={() => remove(index)}
            />
          ))}
        </CardContent>
      </Card>
    </form>
  );
}
