import { useCallback, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAppSelector } from '@/app/hooks';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { DataTable } from '@/components/shared/DataTable';
import { ErrorStateCard } from '@/components/shared/ErrorStateCard';
import { FilterBar, type FilterConfig } from '@/components/shared/FilterBar';
import { Button } from '@/components/ui/button';
import { QuizQuestionPreviewCard } from '@/features/quizzes/QuizQuestionPreviewCard';
import { getQuizTableColumns } from '@/features/quizzes/quizTableColumns';
import {
  deleteQuizWithChildren,
  getInstructorQuizzesData,
  type QuizRow,
} from '@/features/quizzes/quizzesApi';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useDebounce } from '@/hooks/useDebounce';

const PAGE_SIZE = 7;

/** Instructor Assessment & Quiz Manager page with course quizzes table and question inspector. */
export function InstructorQuizzesPage() {
  const navigate = useNavigate();
  const instructorId = useAppSelector((state) => state.auth.currentUser?.id ?? '');

  const fetchQuizzes = useCallback(
    () => (instructorId ? getInstructorQuizzesData(instructorId) : Promise.resolve(null)),
    [instructorId],
  );
  const { data, loading, error, reload } = useAsyncData(
    fetchQuizzes,
    'Could not load quizzes. Make sure json-server is running and try again.',
  );

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [courseFilter, setCourseFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [selectedQuizId, setSelectedQuizId] = useState<string | null>(null);
  const [quizToDelete, setQuizToDelete] = useState<QuizRow | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const query = debouncedSearch.trim().toLowerCase();

  const filteredQuizzes = useMemo(() => {
    return (data?.quizzes ?? []).filter((quiz) => {
      if (courseFilter !== 'all' && quiz.courseId !== courseFilter) return false;
      if (
        query &&
        !quiz.title.toLowerCase().includes(query) &&
        !quiz.courseTitle.toLowerCase().includes(query)
      ) {
        return false;
      }
      return true;
    });
  }, [data?.quizzes, courseFilter, query]);

  const totalPages = Math.max(1, Math.ceil(filteredQuizzes.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedQuizzes = useMemo(
    () => filteredQuizzes.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filteredQuizzes, safePage],
  );

  const selectedQuiz =
    paginatedQuizzes.find((quiz) => quiz.id === selectedQuizId) ??
    paginatedQuizzes[0] ??
    null;

  const filters: FilterConfig[] = [
    {
      id: 'course',
      label: 'Filter by course',
      value: courseFilter,
      onChange: (value) => {
        setCourseFilter(value);
        setPage(1);
      },
      options: [
        { label: 'All assigned courses', value: 'all' },
        ...(data?.courses ?? []).map((course) => ({
          label: course.title,
          value: course.id,
        })),
      ],
    },
  ];

  const columns = getQuizTableColumns({
    selectedQuizId: selectedQuiz?.id ?? null,
    onSelect: (quiz) => setSelectedQuizId(quiz.id),
    onEdit: (quiz) => navigate(`/instructor/quizzes/${quiz.id}/edit`),
    onDelete: (quiz) => {
      setDeleteError(null);
      setQuizToDelete(quiz);
    },
  });

  const handleConfirmDelete = async () => {
    if (!quizToDelete || !instructorId) return;
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await deleteQuizWithChildren(instructorId, quizToDelete.id);
      setQuizToDelete(null);
      reload();
    } catch {
      setDeleteError('Failed to delete quiz. Please try again.');
    } finally {
      setIsDeleting(false);
    }
  };

  if (error && !loading) {
    return (
      <ErrorStateCard
        title="Unable to Load Quizzes"
        message={error}
        onRetry={reload}
      />
    );
  }

  const totalQuizzes = data?.quizzes.length ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-semibold tracking-tight text-foreground">
            Course Quizzes
          </h2>
          <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
            {totalQuizzes} Active {totalQuizzes === 1 ? 'Quiz' : 'Quizzes'}
          </span>
        </div>

        <Button
          type="button"
          onClick={() => navigate('/instructor/quizzes/new')}
          disabled={(data?.courses.length ?? 0) === 0 && !loading}
        >
          <Plus className="h-4 w-4" />
          Create quiz
        </Button>
      </div>

      <FilterBar
        searchValue={search}
        onSearchChange={(value) => {
          setSearch(value);
          setPage(1);
        }}
        searchPlaceholder="Search quizzes or courses..."
        filters={filters}
        summary={`${filteredQuizzes.length} ${filteredQuizzes.length === 1 ? 'quiz' : 'quizzes'}`}
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <DataTable
            columns={columns}
            data={paginatedQuizzes}
            keyExtractor={(row) => row.id}
            isLoading={loading}
            emptyMessage={
              query || courseFilter !== 'all'
                ? 'No quizzes match your filters.'
                : 'No quizzes created for your assigned courses yet.'
            }
            pagination={{
              page: safePage,
              totalPages,
              totalItems: filteredQuizzes.length,
              itemLabel: 'quizzes',
              onPageChange: setPage,
            }}
          />
        </div>

        <div className="lg:col-span-4">
          <QuizQuestionPreviewCard
            key={selectedQuiz?.id ?? 'none'}
            quiz={selectedQuiz}
            isLoading={loading}
            onEditQuiz={(quizId) => navigate(`/instructor/quizzes/${quizId}/edit`)}
          />
        </div>
      </div>

      <ConfirmDialog
        open={quizToDelete !== null}
        title="Delete quiz"
        description={
          quizToDelete
            ? `Delete "${quizToDelete.title}"? This will permanently remove ${quizToDelete.questionCount} question(s) and ${quizToDelete.attemptCount} student attempt(s).`
            : ''
        }
        confirmLabel="Delete quiz"
        variant="destructive"
        isLoading={isDeleting}
        error={deleteError}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (!isDeleting) {
            setQuizToDelete(null);
            setDeleteError(null);
          }
        }}
      />
    </div>
  );
}
