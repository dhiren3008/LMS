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

/** Format recent (<24h) timestamps relatively and older ones in IST, plus full IST tooltip. */
export function formatRelativeOrDateIST(isoDate: string): { display: string; fullIST: string } {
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
