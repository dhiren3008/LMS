import { useWatch, type UseFormReturn } from 'react-hook-form';
import { BookOpen, Trash2 } from 'lucide-react';
import { FileInput } from '@/components/shared/FileInput';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import type { CourseFormValues } from '@/features/courses/courseSchemas';

interface CourseSidebarPanelProps {
  form: UseFormReturn<CourseFormValues>;
  isEditMode: boolean;
  onRequestDelete: () => void;
}

/** Right-column cards: Course Thumbnail, Publishing Status, and Danger Zone. */
export function CourseSidebarPanel({
  form,
  isEditMode,
  onRequestDelete,
}: CourseSidebarPanelProps) {
  const thumbnail = useWatch({ control: form.control, name: 'thumbnail' }) ?? '';
  const status = useWatch({ control: form.control, name: 'status' });
  const isPublished = status === 'published';
  const isUploaded = thumbnail.startsWith('data:image/');
  const disabled = form.formState.isSubmitting;

  return (
    <div className="space-y-4">
      {/* Course Thumbnail */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Course Thumbnail</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex aspect-video w-full items-center justify-center overflow-hidden rounded-lg border border-border bg-muted text-muted-foreground">
            {thumbnail ? (
              <img src={thumbnail} alt="Course thumbnail" className="h-full w-full object-cover" />
            ) : (
              <BookOpen className="h-8 w-8" />
            )}
          </div>

          <FileInput
            label="Upload Image"
            accept="image/png,image/jpeg,image/webp"
            allowedExtensions={['.png', '.jpg', '.jpeg', '.webp']}
            maxSizeMB={2}
            helperText="16:9 · Max 2 MB (JPG/PNG)"
            currentFileName={isUploaded ? 'Uploaded thumbnail' : null}
            disabled={disabled}
            onFileSelect={(fileInfo) =>
              form.setValue('thumbnail', fileInfo ? fileInfo.dataUrl : '', { shouldValidate: true })
            }
          />

          <Input
            type="url"
            aria-label="Or paste thumbnail URL"
            placeholder="Or paste image URL..."
            disabled={disabled}
            value={isUploaded ? '' : thumbnail}
            onChange={(e) =>
              form.setValue('thumbnail', e.target.value, { shouldValidate: true })
            }
          />
          {form.formState.errors.thumbnail && (
            <p className="text-xs text-destructive">{form.formState.errors.thumbnail.message}</p>
          )}
        </CardContent>
      </Card>

      {/* Publishing Status */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Publishing Status</CardTitle>
        </CardHeader>
        <CardContent>
          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-border bg-secondary/40 p-3">
            <div>
              <p className="text-sm font-medium text-foreground">Visible to students</p>
              <p className="text-xs text-muted-foreground">
                Unpublished courses are blocked from enrollment
              </p>
            </div>
            <input
              type="checkbox"
              className="h-4 w-4 shrink-0 accent-primary"
              checked={isPublished}
              disabled={disabled}
              onChange={(e) =>
                form.setValue('status', e.target.checked ? 'published' : 'draft', {
                  shouldValidate: true,
                })
              }
            />
          </label>
        </CardContent>
      </Card>

      {/* Danger Zone (Edit mode only) */}
      {isEditMode && (
        <Card className="border-destructive/40">
          <CardHeader className="pb-2">
            <CardTitle className="text-base text-destructive">Danger Zone</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-xs text-muted-foreground">
              Deleting this course permanently removes it from the catalog.
            </p>
            <Button
              type="button"
              variant="outline"
              disabled={disabled}
              onClick={onRequestDelete}
              className="w-full gap-1.5 border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" />
              Delete course
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
