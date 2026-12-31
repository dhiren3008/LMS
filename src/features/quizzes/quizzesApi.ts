import { apiClient } from '@/api/client';
import type { InstructorCourseOption } from '@/features/assignments/assignmentsApi';
import type { QuestionFormValues, QuizFormValues } from '@/features/quizzes/quizSchemas';
import { computeNextPrefixedId, generateNextId } from '@/lib/id';
import type { Course, Question, QuestionOption, Quiz, QuizAttempt } from '@/types';

export interface QuizRow extends Quiz {
  courseTitle: string;
  questionCount: number;
  questionTypeSummary: string;
  attemptCount: number;
  passRatePercent: number | null;
  questions: Question[];
}

export interface InstructorQuizzesData {
  courses: InstructorCourseOption[];
  quizzes: QuizRow[];
}

export interface QuizBuilderData {
  courses: InstructorCourseOption[];
  quiz: Quiz | null;
  questions: Question[];
}

function summarizeQuestionTypes(questions: Question[]): string {
  if (questions.length === 0) return 'No questions';

  const hasSingle = questions.some((q) => q.type === 'single');
  const hasMultiple = questions.some((q) => q.type === 'multiple');

  if (hasSingle && hasMultiple) return 'Single & Multi-select';
  return hasSingle ? 'Single choice' : 'Multiple choice';
}

function normalizeOptions(options: QuestionFormValues['options']): QuestionOption[] {
  return options.map((opt) => ({
    id: opt.id,
    text: opt.text.trim(),
    isCorrect: opt.isCorrect,
  }));
}

async function assertCourseOwnership(courseId: string, instructorId: string): Promise<Course> {
  const response = await apiClient.get<Course>(`/courses/${courseId}`);
  if (response.data.instructorId !== instructorId) {
    throw new Error('You do not have permission to manage quizzes for this course.');
  }
  return response.data;
}

async function syncQuizQuestions(
  quizId: string,
  incomingQuestions: QuestionFormValues[],
): Promise<void> {
  const existingRes = await apiClient.get<Question[]>('/questions', {
    params: { quizId },
  });

  const incomingIds = new Set(
    incomingQuestions.map((q) => q.id).filter((id): id is string => Boolean(id)),
  );
  const removedIds = existingRes.data
    .filter((q) => !incomingIds.has(q.id))
    .map((q) => q.id);

  const existingUpdates = incomingQuestions.filter(
    (q): q is QuestionFormValues & { id: string } => Boolean(q.id),
  );
  const newQuestions = incomingQuestions.filter((q) => !q.id);

  await Promise.all([
    ...removedIds.map((id) => apiClient.delete(`/questions/${id}`)),
    ...existingUpdates.map((q) =>
      apiClient.patch<Question>(`/questions/${q.id}`, {
        text: q.text.trim(),
        type: q.type,
        options: normalizeOptions(q.options),
      }),
    ),
  ]);

  if (newQuestions.length === 0) return;

  // Fetch all question IDs once, then increment sequentially so new IDs never collide.
  const allQuestionsRes = await apiClient.get<Question[]>('/questions');
  const existingIds = allQuestionsRes.data.map((q) => q.id);

  for (const q of newQuestions) {
    const nextId = computeNextPrefixedId(existingIds, 'q');
    existingIds.push(nextId);

    await apiClient.post<Question>('/questions', {
      id: nextId,
      quizId,
      text: q.text.trim(),
      type: q.type,
      options: normalizeOptions(q.options),
    });
  }
}

/** Fetch quizzes, questions, and derived attempt stats scoped to `instructorId`. */
export async function getInstructorQuizzesData(
  instructorId: string,
): Promise<InstructorQuizzesData> {
  const [coursesRes, quizzesRes, questionsRes, attemptsRes] = await Promise.all([
    apiClient.get<Course[]>('/courses'),
    apiClient.get<Quiz[]>('/quizzes'),
    apiClient.get<Question[]>('/questions'),
    apiClient.get<QuizAttempt[]>('/quizAttempts'),
  ]);

  const instructorCourses = coursesRes.data
    .filter((course) => course.instructorId === instructorId)
    .sort((a, b) => a.title.localeCompare(b.title));

  const courseById = new Map<string, Course>(
    instructorCourses.map((course) => [course.id, course]),
  );

  const scopedQuizzes = quizzesRes.data.filter((quiz) => courseById.has(quiz.courseId));
  const quizIds = new Set(scopedQuizzes.map((quiz) => quiz.id));

  const questionsByQuiz = new Map<string, Question[]>();
  for (const question of questionsRes.data) {
    if (!quizIds.has(question.quizId)) continue;
    const list = questionsByQuiz.get(question.quizId) ?? [];
    list.push(question);
    questionsByQuiz.set(question.quizId, list);
  }

  const attemptStatsByQuiz = new Map<string, { total: number; passed: number }>();
  for (const attempt of attemptsRes.data) {
    if (!quizIds.has(attempt.quizId) || !attempt.submittedAt) continue;
    const stats = attemptStatsByQuiz.get(attempt.quizId) ?? { total: 0, passed: 0 };
    stats.total += 1;
    if (attempt.passed) stats.passed += 1;
    attemptStatsByQuiz.set(attempt.quizId, stats);
  }

  const quizRows: QuizRow[] = scopedQuizzes
    .map((quiz) => {
      const questions = questionsByQuiz.get(quiz.id) ?? [];
      const stats = attemptStatsByQuiz.get(quiz.id);
      const attemptCount = stats?.total ?? 0;
      const passRatePercent =
        stats && stats.total > 0
          ? Math.round((stats.passed / stats.total) * 1000) / 10
          : null;

      return {
        ...quiz,
        courseTitle: courseById.get(quiz.courseId)?.title ?? 'Unknown course',
        questionCount: questions.length,
        questionTypeSummary: summarizeQuestionTypes(questions),
        attemptCount,
        passRatePercent,
        questions,
      };
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return {
    courses: instructorCourses.map((c) => ({
      id: c.id,
      title: c.title,
      status: c.status,
    })),
    quizzes: quizRows,
  };
}

/** Fetch assigned courses (and existing quiz + questions when editing) for the Quiz Builder. */
export async function getQuizBuilderData(
  instructorId: string,
  quizId?: string,
): Promise<QuizBuilderData> {
  const coursesRes = await apiClient.get<Course[]>('/courses');
  const instructorCourses = coursesRes.data
    .filter((course) => course.instructorId === instructorId)
    .sort((a, b) => a.title.localeCompare(b.title));

  const courses: InstructorCourseOption[] = instructorCourses.map((c) => ({
    id: c.id,
    title: c.title,
    status: c.status,
  }));

  if (!quizId) {
    return { courses, quiz: null, questions: [] };
  }

  const courseIds = new Set(instructorCourses.map((c) => c.id));
  const [quizRes, questionsRes] = await Promise.all([
    apiClient.get<Quiz>(`/quizzes/${quizId}`),
    apiClient.get<Question[]>('/questions', { params: { quizId } }),
  ]);

  if (!courseIds.has(quizRes.data.courseId)) {
    throw new Error('You do not have permission to edit this quiz.');
  }

  return {
    courses,
    quiz: quizRes.data,
    questions: questionsRes.data,
  };
}

/** Create or update a quiz, sync its questions in `db.json`, and log an instructor activity. */
export async function saveQuizWithQuestions(
  instructorId: string,
  values: QuizFormValues,
  quizId?: string,
): Promise<Quiz> {
  await assertCourseOwnership(values.courseId, instructorId);

  let savedQuiz: Quiz;
  if (quizId) {
    const response = await apiClient.patch<Quiz>(`/quizzes/${quizId}`, {
      courseId: values.courseId,
      title: values.title.trim(),
      timeLimitMinutes: values.timeLimitMinutes,
      passPercent: values.passPercent,
      maxAttempts: values.maxAttempts,
    });
    savedQuiz = response.data;
  } else {
    const newQuizId = await generateNextId('quizzes');
    const response = await apiClient.post<Quiz>('/quizzes', {
      id: newQuizId,
      courseId: values.courseId,
      title: values.title.trim(),
      timeLimitMinutes: values.timeLimitMinutes,
      passPercent: values.passPercent,
      maxAttempts: values.maxAttempts,
      createdAt: new Date().toISOString(),
    });
    savedQuiz = response.data;
  }

  await syncQuizQuestions(savedQuiz.id, values.questions);

  const activityId = await generateNextId('activities');
  await apiClient.post('/activities', {
    id: activityId,
    userId: instructorId,
    action: quizId ? 'updated_quiz' : 'created_quiz',
    targetTitle: savedQuiz.title,
    createdAt: new Date().toISOString(),
  });

  return savedQuiz;
}

/** Delete a quiz along with its child questions and student attempts after ownership check. */
export async function deleteQuizWithChildren(
  instructorId: string,
  quizId: string,
): Promise<void> {
  const quizRes = await apiClient.get<Quiz>(`/quizzes/${quizId}`);
  await assertCourseOwnership(quizRes.data.courseId, instructorId);

  const [questionsRes, attemptsRes] = await Promise.all([
    apiClient.get<Question[]>('/questions', { params: { quizId } }),
    apiClient.get<QuizAttempt[]>('/quizAttempts', { params: { quizId } }),
  ]);

  await Promise.all([
    ...questionsRes.data.map((q) => apiClient.delete(`/questions/${q.id}`)),
    ...attemptsRes.data.map((a) => apiClient.delete(`/quizAttempts/${a.id}`)),
  ]);

  await apiClient.delete(`/quizzes/${quizId}`);
}