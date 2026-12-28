import { apiClient } from '@/api/client';

export type DbCollection =
  | 'users'
  | 'categories'
  | 'courses'
  | 'modules'
  | 'lessons'
  | 'enrollments'
  | 'payments'
  | 'lessonProgress'
  | 'bookmarks'
  | 'quizzes'
  | 'questions'
  | 'quizAttempts'
  | 'assignments'
  | 'submissions'
  | 'certificates'
  | 'notifications'
  | 'activities';

/** Central prefix registry aligned with db.json seed IDs across all 17 collections. */
export const COLLECTION_ID_PREFIXES: Record<DbCollection, string> = {
  users: 'user',
  categories: 'cat',
  courses: 'course',
  modules: 'mod',
  lessons: 'lesson',
  enrollments: 'enroll',
  payments: 'pay',
  lessonProgress: 'prog',
  bookmarks: 'bm',
  quizzes: 'quiz',
  questions: 'q',
  quizAttempts: 'attempt',
  assignments: 'assign',
  submissions: 'sub',
  certificates: 'cert',
  notifications: 'notif',
  activities: 'act',
};

/** Compute the next sequential `<prefix>-<max+1>` ID, ignoring non-matching IDs. */
export function computeNextPrefixedId(
  existingIds: readonly string[],
  prefix: string,
): string {
  const escaped = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`^${escaped}-(\\d+)$`);
  let maxNumber = 0;

  for (const id of existingIds) {
    const match = pattern.exec(id);
    if (!match) continue;
    const num = Number(match[1]);
    if (Number.isSafeInteger(num) && num > maxNumber) {
      maxNumber = num;
    }
  }

  return `${prefix}-${maxNumber + 1}`;
}

/** Fetch existing records in a collection and return the next aligned `<prefix>-<n>` ID. */
export async function generateNextId(
  collection: DbCollection,
  prefixOverride?: string,
): Promise<string> {
  const prefix = prefixOverride ?? COLLECTION_ID_PREFIXES[collection];
  const response = await apiClient.get<Array<{ id: string }>>(`/${collection}`);
  return computeNextPrefixedId(
    response.data.map((record) => record.id),
    prefix,
  );
}
