import type { UserRole } from '@/types';

const ROLE_HOME_PATHS: Record<UserRole, string> = {
  admin: '/admin',
  instructor: '/instructor',
  student: '/student',
};

/** Return the default dashboard route for a given user role. */
export function getRoleHomePath(role: UserRole): string {
  return ROLE_HOME_PATHS[role];
}
