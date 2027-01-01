import { Paperclip, PlayCircle } from 'lucide-react';
import { ModalDialog } from '@/components/shared/ModalDialog';
import { Button } from '@/components/ui/button';
import type { Lesson } from '@/types';

interface LessonPreviewModalProps {
  lesson: Lesson | null;
  onClose: () => void;
}

/** Lightweight modal for watching free-preview lessons before enrolling. */
export function LessonPreviewModal({ lesson, onClose }: LessonPreviewModalProps) {
  if (!lesson) return null;

  return (
    <ModalDialog
      open={Boolean(lesson)}
      title={lesson.title}
      description="Free preview lesson — enroll in the course to unlock all lessons and track progress."
      icon={
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <PlayCircle className="h-4 w-4" />
        </div>
      }
      onClose={onClose}
      className="max-w-2xl"
    >
      <div className="space-y-4">
        {lesson.videoUrl ? (
          <div className="overflow-hidden rounded-lg border border-border bg-foreground/5">
            <video
              key={lesson.id}
              src={lesson.videoUrl}
              controls
              playsInline
              className="aspect-video w-full bg-black"
            />
          </div>
        ) : (
          <div className="flex aspect-video items-center justify-center rounded-lg border border-dashed border-border bg-muted/40 text-sm text-muted-foreground">
            No preview video URL has been configured for this lesson yet.
          </div>
        )}

        {lesson.description && (
          <p className="text-sm text-muted-foreground">{lesson.description}</p>
        )}

        {lesson.attachmentUrl && lesson.attachmentName && (
          <a
            href={lesson.attachmentUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
          >
            <Paperclip className="h-3.5 w-3.5" />
            {lesson.attachmentName}
          </a>
        )}

        <div className="flex justify-end pt-1">
          <Button type="button" variant="outline" onClick={onClose}>
            Close preview
          </Button>
        </div>
      </div>
    </ModalDialog>
  );
}
