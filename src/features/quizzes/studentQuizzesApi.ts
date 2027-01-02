import { apiClient } from '@/api/client';
import type { SelectedFileInfo } from '@/lib/file';
import { generateNextId } from '@/lib/id';
import type {
  Assignment,
  Course,
  Enrollment,
  Question,
  Quiz,
  QuizAttempt,
  Submission,
} from '@/types';

export interface StudentQuizHubItem {
  quiz: Quiz;
  courseTitle: string;
  questionCount: number;
  attemptsUsed: number;
  activeAttemptId: string | null;
  latestCompletedAttempt: QuizAttempt | null;
  hasPassed: boolean;
  canStartOrRetake: boolean;
}

export interface StudentAssignmentHubItem {
  assignment: Assignment;
  courseTitle: string;
  latestSubmission: Submission | null;
  submissionCount: number;
  isPastDue: boolean;
}

export interface StudentQuizzesHubData {
  quizzes: StudentQuizHubItem[];
  assignments: StudentAssignmentHubItem[];
}

export interface StudentQuestionPrompt {
  id: string;
  quizId: string;
  text: string;
  type: Question['type'];
  options: Array<{ id: string; text: string }>;
}

export interface QuizPlayerData {
  quiz: Quiz;
  courseTitle: string;
  attempt: QuizAttempt;
  questions: StudentQuestionPrompt[];
}

export interface QuizQuestionFeedbackItem {
  questionId: string;
  text: string;
  selectedTexts: string[];
  correctTexts: string[];
  isCorrect: boolean;
}

export interface QuizResultsData {
  quiz: Quiz;
  courseTitle: string;
  attempt: QuizAttempt;
  totalQuestions: number;
  correctCount: number;
  timeTakenSeconds: number;
  feedback: QuizQuestionFeedbackItem[];
}

function isExactAnswerMatch(question: Question, selectedIds: string[]): boolean {
  const correctIds = question.options
    .filter((opt) => opt.isCorrect)
    .map((opt) => opt.id)
    .sort();
  const normalizedSelected = [...new Set(selectedIds)].sort();
  if (correctIds.length !== normalizedSelected.length) return false;
  return correctIds.every((id, index) => id === normalizedSelected[index]);
}

/** Load quizzes and assignments scoped to the student's enrolled published courses. */
export async function getStudentQuizzesHubData(
  userId: string,
): Promise<StudentQuizzesHubData> {
  const [
    coursesRes,
    enrollmentsRes,
    quizzesRes,
    questionsRes,
    attemptsRes,
    assignmentsRes,
    submissionsRes,
  ] = await Promise.all([
    apiClient.get<Course[]>('/courses'),
    apiClient.get<Enrollment[]>('/enrollments', { params: { userId } }),
    apiClient.get<Quiz[]>('/quizzes'),
    apiClient.get<Question[]>('/questions'),
    apiClient.get<QuizAttempt[]>('/quizAttempts', { params: { userId } }),
    apiClient.get<Assignment[]>('/assignments'),
    apiClient.get<Submission[]>('/submissions', { params: { userId } }),
  ]);

  const enrolledCourseIds = new Set(enrollmentsRes.data.map((e) => e.courseId));
  const courseMap = new Map(
    coursesRes.data
      .filter((c) => c.status === 'published' && enrolledCourseIds.has(c.id))
      .map((c) => [c.id, c]),
  );

  const questionCountByQuiz = new Map<string, number>();
  for (const q of questionsRes.data) {
    questionCountByQuiz.set(q.quizId, (questionCountByQuiz.get(q.quizId) ?? 0) + 1);
  }

  const quizzes: StudentQuizHubItem[] = quizzesRes.data
    .filter((quiz) => courseMap.has(quiz.courseId))
    .map((quiz) => {
      const attempts = attemptsRes.data
        .filter((a) => a.quizId === quiz.id)
        .sort((a, b) => b.attemptNo - a.attemptNo);
      const activeAttempt = attempts.find((a) => !a.submittedAt) ?? null;
      const completedAttempts = attempts.filter((a) => Boolean(a.submittedAt));
      const latestCompletedAttempt = completedAttempts[0] ?? null;
      const hasPassed = completedAttempts.some((a) => a.passed === true);
      const attemptsUsed = completedAttempts.length;
      const questionCount = questionCountByQuiz.get(quiz.id) ?? 0;

      return {
        quiz,
        courseTitle: courseMap.get(quiz.courseId)?.title ?? 'Course',
        questionCount,
        attemptsUsed,
        activeAttemptId: activeAttempt?.id ?? null,
        latestCompletedAttempt,
        hasPassed,
        canStartOrRetake: questionCount > 0 && !hasPassed && attemptsUsed < quiz.maxAttempts,
      };
    });

  const nowMs = Date.now();
  const assignments: StudentAssignmentHubItem[] = assignmentsRes.data
    .filter((a) => courseMap.has(a.courseId))
    .sort((a, b) => a.deadline.localeCompare(b.deadline))
    .map((assignment) => {
      const subs = submissionsRes.data
        .filter((s) => s.assignmentId === assignment.id)
        .sort((a, b) => b.version - a.version);
      return {
        assignment,
        courseTitle: courseMap.get(assignment.courseId)?.title ?? 'Course',
        latestSubmission: subs[0] ?? null,
        submissionCount: subs.length,
        isPastDue: new Date(assignment.deadline).getTime() < nowMs,
      };
    });

  return { quizzes, assignments };
}

const inFlightPlayerRequests = new Map<string, Promise<QuizPlayerData>>();

/** Start a new quiz attempt or resume an existing unsubmitted one (deduped for Strict Mode). */
export function getQuizPlayerData(
  userId: string,
  quizId: string,
): Promise<QuizPlayerData> {
  const key = `${userId}:${quizId}`;
  const existingRequest = inFlightPlayerRequests.get(key);
  if (existingRequest) return existingRequest;

  const request = loadOrCreateQuizAttempt(userId, quizId).finally(() => {
    inFlightPlayerRequests.delete(key);
  });
  inFlightPlayerRequests.set(key, request);
  return request;
}

async function loadOrCreateQuizAttempt(
  userId: string,
  quizId: string,
): Promise<QuizPlayerData> {
  const [quizRes, questionsRes, attemptsRes] = await Promise.all([
    apiClient.get<Quiz>(`/quizzes/${quizId}`),
    apiClient.get<Question[]>('/questions', { params: { quizId } }),
    apiClient.get<QuizAttempt[]>('/quizAttempts', { params: { userId, quizId } }),
  ]);

  const quiz = quizRes.data;
  const [courseRes, enrollmentRes] = await Promise.all([
    apiClient.get<Course>(`/courses/${quiz.courseId}`),
    apiClient.get<Enrollment[]>('/enrollments', {
      params: { userId, courseId: quiz.courseId },
    }),
  ]);

  if (courseRes.data.status !== 'published' || enrollmentRes.data.length === 0) {
    throw new Error('You must be enrolled in this published course to take the quiz.');
  }

  if (questionsRes.data.length === 0) {
    throw new Error('This quiz does not have any questions yet.');
  }

  let attempt = attemptsRes.data.find((a) => !a.submittedAt) ?? null;

  if (!attempt) {
    const completedAttempts = attemptsRes.data.filter((a) => Boolean(a.submittedAt));
    if (completedAttempts.some((a) => a.passed === true)) {
      throw new Error('You have already passed this quiz.');
    }
    if (completedAttempts.length >= quiz.maxAttempts) {
      throw new Error('You have reached the maximum number of attempts for this quiz.');
    }

    const attemptId = await generateNextId('quizAttempts');
    const startedMs = Date.now();
    const expiresMs = startedMs + quiz.timeLimitMinutes * 60_000;
    const payload: QuizAttempt = {
      id: attemptId,
      quizId: quiz.id,
      userId,
      attemptNo: attemptsRes.data.length + 1,
      startedAt: new Date(startedMs).toISOString(),
      expiresAt: new Date(expiresMs).toISOString(),
      submittedAt: null,
      answers: {},
      scorePercent: null,
      passed: null,
    };
    const createdRes = await apiClient.post<QuizAttempt>('/quizAttempts', payload);
    attempt = createdRes.data;
  }

  const questions: StudentQuestionPrompt[] = questionsRes.data.map((q) => ({
    id: q.id,
    quizId: q.quizId,
    text: q.text,
    type: q.type,
    options: q.options.map((opt) => ({ id: opt.id, text: opt.text })),
  }));

  return {
    quiz,
    courseTitle: courseRes.data.title,
    attempt,
    questions,
  };
}

/** Persist in-progress quiz answers so selections survive a page reload. */
export async function saveQuizAnswers(
  attemptId: string,
  answers: Record<string, string[]>,
): Promise<void> {
  await apiClient.patch(`/quizAttempts/${attemptId}`, { answers });
}

/** Score and submit a quiz attempt with a duplicate-submit guard. */
export async function submitQuizAttempt(params: {
  attemptId: string;
  userId: string;
  answers: Record<string, string[]>;
}): Promise<QuizAttempt> {
  const attemptRes = await apiClient.get<QuizAttempt>(`/quizAttempts/${params.attemptId}`);
  const attempt = attemptRes.data;

  if (attempt.userId !== params.userId) {
    throw new Error('You do not have permission to submit this attempt.');
  }
  if (attempt.submittedAt) {
    throw new Error('This quiz attempt has already been submitted.');
  }

  const [quizRes, questionsRes] = await Promise.all([
    apiClient.get<Quiz>(`/quizzes/${attempt.quizId}`),
    apiClient.get<Question[]>('/questions', { params: { quizId: attempt.quizId } }),
  ]);

  const quiz = quizRes.data;
  const questions = questionsRes.data;
  const correctCount = questions.filter((q) =>
    isExactAnswerMatch(q, params.answers[q.id] ?? []),
  ).length;
  const scorePercent =
    questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0;
  const passed = scorePercent >= quiz.passPercent;
  const submittedAt = new Date().toISOString();

  const updatedRes = await apiClient.patch<QuizAttempt>(`/quizAttempts/${attempt.id}`, {
    answers: params.answers,
    submittedAt,
    scorePercent,
    passed,
  });

  const [notificationId, activityId] = await Promise.all([
    generateNextId('notifications'),
    generateNextId('activities'),
  ]);

  await Promise.all([
    apiClient.post('/notifications', {
      id: notificationId,
      userId: params.userId,
      type: 'quiz_result',
      title: passed ? 'Quiz passed' : 'Quiz completed',
      message: `You scored ${scorePercent}% on "${quiz.title}" (${passed ? 'Passed' : 'Did not pass'}).`,
      readAt: null,
      createdAt: submittedAt,
    }),
    apiClient.post('/activities', {
      id: activityId,
      userId: params.userId,
      action: 'completed_quiz',
      targetTitle: quiz.title,
      createdAt: submittedAt,
    }),
  ]);

  return updatedRes.data;
}

/** Load a completed quiz attempt with derived per-question feedback. */
export async function getQuizResultsData(
  userId: string,
  quizId: string,
  attemptId: string,
): Promise<QuizResultsData> {
  const [attemptRes, quizRes, questionsRes] = await Promise.all([
    apiClient.get<QuizAttempt>(`/quizAttempts/${attemptId}`),
    apiClient.get<Quiz>(`/quizzes/${quizId}`),
    apiClient.get<Question[]>('/questions', { params: { quizId } }),
  ]);

  const attempt = attemptRes.data;
  if (attempt.userId !== userId || attempt.quizId !== quizId) {
    throw new Error('You do not have permission to view these quiz results.');
  }
  if (!attempt.submittedAt) {
    throw new Error('This quiz attempt has not been submitted yet.');
  }

  const courseRes = await apiClient.get<Course>(`/courses/${quizRes.data.courseId}`);
  const feedback: QuizQuestionFeedbackItem[] = questionsRes.data.map((q) => {
    const selectedIds = attempt.answers[q.id] ?? [];
    const selectedTexts = q.options
      .filter((opt) => selectedIds.includes(opt.id))
      .map((opt) => opt.text);
    const correctTexts = q.options
      .filter((opt) => opt.isCorrect)
      .map((opt) => opt.text);

    return {
      questionId: q.id,
      text: q.text,
      selectedTexts,
      correctTexts,
      isCorrect: isExactAnswerMatch(q, selectedIds),
    };
  });

  const correctCount = feedback.filter((item) => item.isCorrect).length;
  const elapsedMs = Math.max(
    0,
    new Date(attempt.submittedAt).getTime() - new Date(attempt.startedAt).getTime(),
  );

  return {
    quiz: quizRes.data,
    courseTitle: courseRes.data.title,
    attempt,
    totalQuestions: feedback.length,
    correctCount,
    timeTakenSeconds: Math.round(elapsedMs / 1000),
    feedback,
  };
}

/** Submit a validated assignment file with version increment, late flag, and instructor notice. */
export async function submitStudentAssignment(params: {
  assignmentId: string;
  userId: string;
  studentName: string;
  file: SelectedFileInfo;
}): Promise<Submission> {
  const [assignmentRes, existingRes] = await Promise.all([
    apiClient.get<Assignment>(`/assignments/${params.assignmentId}`),
    apiClient.get<Submission[]>('/submissions', {
      params: { assignmentId: params.assignmentId, userId: params.userId },
    }),
  ]);

  const assignment = assignmentRes.data;
  const [courseRes, enrollmentRes] = await Promise.all([
    apiClient.get<Course>(`/courses/${assignment.courseId}`),
    apiClient.get<Enrollment[]>('/enrollments', {
      params: { userId: params.userId, courseId: assignment.courseId },
    }),
  ]);

  if (enrollmentRes.data.length === 0) {
    throw new Error('You must be enrolled in this course to submit an assignment.');
  }

  const maxVersion = existingRes.data.reduce((max, s) => Math.max(max, s.version), 0);
  const nextVersion = maxVersion + 1;
  const submittedAt = new Date().toISOString();
  const isLate = new Date(submittedAt).getTime() > new Date(assignment.deadline).getTime();

  const [submissionId, activityId, notificationId] = await Promise.all([
    generateNextId('submissions'),
    generateNextId('activities'),
    generateNextId('notifications'),
  ]);

  const createdRes = await apiClient.post<Submission>('/submissions', {
    id: submissionId,
    assignmentId: assignment.id,
    userId: params.userId,
    version: nextVersion,
    fileName: params.file.name,
    fileSize: params.file.size,
    fileUrl: params.file.dataUrl,
    isLate,
    marks: null,
    feedback: '',
    submittedAt,
  });

  const lateSuffix = isLate ? ' (Late)' : '';
  await Promise.all([
    apiClient.post('/activities', {
      id: activityId,
      userId: params.userId,
      action: 'submitted_assignment',
      targetTitle: assignment.title,
      createdAt: submittedAt,
    }),
    apiClient.post('/notifications', {
      id: notificationId,
      userId: courseRes.data.instructorId,
      type: 'submission',
      title: 'New assignment submission',
      message: `${params.studentName} submitted v${nextVersion} for "${assignment.title}"${lateSuffix}.`,
      readAt: null,
      createdAt: submittedAt,
    }),
  ]);

  return createdRes.data;
}
