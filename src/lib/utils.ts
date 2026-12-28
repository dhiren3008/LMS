export const IST_TIMEZONE = 'Asia/Kolkata' as const;

/** Return up to two uppercase initials from a user's full name. */
export function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

/** Format an ISO UTC timestamp into an Indian Standard Time (IST) date & time string. */
export function formatDateTimeIST(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: IST_TIMEZONE,
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(parsed);
}
