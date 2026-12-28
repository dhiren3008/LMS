import { useState } from 'react';
import { cn } from 'cn';
import { getInitials } from '@/lib/utils';

interface UserAvatarProps {
  name: string;
  src?: string;
  title?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES = {
  sm: 'h-9 w-9 text-xs',
  md: 'h-12 w-12 text-sm',
  lg: 'h-14 w-14 text-base',
};

/** Displays a user's avatar image and falls back cleanly to initials on missing/broken URL. */
export function UserAvatar({
  name,
  src = '',
  title,
  size = 'sm',
  className,
}: UserAvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const trimmedSrc = src.trim();
  const showImage = Boolean(trimmedSrc) && failedSrc !== trimmedSrc;

  if (showImage) {
    return (
      <img
        src={trimmedSrc}
        alt={name}
        title={title}
        onError={() => setFailedSrc(trimmedSrc)}
        className={cn('shrink-0 rounded-full object-cover', SIZE_CLASSES[size], className)}
      />
    );
  }

  return (
    <div
      title={title}
      className={cn(
        'flex shrink-0 items-center justify-center rounded-full bg-sidebar-primary font-semibold text-sidebar-primary-foreground',
        SIZE_CLASSES[size],
        className,
      )}
    >
      {getInitials(name)}
    </div>
  );
}
