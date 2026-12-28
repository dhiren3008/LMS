import { useMemo, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { cn } from 'cn';
import { useAppDispatch, useAppSelector } from '@/app/hooks';
import { ErrorStateCard } from '@/components/shared/ErrorStateCard';
import { FormAlert } from '@/components/shared/FormAlert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { NotificationRow } from '@/features/notifications/NotificationRow';
import { getNotificationTabs } from '@/features/notifications/notificationConfig';
import {
  fetchNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from '@/features/notifications/notificationsSlice';

/** Shared Notifications Center page for Admin, Instructor, and Student dashboards. */
export function NotificationsPage() {
  const dispatch = useAppDispatch();
  const currentUser = useAppSelector((state) => state.auth.currentUser);
  const { items, status, error, actionError, markingIds, isMarkingAll } = useAppSelector(
    (state) => state.notifications,
  );
  const [activeTab, setActiveTab] = useState('all');

  const unreadCount = useMemo(
    () => items.filter((item) => !item.readAt).length,
    [items],
  );

  const tabs = useMemo(
    () => (currentUser ? getNotificationTabs(currentUser.role) : []),
    [currentUser],
  );

  const selectedTab = tabs.find((tab) => tab.key === activeTab) ?? tabs[0];

  const filteredItems = useMemo(() => {
    if (!selectedTab || selectedTab.key === 'all') return items;
    if (selectedTab.key === 'unread') return items.filter((item) => !item.readAt);
    return items.filter((item) => item.type === selectedTab.type);
  }, [items, selectedTab]);

  if (!currentUser) return null;

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-semibold tracking-tight text-foreground">
            Notifications Center
          </h2>
          {unreadCount > 0 && (
            <span className="rounded-full border border-warning/40 bg-warning/20 px-2.5 py-0.5 text-xs font-semibold text-foreground">
              {unreadCount} Unread
            </span>
          )}
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={unreadCount === 0 || isMarkingAll}
          onClick={() => dispatch(markAllNotificationsAsRead())}
        >
          <CheckCheck className="h-4 w-4" />
          {isMarkingAll ? 'Marking all...' : 'Mark all as read'}
        </Button>
      </div>

      {/* Role-aware Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {tabs.map((tab) => {
          const isActive = selectedTab?.key === tab.key;
          const label = tab.key === 'unread' ? `${tab.label} (${unreadCount})` : tab.label;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                'rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
                isActive
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-card text-foreground hover:bg-muted',
              )}
            >
              {label}
            </button>
          );
        })}
      </div>

      <FormAlert message={actionError} variant="error" />

      {/* 3 Async States */}
      {status === 'loading' && items.length === 0 ? (
        <Card className="divide-y divide-border p-4">
          {[1, 2, 3].map((row) => (
            <div key={row} className="space-y-2 py-3">
              <div className="h-4 w-48 animate-pulse rounded bg-muted" />
              <div className="h-3 w-full max-w-md animate-pulse rounded bg-muted" />
            </div>
          ))}
        </Card>
      ) : status === 'failed' && items.length === 0 ? (
        <ErrorStateCard
          message={error ?? 'Could not load notifications.'}
          onRetry={() => dispatch(fetchNotifications(currentUser.id))}
        />
      ) : filteredItems.length === 0 ? (
        <Card className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-primary">
            <Bell className="h-5 w-5" />
          </div>
          <p className="text-sm font-medium text-foreground">No notifications here</p>
          <p className="text-xs text-muted-foreground">
            {activeTab === 'unread'
              ? 'You are all caught up on unread notifications.'
              : 'New updates for this category will appear here.'}
          </p>
        </Card>
      ) : (
        <Card className="divide-y divide-border overflow-hidden py-0">
          {filteredItems.map((notification) => (
            <NotificationRow
              key={notification.id}
              notification={notification}
              isMarking={markingIds.includes(notification.id) || isMarkingAll}
              onMarkRead={(id) => dispatch(markNotificationAsRead(id))}
            />
          ))}
        </Card>
      )}
    </div>
  );
}
