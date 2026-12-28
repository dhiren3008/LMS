import { cn } from 'cn';
import { Button } from '@/components/ui/button';
import {
  formatNotificationTime,
  getNotificationMeta,
} from '@/features/notifications/notificationConfig';
import type { Notification } from '@/types';

interface NotificationRowProps {
  notification: Notification;
  isMarking: boolean;
  onMarkRead: (id: string) => void;
}

/** Single notification item row with type icon, unread badge, IST tooltip, and Mark read action. */
export function NotificationRow({
  notification,
  isMarking,
  onMarkRead,
}: NotificationRowProps) {
  const isUnread = !notification.readAt;
  const meta = getNotificationMeta(notification.type);
  const Icon = meta.icon;
  const { display, fullIST } = formatNotificationTime(notification.createdAt);

  return (
    <div
      className={cn(
        'flex flex-col gap-3 px-5 py-4 transition-colors sm:flex-row sm:items-start sm:justify-between',
        isUnread && 'bg-primary/3',
      )}
    >
      <div className="flex min-w-0 items-start gap-3">
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary">
          <Icon className={cn('h-4 w-4', meta.iconClass)} />
        </div>

        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className={cn('text-sm text-foreground', isUnread ? 'font-semibold' : 'font-medium')}>
              {notification.title || meta.defaultTitle}
            </p>
            {isUnread && (
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                Unread
              </span>
            )}
          </div>

          <p className="text-sm text-muted-foreground">{notification.message}</p>

          <p className="text-xs text-muted-foreground" title={fullIST}>
            {display}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center self-end sm:self-center">
        {isUnread ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={isMarking}
            onClick={() => onMarkRead(notification.id)}
            className="text-primary hover:bg-primary/10 hover:text-primary"
          >
            {isMarking ? 'Marking...' : 'Mark read'}
          </Button>
        ) : (
          <span className="px-2.5 text-xs font-medium text-muted-foreground">Read</span>
        )}
      </div>
    </div>
  );
}
