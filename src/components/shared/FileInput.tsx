import { useId, useRef, useState } from 'react';
import { FileText, Upload, X } from 'lucide-react';
import { cn } from 'cn';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';

export interface SelectedFileInfo {
  file: File;
  name: string;
  size: number;
  dataUrl: string;
}

interface FileInputProps {
  label: string;
  accept: string;
  allowedExtensions: string[];
  maxSizeMB?: number;
  currentFileName?: string | null;
  helperText?: string;
  error?: string | null;
  disabled?: boolean;
  onFileSelect: (fileInfo: SelectedFileInfo | null) => void;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/** Browser-validated file picker that checks extension & max size before reading as Data URL. */
export function FileInput({
  label,
  accept,
  allowedExtensions,
  maxSizeMB = 2,
  currentFileName = null,
  helperText,
  error = null,
  disabled = false,
  onFileSelect,
}: FileInputProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [selectedMeta, setSelectedMeta] = useState<{ name: string; size: number } | null>(
    null,
  );

  const displayError = localError ?? error;
  const displayName = selectedMeta?.name ?? currentFileName;

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const lowerName = file.name.toLowerCase();
    const hasValidExt = allowedExtensions.some((ext) =>
      lowerName.endsWith(ext.toLowerCase()),
    );

    if (!hasValidExt) {
      setLocalError(`Allowed formats: ${allowedExtensions.join(', ')}`);
      event.target.value = '';
      return;
    }

    const maxBytes = maxSizeMB * 1024 * 1024;
    if (file.size > maxBytes) {
      setLocalError(`File size must be ${maxSizeMB} MB or less.`);
      event.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setLocalError(null);
      setSelectedMeta({ name: file.name, size: file.size });
      onFileSelect({
        file,
        name: file.name,
        size: file.size,
        dataUrl: typeof reader.result === 'string' ? reader.result : '',
      });
    };
    reader.onerror = () => {
      setLocalError('Could not read the selected file.');
    };
    reader.readAsDataURL(file);
  };

  const handleClear = () => {
    setLocalError(null);
    setSelectedMeta(null);
    if (inputRef.current) {
      inputRef.current.value = '';
    }
    onFileSelect(null);
  };

  return (
    <div className="space-y-1.5">
      <Label htmlFor={inputId}>{label}</Label>

      <div
        className={cn(
          'flex items-center justify-between gap-3 rounded-lg border border-dashed bg-card px-3 py-2.5 transition-colors',
          displayError ? 'border-destructive' : 'border-input',
          disabled && 'opacity-60',
        )}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-secondary text-primary">
            {displayName ? <FileText className="h-4 w-4" /> : <Upload className="h-4 w-4" />}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-foreground">
              {displayName ?? 'No file selected'}
            </p>
            <p className="text-xs text-muted-foreground">
              {selectedMeta
                ? formatFileSize(selectedMeta.size)
                : helperText ?? `${allowedExtensions.join(', ')} · Max ${maxSizeMB} MB`}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <input
            ref={inputRef}
            id={inputId}
            type="file"
            accept={accept}
            disabled={disabled}
            onChange={handleChange}
            className="hidden"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
          >
            {displayName ? 'Change' : 'Choose'}
          </Button>
          {displayName && (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              disabled={disabled}
              onClick={handleClear}
              aria-label="Remove selected file"
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>

      {displayError && <p className="text-xs text-destructive">{displayError}</p>}
    </div>
  );
}
