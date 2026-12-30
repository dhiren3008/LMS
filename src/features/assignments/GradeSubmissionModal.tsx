import { useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { ExternalLink, FileText } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { FormAlert } from '@/components/shared/FormAlert';
import { FormField } from '@/components/shared/FormField';
import { ModalDialog } from '@/components/shared/ModalDialog';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  gradeSubmission,
  type SubmissionRow,
} from '@/features/assignments/assignmentsApi';
import {
  createGradeSubmissionSchema,
  type GradeSubmissionValues,
} from '@/features/assignments/assignmentSchemas';
import { formatFileSize } from '@/lib/file';
import { formatDateTimeIST } from '@/lib/utils';

interface GradeSubmissionModalProps {
  open: boolean;
  submission: SubmissionRow | null;
  instructorId: string;
  onGraded: () => void;
  onClose: () => void;
}

const TEXTAREA_CLASS =
  'w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50';

/** Modal wrapper that remounts form state cleanly for the selected submission. */
export function GradeSubmissionModal({
  open,
  submission,
  instructorId,
  onGraded,
  onClose,
}: GradeSubmissionModalProps) {
  if (!open || !submission) return null;
  return (
    <GradeSubmissionContent
      key={submission.id}
      submission={submission}
      instructorId={instructorId}
      onGraded={onGraded}
      onClose={onClose}
    />
  );
}

interface GradeSubmissionContentProps {
  submission: SubmissionRow;
  instructorId: string;
  onGraded: () => void;
  onClose: () => void;
}

function GradeSubmissionContent({
  submission,
  instructorId,
  onGraded,
  onClose,
}: GradeSubmissionContentProps) {
  const [submitError, setSubmitError] = useState<string | null>(null);
  const schema = useMemo(
    () => createGradeSubmissionSchema(submission.maxMarks),
    [submission.maxMarks],
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<GradeSubmissionValues>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: {
      marks: submission.marks ?? undefined,
      feedback: submission.feedback ?? '',
    },
  });

  const onSubmit = async (values: GradeSubmissionValues) => {
    setSubmitError(null);
    try {
      await gradeSubmission({
        submissionId: submission.id,
        studentId: submission.userId,
        studentName: submission.studentName,
        assignmentTitle: submission.assignmentTitle,
        maxMarks: submission.maxMarks,
        instructorId,
        values,
      });
      onGraded();
      onClose();
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Could not save grade. Your marks and feedback are preserved.',
      );
    }
  };

  const isAlreadyGraded = submission.marks !== null;

  return (
    <ModalDialog
      open
      title={isAlreadyGraded ? 'Update submission grade' : 'Grade submission'}
      description={`${submission.courseTitle} · ${submission.assignmentTitle}`}
      disabled={isSubmitting}
      onClose={onClose}
      className="max-w-lg"
    >
      <div className="space-y-4">
        {/* Submission Summary Box */}
        <div className="space-y-2.5 rounded-lg border border-border bg-muted/40 p-3.5 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-semibold text-foreground">{submission.studentName}</p>
              {submission.studentEmail && (
                <p className="text-xs text-muted-foreground">{submission.studentEmail}</p>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              <StatusBadge
                status={submission.isLate ? 'late' : 'on time'}
                label={submission.isLate ? 'Late submission' : 'On time'}
              />
              {isAlreadyGraded && <StatusBadge status="graded" />}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2 text-xs text-muted-foreground">
            <span>Submitted {formatDateTimeIST(submission.submittedAt)}</span>
            <span>Version {submission.version}</span>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-md border border-border bg-card px-3 py-2">
            <div className="flex min-w-0 items-center gap-2">
              <FileText className="h-4 w-4 shrink-0 text-primary" />
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-foreground">
                  {submission.fileName}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatFileSize(submission.fileSize)}
                </p>
              </div>
            </div>

            {submission.fileUrl ? (
              <a
                href={submission.fileUrl}
                target="_blank"
                rel="noreferrer"
                download={submission.fileName}
                className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                Open file
                <ExternalLink className="h-3 w-3" />
              </a>
            ) : (
              <span className="shrink-0 text-xs text-muted-foreground">Sample file</span>
            )}
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <FormAlert message={submitError} variant="error" />

          <FormField
            htmlFor="grade-marks"
            label="Marks"
            labelRight={`Out of ${submission.maxMarks}`}
            required
            error={errors.marks?.message}
          >
            <Input
              id="grade-marks"
              type="number"
              min={0}
              max={submission.maxMarks}
              placeholder={`0 – ${submission.maxMarks}`}
              aria-invalid={Boolean(errors.marks)}
              disabled={isSubmitting}
              {...register('marks', { valueAsNumber: true })}
            />
          </FormField>

          <FormField
            htmlFor="grade-feedback"
            label="Feedback & remarks"
            required
            error={errors.feedback?.message}
          >
            <textarea
              id="grade-feedback"
              rows={3}
              placeholder="Share constructive comments on strengths and areas to improve..."
              className={TEXTAREA_CLASS}
              aria-invalid={Boolean(errors.feedback)}
              disabled={isSubmitting}
              {...register('feedback')}
            />
          </FormField>

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" disabled={isSubmitting} onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting
                ? 'Saving...'
                : isAlreadyGraded
                  ? 'Update grade'
                  : 'Publish grade'}
            </Button>
          </div>
        </form>
      </div>
    </ModalDialog>
  );
}
