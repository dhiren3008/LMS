import { Bell } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { cn } from 'cn';
import { useAppSelector } from '@/app/hooks';
import { Button } from '@/components/ui/button';

/** Top-right header notification bell with live unread badge shared across all dashboards. */
export function NotificationBell() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const items = useAppSelector((state) => state.notifications.items);

  const unreadCount = items.filter((item) => !item.readAt).length;
  const isActive = pathname === '/notifications';
  const badgeLabel = unreadCount > 9 ? '9+' : String(unreadCount);

  return (
    <Button
      type="button"
      variant={isActive ? 'secondary' : 'ghost'}
      size="icon"
      onClick={() => navigate('/notifications')}
      className={cn('relative', isActive && 'text-primary')}
      aria-label={
        unreadCount > 0 ? `Notifications (${unreadCount} unread)` : 'Notifications'
      }
      title="Notifications Center"
    >
      <Bell className="h-4 w-4" />
      {unreadCount > 0 && (
        <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold leading-none text-destructive-foreground">
          {badgeLabel}
        </span>
      )}
    </Button>
  );
}
