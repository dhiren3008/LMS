import { apiClient } from '@/api/client';
import type { Notification } from '@/types';

/** Fetch all notifications for the given user, sorted newest-first. */
export async function getUserNotifications(userId: string): Promise<Notification[]> {
  const response = await apiClient.get<Notification[]>('/notifications', {
    params: { userId },
  });
  return [...response.data].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

/** Mark a single notification as read in db.json and return the updated record. */
export async function markNotificationRead(notificationId: string): Promise<Notification> {
  const response = await apiClient.patch<Notification>(`/notifications/${notificationId}`, {
    readAt: new Date().toISOString(),
  });
  return response.data;
}

/** Mark all provided unread notifications as read in db.json. */
export async function markAllNotificationsRead(
  notificationIds: string[],
): Promise<Notification[]> {
  if (notificationIds.length === 0) return [];
  const readAt = new Date().toISOString();
  return Promise.all(
    notificationIds.map(async (id) => {
      const response = await apiClient.patch<Notification>(`/notifications/${id}`, {
        readAt,
      });
      return response.data;
    }),
  );
}
