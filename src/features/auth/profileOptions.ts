import { IST_TIMEZONE } from '@/lib/utils';
import type { NotificationDigest } from '@/types';

export const DEFAULT_TIMEZONE = IST_TIMEZONE;
export const DEFAULT_TIMEZONE_LABEL = 'Asia/Kolkata (IST · UTC+05:30)';

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
}

export const NOTIFICATION_DIGEST_OPTIONS: SelectOption<NotificationDigest>[] = [
  { value: 'instant', label: 'Instant (Deadlines & Quiz results)' },
  { value: 'daily', label: 'Daily digest' },
  { value: 'weekly', label: 'Weekly summary' },
  { value: 'off', label: 'Off (Critical alerts only)' },
];

/** Format an ISO timestamp into a concise "Member since MMM YYYY" label in IST. */
export function formatMemberSince(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return 'Member';
  const formatted = new Intl.DateTimeFormat('en-US', {
    timeZone: DEFAULT_TIMEZONE,
    month: 'short',
    year: 'numeric',
  }).format(parsed);
  return `Member since ${formatted}`;
}
