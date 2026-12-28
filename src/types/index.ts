export type UserRole = 'admin' | 'instructor' | 'student';
export type NotificationDigest = 'instant' | 'daily' | 'weekly' | 'off';
export type CourseStatus = 'draft' | 'published';
export type CourseLevel = 'beginner' | 'intermediate' | 'advanced';
export type QuestionType = 'single' | 'multiple';

export interface User {
  id: string;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  avatar: string;
  timezone?: string;
  notificationDigest?: NotificationDigest;
  active: boolean;
  createdAt: string;
}

export type SafeUser = Omit<User, 'password'>;

export interface Category {
  id: string;
  name: string;
  parentId: string | null;
}

export interface Course {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  categoryId: string;
  subcategoryId: string | null;
  price: number;
  isFree: boolean;
  level: CourseLevel;
  status: CourseStatus;
  instructorId: string;
  createdAt: string;
}

export interface Module {
  id: string;
  courseId: string;
  title: string;
  position: number;
}

export interface Lesson {
  id: string;
  moduleId: string;
  courseId: string;
  title: string;
  description: string;
  videoUrl: string;
  attachmentUrl: string;
  attachmentName: string;
  position: number;
  isPreview: boolean;
  published: boolean;
}

export interface Enrollment {
  id: string;
  userId: string;
  courseId: string;
  enrolledAt: string;
  completedAt: string | null;
}

export interface Payment {
  id: string;
  userId: string;
  courseId: string;
  enrollmentId: string;
  amount: number;
  createdAt: string;
}

export interface LessonProgress {
  id: string;
  userId: string;
  lessonId: string;
  courseId: string;
  lastSecond: number;
  completed: boolean;
  updatedAt: string;
}

export interface Bookmark {
  id: string;
  userId: string;
  lessonId: string;
  courseId: string;
  createdAt: string;
}

export interface Quiz {
  id: string;
  courseId: string;
  title: string;
  timeLimitMinutes: number;
  passPercent: number;
  maxAttempts: number;
  createdAt: string;
}

export interface QuestionOption {
  id: string;
  text: string;
  isCorrect: boolean;
}

export interface Question {
  id: string;
  quizId: string;
  text: string;
  type: QuestionType;
  options: QuestionOption[];
}

export interface QuizAttempt {
  id: string;
  quizId: string;
  userId: string;
  attemptNo: number;
  startedAt: string;
  expiresAt: string;
  submittedAt: string | null;
  answers: Record<string, string[]>;
  scorePercent: number | null;
  passed: boolean | null;
}

export interface Assignment {
  id: string;
  courseId: string;
  title: string;
  description: string;
  deadline: string;
  maxMarks: number;
  createdAt: string;
}

export interface Submission {
  id: string;
  assignmentId: string;
  userId: string;
  version: number;
  fileName: string;
  fileSize: number;
  fileUrl: string;
  isLate: boolean;
  marks: number | null;
  feedback: string;
  submittedAt: string;
}

export interface Certificate {
  id: string;
  code: string;
  userId: string;
  courseId: string;
  templateName: string;
  issuedAt: string;
}

export type NotificationType =
  | 'enrollment'
  | 'deadline'
  | 'quiz_result'
  | 'certificate'
  | 'submission'
  | 'announcement'
  | 'system';

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType | (string & {});
  title?: string;
  message: string;
  readAt: string | null;
  createdAt: string;
}

export interface Activity {
  id: string;
  userId: string;
  action: string;
  targetTitle: string;
  createdAt: string;
}
