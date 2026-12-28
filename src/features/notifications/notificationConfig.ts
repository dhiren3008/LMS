import {
  Award,
  Bell,
  BookOpen,
  ClipboardCheck,
  Clock,
  FileCheck,
  Megaphone,
  ShieldAlert,
  type LucideIcon,
} from 'lucide-react';
import { formatDateTimeIST, IST_TIMEZONE } from '@/lib/utils';
import type { NotificationType, UserRole } from '@/types';

export interface NotificationTypeMeta {
  defaultTitle: string;
  icon: LucideIcon;
  iconClass: string;
}

export interface NotificationFilterTab {
  key: string;
  label: string;
  type?: NotificationType;
}

const NOTIFICATION_META: Record<NotificationType, NotificationTypeMeta> = {
  enrollment: {
    defaultTitle: 'Course enrollment update',
    icon: BookOpen,
    iconClass: 'text-primary',
  },
  deadline: {
    defaultTitle: 'Assignment deadline approaching',
    icon: Clock,
    iconClass: 'text-warning',
  },
  quiz_result: {
    defaultTitle: 'Quiz score published',
    icon: ClipboardCheck,
    iconClass: 'text-success',
  },
  certificate: {
    defaultTitle: 'Course completion certificate issued',
    icon: Award,
    iconClass: 'text-primary',
  },
  submission: {
    defaultTitle: 'New assignment submission',
    icon: FileCheck,
    iconClass: 'text-primary',
  },
  announcement: {
    defaultTitle: 'Course & platform announcement',
    icon: Megaphone,
    iconClass: 'text-primary',
  },
  system: {
    defaultTitle: 'System notice',
    icon: ShieldAlert,
    iconClass: 'text-destructive',
  },
};

const FALLBACK_META: NotificationTypeMeta = {
  defaultTitle: 'Notification',
  icon: Bell,
  iconClass: 'text-muted-foreground',
};

const ROLE_CATEGORY_TABS: Record<UserRole, NotificationFilterTab[]> = {
  admin: [
    { key: 'enrollment', label: 'Enrollments', type: 'enrollment' },
    { key: 'system', label: 'System', type: 'system' },
    { key: 'announcement', label: 'Announcements', type: 'announcement' },
  ],
  instructor: [
    { key: 'submission', label: 'Submissions', type: 'submission' },
    { key: 'enrollment', label: 'Enrollments', type: 'enrollment' },
    { key: 'announcement', label: 'Announcements', type: 'announcement' },
  ],
  student: [
    { key: 'deadline', label: 'Deadlines', type: 'deadline' },
    { key: 'quiz_result', label: 'Quiz Results', type: 'quiz_result' },
    { key: 'enrollment', label: 'Enrollments', type: 'enrollment' },
  ],
};

/** Return icon, semantic color class, and fallback title for a notification type. */
export function getNotificationMeta(type: string): NotificationTypeMeta {
  return NOTIFICATION_META[type as NotificationType] ?? FALLBACK_META;
}

/** Return filter tabs tailored to the current user's role. */
export function getNotificationTabs(role: UserRole): NotificationFilterTab[] {
  return [
    { key: 'all', label: 'All' },
    { key: 'unread', label: 'Unread' },
    ...ROLE_CATEGORY_TABS[role],
  ];
}

/** Format recent (<24h) notifications relatively and older ones in IST, plus full IST tooltip. */
export function formatNotificationTime(isoDate: string): { display: string; fullIST: string } {
  const parsed = new Date(isoDate);
  const fullIST = formatDateTimeIST(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return { display: '—', fullIST };
  }

  const diffSeconds = Math.floor((Date.now() - parsed.getTime()) / 1000);
  if (diffSeconds >= 0 && diffSeconds < 60) {
    return { display: 'Just now', fullIST };
  }
  if (diffSeconds >= 60 && diffSeconds < 3600) {
    const mins = Math.floor(diffSeconds / 60);
    return { display: `${mins} ${mins === 1 ? 'minute' : 'minutes'} ago`, fullIST };
  }
  if (diffSeconds >= 3600 && diffSeconds < 86400) {
    const hours = Math.floor(diffSeconds / 3600);
    return { display: `${hours} ${hours === 1 ? 'hour' : 'hours'} ago`, fullIST };
  }

  const display = new Intl.DateTimeFormat('en-IN', {
    timeZone: IST_TIMEZONE,
    dateStyle: 'medium',
  }).format(parsed);
  return { display, fullIST };
}
