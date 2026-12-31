import { Pencil, Trash2 } from 'lucide-react';
import { cn } from 'cn';
import type { DataTableColumn } from '@/components/shared/DataTable';
import { Button } from '@/components/ui/button';
import type { QuizRow } from '@/features/quizzes/quizzesApi';

interface QuizColumnActions {
  selectedQuizId: string | null;
  onSelect: (quiz: QuizRow) => void;
  onEdit: (quiz: QuizRow) => void;
  onDelete: (quiz: QuizRow) => void;
}

/** Build table columns for the Instructor Course Quizzes management table. */
export function getQuizTableColumns({
  selectedQuizId,
  onSelect,
  onEdit,
  onDelete,
}: QuizColumnActions): DataTableColumn<QuizRow>[] {
  return [
    {
      key: 'title',
      header: 'Quiz Title',
      render: (row) => {
        const isSelected = row.id === selectedQuizId;
        const qLabel = row.questionCount === 1 ? 'MCQ' : 'MCQs';

        return (
          <button
            type="button"
            onClick={() => onSelect(row)}
            className="min-w-52 text-left group"
          >
            <p
              className={cn(
                'font-medium transition-colors group-hover:text-primary',
                isSelected ? 'text-primary' : 'text-foreground',
              )}
            >
              {row.title}
            </p>
            <p className="text-xs text-muted-foreground">
              {row.courseTitle} · {row.questionCount} {qLabel} ({row.questionTypeSummary})
            </p>
          </button>
        );
      },
    },
    {
      key: 'timeLimit',
      header: 'Time Limit',
      render: (row) => (
        <span className="font-mono text-sm tabular-nums text-foreground">
          {row.timeLimitMinutes}:00
        </span>
      ),
    },
    {
      key: 'passPercent',
      header: 'Passing %',
      render: (row) => (
        <span className="text-sm text-foreground">{row.passPercent}%</span>
      ),
    },
    {
      key: 'passRate',
      header: 'Pass Rate',
      render: (row) => (
        <div className="text-xs">
          {row.passRatePercent !== null ? (
            <p className="text-sm font-medium text-success">{row.passRatePercent}%</p>
          ) : (
            <p className="text-sm text-muted-foreground">—</p>
          )}
          <p className="text-muted-foreground">
            {row.attemptCount} {row.attemptCount === 1 ? 'attempt' : 'attempts'}
          </p>
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      headerClassName: 'text-right',
      className: 'text-right',
      render: (row) => (
        <div className="inline-flex items-center justify-end gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={() => onEdit(row)}
            aria-label={`Edit ${row.title}`}
            title="Edit quiz & questions"
          >
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={() => onDelete(row)}
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
            aria-label={`Delete ${row.title}`}
            title="Delete quiz"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      ),
    },
  ];
}
