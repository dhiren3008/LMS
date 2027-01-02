import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Clock } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { cn } from 'cn';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { ErrorStateCard } from '@/components/shared/ErrorStateCard';
import { FormAlert } from '@/components/shared/FormAlert';
import { Button } from '@/components/ui/button';
import { fetchNotifications } from '@/features/notifications/notificationsSlice';
import { QuestionNavigatorCard } from '@/features/quizzes/QuestionNavigatorCard';
import { QuizQuestionCard } from '@/features/quizzes/QuizQuestionCard';
import {
  getQuizPlayerData,
  saveQuizAnswers,
  submitQuizAttempt,
} from '@/features/quizzes/studentQuizzesApi';
import { useAsyncData } from '@/hooks/useAsyncData';

function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/** Refresh-safe Student Quiz Player page (/student/quizzes/:quizId). */
export function StudentQuizPlayerPage() {
  const { quizId = '' } = useParams<{ quizId: string }>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const currentUser = useAppSelector((state) => state.auth.currentUser);
  const userId = currentUser?.id ?? '';

  const loadQuiz = useCallback(() => getQuizPlayerData(userId, quizId), [userId, quizId]);
  const { data, loading, error, reload } = useAsyncData(
    loadQuiz,
    'Could not load quiz assessment. Please try again.',
  );

  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const initializedAttemptRef = useRef<string | null>(null);
  const autoSubmittedRef = useRef(false);
  const submittingRef = useRef(false);
  const answersRef = useRef<Record<string, string[]>>({});

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  // Seed local answers and ref before countdown auto-submit can run
  useEffect(() => {
    if (!data || initializedAttemptRef.current === data.attempt.id) return;
    initializedAttemptRef.current = data.attempt.id;
    const seeded = data.attempt.answers ?? {};
    answersRef.current = seeded;
    setAnswers(seeded);
  }, [data]);

  const performSubmit = useCallback(async () => {
    if (!data || !currentUser || submittingRef.current) return;
    submittingRef.current = true;
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const mergedAnswers = { ...(data.attempt.answers ?? {}), ...answersRef.current };
      const submitted = await submitQuizAttempt({
        attemptId: data.attempt.id,
        userId: currentUser.id,
        answers: mergedAnswers,
      });
      dispatch(fetchNotifications(currentUser.id));
      navigate(`/student/quizzes/${data.quiz.id}/results/${submitted.id}`, {
        replace: true,
      });
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Could not submit quiz. Please try again.',
      );
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }, [data, currentUser, dispatch, navigate]);

  // Refresh-safe countdown derived strictly from expiresAt - Date.now()
  useEffect(() => {
    if (!data) return;
    if (initializedAttemptRef.current !== data.attempt.id) {
      const seeded = data.attempt.answers ?? {};
      initializedAttemptRef.current = data.attempt.id;
      answersRef.current = seeded;
      setAnswers(seeded);
    }

    const expiresMs = new Date(data.attempt.expiresAt).getTime();
    const tick = () => {
      const left = Math.max(0, Math.floor((expiresMs - Date.now()) / 1000));
      setRemainingSeconds(left);
      if (left === 0 && !autoSubmittedRef.current) {
        autoSubmittedRef.current = true;
        void performSubmit();
      }
    };

    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [data, performSubmit]);

  const handleToggleOption = (questionId: string, optionId: string, type: 'single' | 'multiple') => {
    if (submittingRef.current) return;
    const currentSelected = answers[questionId] ?? [];
    const nextSelected =
      type === 'single'
        ? [optionId]
        : currentSelected.includes(optionId)
          ? currentSelected.filter((id) => id !== optionId)
          : [...currentSelected, optionId];

    const nextAnswers = { ...answers, [questionId]: nextSelected };
    answersRef.current = nextAnswers;
    setAnswers(nextAnswers);
    setSaveError(null);
    if (data) {
      void saveQuizAnswers(data.attempt.id, nextAnswers).catch(() => {
        setSaveError('Could not auto-save your latest answer. Check json-server connection.');
      });
    }
  };

  if (loading) {
    return (
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="h-80 animate-pulse rounded-xl bg-muted lg:col-span-8" />
        <div className="h-52 animate-pulse rounded-xl bg-muted lg:col-span-4" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <ErrorStateCard
        title="Quiz Unavailable"
        message={error ?? 'Could not open this quiz.'}
        onRetry={reload}
        onBack={() => navigate('/student/quizzes')}
        backLabel="Back to quizzes"
      />
    );
  }

  const question = data.questions[currentIndex];
  const answeredCount = data.questions.filter((q) => (answers[q.id] ?? []).length > 0).length;
  const isTimeLow = remainingSeconds !== null && remainingSeconds <= 120;
  const openSubmitDialog = () => {
    setSubmitError(null);
    setConfirmOpen(true);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            to="/student/quizzes"
            className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Quizzes &amp; tasks
          </Link>
          <span className="text-muted-foreground">/</span>
          <h2 className="truncate text-base font-bold text-foreground">{data.quiz.title}</h2>
        </div>

        <div className="flex items-center gap-2.5">
          <span
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold tabular-nums',
              isTimeLow
                ? 'border-destructive/30 bg-destructive/10 text-destructive'
                : 'border-warning/30 bg-warning/10 text-warning',
            )}
          >
            <Clock className="h-3.5 w-3.5" />
            {remainingSeconds !== null ? `${formatCountdown(remainingSeconds)} remaining` : '--:--'}
          </span>
          <Button type="button" size="sm" disabled={isSubmitting} onClick={openSubmitDialog}>
            Submit assessment
          </Button>
        </div>
      </div>

      {saveError && <FormAlert variant="error" message={saveError} />}
      {submitError && !confirmOpen && <FormAlert variant="error" message={submitError} />}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <QuizQuestionCard
            question={question}
            currentIndex={currentIndex}
            totalQuestions={data.questions.length}
            passPercent={data.quiz.passPercent}
            attemptNo={data.attempt.attemptNo}
            maxAttempts={data.quiz.maxAttempts}
            selectedIds={answers[question.id] ?? []}
            disabled={isSubmitting}
            onToggleOption={handleToggleOption}
            onPrevious={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
            onNext={() =>
              setCurrentIndex((prev) => Math.min(data.questions.length - 1, prev + 1))
            }
            onOpenSubmit={openSubmitDialog}
          />
        </div>

        <div className="lg:col-span-4">
          <QuestionNavigatorCard
            questions={data.questions}
            answers={answers}
            currentIndex={currentIndex}
            onSelectIndex={setCurrentIndex}
          />
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Submit quiz assessment?"
        description={`You have answered ${answeredCount} of ${data.questions.length} questions. Once submitted, this attempt is locked and graded immediately.`}
        confirmLabel="Submit quiz"
        isLoading={isSubmitting}
        error={submitError}
        onConfirm={() => void performSubmit()}
        onCancel={() => {
          if (!isSubmitting) setConfirmOpen(false);
        }}
      />
    </div>
  );
}
