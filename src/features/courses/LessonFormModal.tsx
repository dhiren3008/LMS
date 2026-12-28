import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { X } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { FileInput } from '@/components/shared/FileInput';
import { FormAlert } from '@/components/shared/FormAlert';
import { FormField } from '@/components/shared/FormField';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { lessonFormSchema, type LessonFormValues } from '@/features/courses/contentSchemas';
import type { Lesson } from '@/types';

interface LessonFormModalProps {
  lesson: Lesson | null;
  onSave: (values: LessonFormValues) => Promise<void>;
  onClose: () => void;
}

function getInitialValues(lesson: Lesson | null): LessonFormValues {
  if (!lesson) {
    return {
      title: '',
      description: '',
      videoUrl: '',
      attachmentUrl: '',
      attachmentName: '',
      isPreview: false,
      published: true,
    };
  }

  return {
    title: lesson.title,
    description: lesson.description,
    videoUrl: lesson.videoUrl,
    attachmentUrl: lesson.attachmentUrl,
    attachmentName: lesson.attachmentName,
    isPreview: lesson.isPreview,
    published: lesson.published,
  };
}

/** Modal form for adding or editing a lesson with video URL, attachment validation, and toggles. */
export function LessonFormModal({ lesson, onSave, onClose }: LessonFormModalProps) {
  const [submitError, setSubmitError] = useState<string | null>(null);

  const form = useForm<LessonFormValues>({
    resolver: zodResolver(lessonFormSchema),
    mode: 'onTouched',
    defaultValues: getInitialValues(lesson),
  });

  const attachmentName = useWatch({ control: form.control, name: 'attachmentName' });
  const { errors, isSubmitting } = form.formState;

  const handleSubmit = async (values: LessonFormValues) => {
    setSubmitError(null);
    try {
      await onSave(values);
    } catch {
      setSubmitError('Failed to save lesson. Your inputs have been preserved—please retry.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lesson-modal-title"
    >
      <div
        className="fixed inset-0 bg-foreground/40 backdrop-blur-[1px]"
        onClick={() => !isSubmitting && onClose()}
        aria-hidden="true"
      />

      <div className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-border bg-card p-6 text-card-foreground shadow-xl">
        <div className="flex items-center justify-between gap-2 pb-4">
          <h2 id="lesson-modal-title" className="text-lg font-semibold">
            {lesson ? 'Edit Lesson' : 'Add Lesson'}
          </h2>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4" noValidate>
          <FormAlert message={submitError} variant="error" />

          <FormField label="Lesson title" htmlFor="lesson-title" required error={errors.title?.message}>
            <Input
              id="lesson-title"
              placeholder="e.g. Raft Leader Election"
              aria-invalid={Boolean(errors.title)}
              {...form.register('title')}
            />
          </FormField>

          <FormField
            label="Description"
            htmlFor="lesson-desc"
            required
            error={errors.description?.message}
          >
            <textarea
              id="lesson-desc"
              rows={3}
              placeholder="Summarize what students will learn in this lesson..."
              aria-invalid={Boolean(errors.description)}
              className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive"
              {...form.register('description')}
            />
          </FormField>

          <FormField label="Video URL" htmlFor="lesson-video" required error={errors.videoUrl?.message}>
            <Input
              id="lesson-video"
              type="url"
              placeholder="https://example.com/lesson-video.mp4"
              aria-invalid={Boolean(errors.videoUrl)}
              {...form.register('videoUrl')}
            />
          </FormField>

          <FileInput
            label="Attachment (PDF / Document, optional)"
            accept=".pdf,.doc,.docx,.txt"
            allowedExtensions={['.pdf', '.doc', '.docx', '.txt']}
            maxSizeMB={5}
            currentFileName={attachmentName || null}
            disabled={isSubmitting}
            onFileSelect={(info) => {
              form.setValue('attachmentUrl', info ? info.dataUrl : '');
              form.setValue('attachmentName', info ? info.name : '');
            }}
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-input px-3 py-2 text-sm">
              <input type="checkbox" className="h-4 w-4 accent-primary" {...form.register('isPreview')} />
              <span>Free preview lesson</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-input px-3 py-2 text-sm">
              <input type="checkbox" className="h-4 w-4 accent-primary" {...form.register('published')} />
              <span>Published</span>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" disabled={isSubmitting} onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Saving...' : lesson ? 'Save Lesson' : 'Add Lesson'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
