import { useRef } from 'react';
import { Upload, X } from 'lucide-react';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { UserAvatar } from '@/components/shared/UserAvatar';
import { Button } from '@/components/ui/button';
import { CardHeader, CardTitle } from '@/components/ui/card';
import { formatMemberSince } from '@/features/auth/profileOptions';
import { validateAndReadFile } from '@/lib/file';
import type { UserRole } from '@/types';

const PHOTO_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp'];
const MAX_PHOTO_SIZE_MB = 0.5;

interface ProfileIdentityHeaderProps {
  name: string;
  role: UserRole;
  createdAt: string;
  avatarUrl: string;
  disabled: boolean;
  onPhotoChange: (dataUrl: string) => void;
  onPhotoError: (message: string) => void;
}

/** Profile card header displaying avatar preview, role badge, join date, and photo actions. */
export function ProfileIdentityHeader({
  name,
  role,
  createdAt,
  avatarUrl,
  disabled,
  onPhotoChange,
  onPhotoError,
}: ProfileIdentityHeaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handlePhotoSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const fileInfo = await validateAndReadFile(file, PHOTO_EXTENSIONS, MAX_PHOTO_SIZE_MB);
      onPhotoChange(fileInfo.dataUrl);
    } catch (err) {
      onPhotoError(err instanceof Error ? err.message : 'Could not read the selected photo.');
    } finally {
      event.target.value = '';
    }
  };

  return (
    <CardHeader className="border-b border-border/60 pb-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <UserAvatar name={name} src={avatarUrl} size="lg" className="border border-border" />
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle className="text-base">{name}</CardTitle>
              <StatusBadge status={role} />
            </div>
            <p className="text-xs text-muted-foreground">{formatMemberSince(createdAt)}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            disabled={disabled}
            onChange={handlePhotoSelect}
            className="hidden"
            aria-label="Upload profile photo"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="h-3.5 w-3.5" />
            Upload photo
          </Button>
          {avatarUrl && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={disabled}
              onClick={() => onPhotoChange('')}
              className="text-muted-foreground hover:text-destructive"
            >
              <X className="h-3.5 w-3.5" />
              Remove
            </Button>
          )}
        </div>
      </div>
    </CardHeader>
  );
}
