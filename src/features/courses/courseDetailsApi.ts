import { apiClient } from '@/api/client';
import { toSafeUser } from '@/features/auth/authApi';
import { getCourseContent } from '@/features/courses/contentApi';
import type {
  Category,
  Course,
  Enrollment,
  Lesson,
  LessonProgress,
  Module,
  SafeUser,
  User,
} from '@/types';

export interface SyllabusModuleGroup {
  module: Module;
  lessons: Lesson[];
}

export interface StudentCourseDetails {
  course: Course;
  categoryName: string;
  instructor: SafeUser | null;
  syllabus: SyllabusModuleGroup[];
  totalLessonCount: number;
  freePreviewCount: number;
  isEnrolled: boolean;
  isCompleted: boolean;
  completedLessonIds: string[];
  progressPercent: number;
}

/** Load a published course's syllabus and enrollment state for a student. */
export async function getStudentCourseDetails(
  courseId: string,
  userId: string,
): Promise<StudentCourseDetails> {
  const [content, categoriesRes, usersRes, enrollmentsRes, progressRes] =
    await Promise.all([
      getCourseContent(courseId),
      apiClient.get<Category[]>('/categories'),
      apiClient.get<User[]>('/users'),
      apiClient.get<Enrollment[]>('/enrollments', {
        params: { userId, courseId },
      }),
      apiClient.get<LessonProgress[]>('/lessonProgress', {
        params: { userId, courseId },
      }),
    ]);

  if (content.course.status !== 'published') {
    throw new Error('This course is not currently available for students.');
  }

  const publishedLessons = content.lessons.filter((lesson) => lesson.published);
  const syllabus: SyllabusModuleGroup[] = content.modules
    .map((mod) => ({
      module: mod,
      lessons: publishedLessons
        .filter((lesson) => lesson.moduleId === mod.id)
        .sort((a, b) => a.position - b.position),
    }))
    .filter((group) => group.lessons.length > 0);

  const categoryMap = new Map(categoriesRes.data.map((cat) => [cat.id, cat]));
  const courseCategory = categoryMap.get(content.course.categoryId);
  const parentCategory = courseCategory?.parentId
    ? categoryMap.get(courseCategory.parentId)
    : courseCategory;

  const safeUsers = usersRes.data.map(toSafeUser);
  const instructor =
    safeUsers.find((user) => user.id === content.course.instructorId) ?? null;

  const enrollment = enrollmentsRes.data[0] ?? null;
  const isEnrolled = Boolean(enrollment);

  const publishedLessonIdSet = new Set(publishedLessons.map((lesson) => lesson.id));
  const completedLessonIds = progressRes.data
    .filter((p) => p.completed && publishedLessonIdSet.has(p.lessonId))
    .map((p) => p.lessonId);

  const totalLessonCount = publishedLessons.length;
  const progressPercent = isEnrolled
    ? totalLessonCount > 0
      ? Math.round((completedLessonIds.length / totalLessonCount) * 100)
      : enrollment?.completedAt
        ? 100
        : 0
    : 0;
  const isCompleted =
    isEnrolled && (Boolean(enrollment?.completedAt) || progressPercent === 100);

  return {
    course: content.course,
    categoryName: parentCategory?.name ?? courseCategory?.name ?? 'General',
    instructor,
    syllabus,
    totalLessonCount,
    freePreviewCount: publishedLessons.filter((lesson) => lesson.isPreview).length,
    isEnrolled,
    isCompleted,
    completedLessonIds,
    progressPercent,
  };
}
