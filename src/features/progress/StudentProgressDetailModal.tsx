import { CheckCircle2, Circle } from 'lucide-react';
import { ModalDialog } from '@/components/shared/ModalDialog';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { UserAvatar } from '@/components/shared/UserAvatar';
import { Button } from '@/components/ui/button';
import type { StudentProgressRow } from '@/features/progress/studentProgressApi';
import { STUDENT_PROGRESS_BADGE_MAP } from '@/features/progress/studentProgressColumns';
import { formatDateTimeIST } from '@/lib/utils';

interface StudentProgressDetailModalProps {
  row: StudentProgressRow | null;
  onClose: () => void;
}

/** Read-only modal showing a student's lesson, quiz, and assignment breakdown for one course. */
export function StudentProgressDetailModal({
  row,
  onClose,
}: StudentProgressDetailModalProps) {
  if (!row) return null;

  const badge = STUDENT_PROGRESS_BADGE_MAP[row.status];

  return (
    <ModalDialog
      open={Boolean(row)}
      onClose={onClose}
      title={row.studentName}
      description={`${row.courseTitle} · ${row.studentEmail}`}
      icon={<UserAvatar name={row.studentName} src={row.studentAvatar} size="sm" />}
      className="max-w-2xl"
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-background/60 p-3 text-sm">
          <div className="flex flex-wrap items-center gap-4">
            <span>
              <strong className="font-semibold text-foreground">
                {row.lessonsCompleted}/{row.totalLessons}
              </strong>{' '}
              <span className="text-muted-foreground">lessons ({row.progressPercent}%)</span>
            </span>
            <span>
              <strong className="font-semibold text-foreground">
                {row.quizAvgPercent !== null ? `${row.quizAvgPercent}%` : '—'}
              </strong>{' '}
              <span className="text-muted-foreground">quiz avg</span>
            </span>
            <span className="text-muted-foreground">
              Active {formatDateTimeIST(row.lastActiveAt)}
            </span>
          </div>
          <StatusBadge status={badge.status} label={badge.label} />
        </div>

        <div className="max-h-[55vh] space-y-5 overflow-y-auto pr-1">
          <section className="space-y-2">
            <h3 className="text-sm font-semibold text-foreground">Published Lessons</h3>
            {row.lessonDetails.length === 0 ? (
              <p className="text-xs text-muted-foreground">No published lessons in this course.</p>
            ) : (
              <ul className="space-y-1.5">
                {row.lessonDetails.map((lesson) => (
                  <li
                    key={lesson.id}
                    className="flex items-center justify-between gap-3 rounded-md border border-border px-3 py-2 text-sm"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      {lesson.completed ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
                      ) : (
                        <Circle className="h-4 w-4 shrink-0 text-muted-foreground" />
                      )}
                      <span className="truncate text-foreground">{lesson.title}</span>
                    </div>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {lesson.updatedAt ? formatDateTimeIST(lesson.updatedAt) : 'Not started'}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="space-y-2">
            <h3 className="text-sm font-semibold text-foreground">Quizzes</h3>
            {row.quizDetails.length === 0 ? (
              <p className="text-xs text-muted-foreground">No quizzes in this course.</p>
            ) : (
              <ul className="space-y-1.5">
                {row.quizDetails.map((quiz) => (
                  <li
                    key={quiz.id}
                    className="flex items-center justify-between gap-3 rounded-md border border-border px-3 py-2 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-foreground">{quiz.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {quiz.attemptsUsed} {quiz.attemptsUsed === 1 ? 'attempt' : 'attempts'} · Best:{' '}
                        {quiz.bestScorePercent !== null ? `${quiz.bestScorePercent}%` : '—'}
                      </p>
                    </div>
                    {quiz.attemptsUsed === 0 ? (
                      <StatusBadge status="draft" label="Not attempted" />
                    ) : (
                      <StatusBadge status={quiz.passed ? 'passed' : 'failed'} />
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="space-y-2">
            <h3 className="text-sm font-semibold text-foreground">Assignments</h3>
            {row.assignmentDetails.length === 0 ? (
              <p className="text-xs text-muted-foreground">No assignments in this course.</p>
            ) : (
              <ul className="space-y-1.5">
                {row.assignmentDetails.map((assignment) => (
                  <li
                    key={assignment.id}
                    className="flex items-center justify-between gap-3 rounded-md border border-border px-3 py-2 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-foreground">{assignment.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {assignment.marks !== null
                          ? `Marks: ${assignment.marks} / ${assignment.maxMarks}`
                          : assignment.status === 'pending'
                            ? `Pending review (max ${assignment.maxMarks})`
                            : `Not submitted (max ${assignment.maxMarks})`}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {assignment.isLate && <StatusBadge status="late" />}
                      {assignment.status === 'graded' ? (
                        <StatusBadge status="graded" />
                      ) : assignment.status === 'pending' ? (
                        <StatusBadge status="draft" label="Pending" />
                      ) : (
                        <StatusBadge status="inactive" label="Missing" />
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="flex justify-end border-t border-border pt-3">
          <Button type="button" variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </ModalDialog>
  );
}
