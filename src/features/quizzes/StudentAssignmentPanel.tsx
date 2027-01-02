import { useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { cn } from 'cn';
import { useAppSelector } from '@/app/hooks';
import { FileInput, type SelectedFileInfo } from '@/components/shared/FileInput';
import { FormAlert } from '@/components/shared/FormAlert';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  submitStudentAssignment,
  type StudentAssignmentHubItem,
} from '@/features/quizzes/studentQuizzesApi';
import { formatFileSize } from '@/lib/file';
import { formatDateTimeIST } from '@/lib/utils';

const ALLOWED_EXTENSIONS = ['.pdf', '.doc', '.docx', '.zip', '.txt'];

interface StudentAssignmentPanelProps {
  userId: string;
  assignments: StudentAssignmentHubItem[];
  onSubmitted: () => void;
}

/** Right-hand assignment submissions card with validated uploads and graded feedback. */
export function StudentAssignmentPanel({
  userId,
  assignments,
  onSubmitted,
}: StudentAssignmentPanelProps) {
  const studentName = useAppSelector((state) => state.auth.currentUser?.name ?? 'Student');
  const [selectedFiles, setSelectedFiles] = useState<Record<string, SelectedFileInfo | null>>({});
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleUpload = async (item: StudentAssignmentHubItem) => {
    const file = selectedFiles[item.assignment.id];
    if (!file || submittingId) return;

    setSubmittingId(item.assignment.id);
    setActionError(null);
    setSuccessMessage(null);

    try {
      await submitStudentAssignment({
        assignmentId: item.assignment.id,
        userId,
        studentName,
        file,
      });
      setSelectedFiles((prev) => ({ ...prev, [item.assignment.id]: null }));
      setSuccessMessage(`Uploaded "${file.name}" for ${item.assignment.title}.`);
      onSubmitted();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Could not upload assignment. Please try again.',
      );
    } finally {
      setSubmittingId(null);
    }
  };

  return (
    <Card className="h-fit">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-bold">Assignment submissions</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {actionError && <FormAlert variant="error" message={actionError} />}
        {successMessage && <FormAlert variant="success" message={successMessage} />}

        {assignments.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No assignments are assigned to your enrolled courses yet.
          </p>
        ) : (
          <div className="space-y-4">
            {assignments.map((item) => {
              const { assignment, courseTitle, latestSubmission, isPastDue } = item;
              const isGraded = latestSubmission?.marks !== null && latestSubmission !== null;
              const isSubmitting = submittingId === assignment.id;
              const pendingFile = selectedFiles[assignment.id] ?? null;

              return (
                <div
                  key={assignment.id}
                  className={cn(
                    'space-y-3 rounded-lg border p-4',
                    isGraded ? 'border-success/30 bg-success/5' : 'border-border bg-card',
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {assignment.title}
                      </p>
                      <p className="text-xs text-muted-foreground">{courseTitle}</p>
                    </div>

                    {isGraded ? (
                      <span className="shrink-0 text-sm font-bold text-success">
                        {latestSubmission.marks} / {assignment.maxMarks}
                      </span>
                    ) : (
                      <span
                        className={cn(
                          'shrink-0 text-xs font-medium',
                          isPastDue ? 'text-destructive' : 'text-warning',
                        )}
                      >
                        Due {formatDateTimeIST(assignment.deadline)}
                      </span>
                    )}
                  </div>

                  {latestSubmission && (
                    <div className="space-y-1.5 rounded-md border border-border/70 bg-background/70 p-2.5 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="truncate font-medium text-foreground">
                          v{latestSubmission.version}: {latestSubmission.fileName} (
                          {formatFileSize(latestSubmission.fileSize)})
                        </span>
                        <StatusBadge
                          status={isGraded ? 'graded' : latestSubmission.isLate ? 'late' : 'on time'}
                        />
                      </div>
                      {latestSubmission.fileUrl && (
                        <a
                          href={latestSubmission.fileUrl}
                          download={latestSubmission.fileName}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                        >
                          <ExternalLink className="h-3 w-3" />
                          View / download file
                        </a>
                      )}
                      {latestSubmission.feedback && (
                        <p className="text-muted-foreground">
                          Feedback: &ldquo;{latestSubmission.feedback}&rdquo;
                        </p>
                      )}
                    </div>
                  )}

                  {!isGraded && (
                    <div className="space-y-2">
                      <FileInput
                        key={`${assignment.id}-${item.submissionCount}`}
                        label={latestSubmission ? 'Upload new version' : 'Upload work'}
                        accept={ALLOWED_EXTENSIONS.join(',')}
                        allowedExtensions={ALLOWED_EXTENSIONS}
                        maxSizeMB={2}
                        currentFileName={pendingFile?.name ?? null}
                        disabled={Boolean(submittingId)}
                        onFileSelect={(info) =>
                          setSelectedFiles((prev) => ({ ...prev, [assignment.id]: info }))
                        }
                      />
                      {pendingFile && (
                        <Button
                          type="button"
                          size="sm"
                          className="w-full"
                          disabled={isSubmitting}
                          onClick={() => handleUpload(item)}
                        >
                          {isSubmitting ? 'Uploading...' : 'Submit file'}
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
