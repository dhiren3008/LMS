import { apiClient } from '@/api/client';
import { toSafeUser } from '@/features/auth/authApi';
import type { CourseFormValues } from '@/features/courses/courseSchemas';
import { generateNextId } from '@/lib/id';
import type { Category, Course, Lesson, Module, SafeUser, User } from '@/types';

export interface CourseFormOptions {
  categories: Category[];
  instructors: SafeUser[];
}

export interface CourseManagementRow extends Course {
  categoryName: string;
  instructorName: string;
  moduleCount: number;
  lessonCount: number;
}

export interface CourseManagementData {
  rows: CourseManagementRow[];
  categories: Category[];
  totalCount: number;
  publishedCount: number;
  draftCount: number;
}

/** Fetch all published courses for the student catalogue. */
export async function getPublishedCourses(): Promise<Course[]> {
  const response = await apiClient.get<Course[]>('/courses', {
    params: { status: 'published' },
  });
  return response.data;
}

/** Fetch courses enriched with category, instructor, and module/lesson counts for Admin management. */
export async function getCourseManagementData(): Promise<CourseManagementData> {
  const [coursesRes, categoriesRes, usersRes, modulesRes, lessonsRes] = await Promise.all([
    apiClient.get<Course[]>('/courses'),
    apiClient.get<Category[]>('/categories'),
    apiClient.get<User[]>('/users'),
    apiClient.get<Module[]>('/modules'),
    apiClient.get<Lesson[]>('/lessons'),
  ]);

  const categoryMap = new Map(categoriesRes.data.map((cat) => [cat.id, cat.name]));
  const userMap = new Map(usersRes.data.map((user) => [user.id, user.name]));

  const moduleCounts = new Map<string, number>();
  for (const mod of modulesRes.data) {
    moduleCounts.set(mod.courseId, (moduleCounts.get(mod.courseId) ?? 0) + 1);
  }

  const lessonCounts = new Map<string, number>();
  for (const lesson of lessonsRes.data) {
    lessonCounts.set(lesson.courseId, (lessonCounts.get(lesson.courseId) ?? 0) + 1);
  }

  const rows: CourseManagementRow[] = coursesRes.data.map((course) => ({
    ...course,
    categoryName: categoryMap.get(course.categoryId) ?? 'Uncategorized',
    instructorName: userMap.get(course.instructorId) ?? 'Unassigned',
    moduleCount: moduleCounts.get(course.id) ?? 0,
    lessonCount: lessonCounts.get(course.id) ?? 0,
  }));

  const publishedCount = rows.filter((c) => c.status === 'published').length;

  return {
    rows,
    categories: categoriesRes.data,
    totalCount: rows.length,
    publishedCount,
    draftCount: rows.length - publishedCount,
  };
}

/** Delete a course by ID from db.json. */
export async function deleteCourse(courseId: string): Promise<void> {
  await apiClient.delete(`/courses/${courseId}`);
}

/** Fetch categories and active instructors for the Create/Edit Course form. */
export async function getCourseFormOptions(): Promise<CourseFormOptions> {
  const [categoriesRes, usersRes] = await Promise.all([
    apiClient.get<Category[]>('/categories'),
    apiClient.get<User[]>('/users', { params: { role: 'instructor', active: true } }),
  ]);

  const instructors: SafeUser[] = usersRes.data.map(toSafeUser);
  return { categories: categoriesRes.data, instructors };
}

/** Fetch a single course by ID for editing. */
export async function getCourseById(courseId: string): Promise<Course> {
  const response = await apiClient.get<Course>(`/courses/${courseId}`);
  return response.data;
}

/** Create a new course record in db.json. */
export async function createCourse(values: CourseFormValues): Promise<Course> {
  const id = await generateNextId('courses');
  const response = await apiClient.post<Course>('/courses', {
    id,
    ...values,
    subcategoryId: values.subcategoryId || null,
    price: values.isFree ? 0 : values.price,
    createdAt: new Date().toISOString(),
  });
  return response.data;
}

/** Update an existing course record in db.json. */
export async function updateCourse(
  courseId: string,
  values: CourseFormValues,
): Promise<Course> {
  const response = await apiClient.patch<Course>(`/courses/${courseId}`, {
    ...values,
    subcategoryId: values.subcategoryId || null,
    price: values.isFree ? 0 : values.price,
  });
  return response.data;
}
