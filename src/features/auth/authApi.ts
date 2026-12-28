import { apiClient } from '@/api/client';
import { generateNextId } from '@/lib/id';
import type { SafeUser, User } from '@/types';

/** Remove the password field before storing or returning a user to Redux/UI. */
export function toSafeUser(user: User): SafeUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatar: user.avatar,
    active: user.active,
    createdAt: user.createdAt,
  };
}

/** Throw a clear error if an account has been deactivated by an admin. */
function assertActiveUser(user: User): void {
  if (!user.active) {
    throw new Error('Your account has been deactivated. Please contact an administrator.');
  }
}

/** Look up a user by normalized email from db.json (returns null if not found). */
async function findUserByEmail(email: string): Promise<User | null> {
  const normalizedEmail = email.trim().toLowerCase();
  const response = await apiClient.get<User[]>('/users', {
    params: { email: normalizedEmail },
  });
  return response.data[0] ?? null;
}

/** Verify email, password, and active status against db.json. */
export async function loginUser(email: string, password: string): Promise<SafeUser> {
  const user = await findUserByEmail(email);
  if (!user || user.password !== password) {
    throw new Error('Invalid email or password.');
  }
  assertActiveUser(user);
  return toSafeUser(user);
}

/** Register a new student account after checking that the email is unique. */
export async function registerStudent(
  name: string,
  email: string,
  password: string,
): Promise<SafeUser> {
  const normalizedEmail = email.trim().toLowerCase();
  const existing = await findUserByEmail(normalizedEmail);
  if (existing) {
    throw new Error('An account with this email already exists.');
  }

  const id = await generateNextId('users', 'student');
  const response = await apiClient.post<User>('/users', {
    id,
    name: name.trim(),
    email: normalizedEmail,
    password,
    role: 'student',
    avatar: '',
    active: true,
    createdAt: new Date().toISOString(),
  });
  return toSafeUser(response.data);
}

/** Confirm an active account exists for the given email before resetting its password. */
export async function verifyEmailExists(email: string): Promise<{ id: string; name: string }> {
  const user = await findUserByEmail(email);
  if (!user) {
    throw new Error('No account found with that email address.');
  }
  assertActiveUser(user);
  return { id: user.id, name: user.name };
}

/** Save a new password for a verified user in db.json. */
export async function resetUserPassword(userId: string, newPassword: string): Promise<void> {
  await apiClient.patch(`/users/${userId}`, { password: newPassword });
}

/** Re-fetch a user on app startup to confirm the saved session is still valid and active. */
export async function fetchUserById(userId: string): Promise<SafeUser> {
  const response = await apiClient.get<User>(`/users/${userId}`);
  assertActiveUser(response.data);
  return toSafeUser(response.data);
}

/** Update the logged-in user's name and avatar URL in db.json. */
export async function updateUserProfile(
  userId: string,
  data: { name: string; avatar: string },
): Promise<SafeUser> {
  const response = await apiClient.patch<User>(`/users/${userId}`, {
    name: data.name.trim(),
    avatar: data.avatar.trim(),
  });
  return toSafeUser(response.data);
}

/** Verify the user's current password before updating to a new password. */
export async function changeUserPassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  const response = await apiClient.get<User>(`/users/${userId}`);
  if (response.data.password !== currentPassword) {
    throw new Error('Current password is incorrect.');
  }
  await apiClient.patch(`/users/${userId}`, { password: newPassword });
}
