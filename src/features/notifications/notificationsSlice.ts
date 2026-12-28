import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { logout } from '@/features/auth/authSlice';
import {
  getUserNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '@/features/notifications/notificationsApi';
import type { Notification } from '@/types';

export interface NotificationsState {
  items: Notification[];
  status: 'idle' | 'loading' | 'succeeded' | 'failed';
  error: string | null;
  actionError: string | null;
  markingIds: string[];
  isMarkingAll: boolean;
}

const initialState: NotificationsState = {
  items: [],
  status: 'idle',
  error: null,
  actionError: null,
  markingIds: [],
  isMarkingAll: false,
};

/** Load notifications for the currently logged-in user from db.json. */
export const fetchNotifications = createAsyncThunk<Notification[], string>(
  'notifications/fetchUserNotifications',
  async (userId) => getUserNotifications(userId),
);

/** Mark a single notification as read in db.json (guarded against duplicate clicks). */
export const markNotificationAsRead = createAsyncThunk<
  Notification,
  string,
  { state: { notifications: NotificationsState } }
>(
  'notifications/markOneAsRead',
  async (notificationId) => markNotificationRead(notificationId),
  {
    condition: (notificationId, { getState }) => {
      const { markingIds, items } = getState().notifications;
      const target = items.find((item) => item.id === notificationId);
      return Boolean(target && !target.readAt && !markingIds.includes(notificationId));
    },
  },
);

/** Mark all unread notifications for the current user as read in db.json. */
export const markAllNotificationsAsRead = createAsyncThunk<
  Notification[],
  void,
  { state: { notifications: NotificationsState } }
>(
  'notifications/markAllAsRead',
  async (_, { getState }) => {
    const unreadIds = getState()
      .notifications.items.filter((item) => !item.readAt)
      .map((item) => item.id);
    return markAllNotificationsRead(unreadIds);
  },
  {
    condition: (_, { getState }) => {
      const { isMarkingAll, items } = getState().notifications;
      return !isMarkingAll && items.some((item) => !item.readAt);
    },
  },
);

const notificationsSlice = createSlice({
  name: 'notifications',
  initialState,
  reducers: {
    clearNotificationActionError(state) {
      state.actionError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchNotifications.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchNotifications.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload;
        state.error = null;
      })
      .addCase(fetchNotifications.rejected, (state, action) => {
        state.status = 'failed';
        state.error =
          action.error.message || 'Could not load notifications. Make sure json-server is running.';
      })
      .addCase(markNotificationAsRead.pending, (state, action) => {
        state.actionError = null;
        if (!state.markingIds.includes(action.meta.arg)) {
          state.markingIds.push(action.meta.arg);
        }
      })
      .addCase(markNotificationAsRead.fulfilled, (state, action) => {
        state.markingIds = state.markingIds.filter((id) => id !== action.payload.id);
        state.items = state.items.map((item) =>
          item.id === action.payload.id ? action.payload : item,
        );
      })
      .addCase(markNotificationAsRead.rejected, (state, action) => {
        state.markingIds = state.markingIds.filter((id) => id !== action.meta.arg);
        state.actionError = action.error.message || 'Could not mark notification as read.';
      })
      .addCase(markAllNotificationsAsRead.pending, (state) => {
        state.isMarkingAll = true;
        state.actionError = null;
      })
      .addCase(markAllNotificationsAsRead.fulfilled, (state, action) => {
        state.isMarkingAll = false;
        const updatedMap = new Map(action.payload.map((item) => [item.id, item]));
        state.items = state.items.map((item) => updatedMap.get(item.id) ?? item);
      })
      .addCase(markAllNotificationsAsRead.rejected, (state, action) => {
        state.isMarkingAll = false;
        state.actionError = action.error.message || 'Could not mark all notifications as read.';
      })
      .addCase(logout, () => initialState);
  },
});

export const { clearNotificationActionError } = notificationsSlice.actions;
export default notificationsSlice.reducer;
