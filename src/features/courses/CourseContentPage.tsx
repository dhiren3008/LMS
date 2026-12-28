import { useCallback, useState } from 'react';
import { ArrowLeft, Plus } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAppSelector } from '@/app/hooks';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { ErrorStateCard } from '@/components/shared/ErrorStateCard';
import { FormAlert } from '@/components/shared/FormAlert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  createModule,
  deleteModuleWithLessons,
  getCourseContent,
  swapPositions,
  updateModule,
} from '@/features/courses/contentApi';
import type { ModuleFormValues } from '@/features/courses/contentSchemas';
import { ModuleCard } from '@/features/courses/ModuleCard';
import { ModuleFormModal } from '@/features/courses/ModuleFormModal';
import { ModuleLessonsSection } from '@/features/courses/ModuleLessonsSection';
import { useAsyncData } from '@/hooks/useAsyncData';
import type { Module } from '@/types';

/** Course Content Builder page (Modules & Lessons management for Admin and assigned Instructor). */
export function CourseContentPage() {
  const { courseId = '' } = useParams<{ courseId: string }>();
  const navigate = useNavigate();
  const currentUser = useAppSelector((state) => state.auth.currentUser);
  const backPath = currentUser?.role === 'admin' ? '/admin/courses' : '/instructor/courses';

  const fetchContent = useCallback(() => getCourseContent(courseId), [courseId]);
  const { data, loading, error, reload } = useAsyncData(
    fetchContent,
    'Could not load course content. Make sure json-server is running.',
  );

  const [actionError, setActionError] = useState<string | null>(null);
  const [moduleModalOpen, setModuleModalOpen] = useState(false);
  const [editingModule, setEditingModule] = useState<Module | null>(null);
  const [moduleToDelete, setModuleToDelete] = useState<Module | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isReordering, setIsReordering] = useState(false);

  const handleSaveModule = async (values: ModuleFormValues) => {
    if (!data) return;
    setActionError(null);

    if (editingModule) {
      await updateModule(editingModule.id, values);
    } else {
      const nextPosition =
        data.modules.length > 0 ? Math.max(...data.modules.map((m) => m.position)) + 1 : 1;
      await createModule(courseId, nextPosition, values);
    }

    setModuleModalOpen(false);
    setEditingModule(null);
    reload();
  };

  const handleMoveModule = async (index: number, direction: -1 | 1) => {
    if (!data) return;
    const current = data.modules[index];
    const target = data.modules[index + direction];
    if (!current || !target) return;

    setIsReordering(true);
    setActionError(null);
    try {
      await swapPositions('modules', current, target);
      reload();
    } catch {
      setActionError('Could not reorder modules. Please try again.');
    } finally {
      setIsReordering(false);
    }
  };

  const handleConfirmDeleteModule = async () => {
    if (!moduleToDelete || !data) return;
    setIsDeleting(true);
    setDeleteError(null);
    const childLessonIds = data.lessons
      .filter((lesson) => lesson.moduleId === moduleToDelete.id)
      .map((lesson) => lesson.id);

    try {
      await deleteModuleWithLessons(moduleToDelete.id, childLessonIds);
      setModuleToDelete(null);
      reload();
    } catch {
      setDeleteError('Failed to delete module. Please try again.');
    } finally {
      setIsDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2].map((n) => (
          <Card key={n} className="h-32 animate-pulse bg-card" />
        ))}
      </div>
    );
  }

  if (error || !data) {
    return (
      <ErrorStateCard
        title="Unable to Load Course Content"
        message={error ?? 'Course not found.'}
        onRetry={reload}
        backLabel="Courses"
        onBack={() => navigate(backPath)}
      />
    );
  }

  if (currentUser?.role === 'instructor' && data.course.instructorId !== currentUser.id) {
    return (
      <ErrorStateCard
        title="Access Denied"
        message="You can only manage modules and lessons for courses assigned to you."
        onRetry={reload}
        backLabel="My Courses"
        onBack={() => navigate(backPath)}
      />
    );
  }

  const deleteChildCount = moduleToDelete
    ? data.lessons.filter((l) => l.moduleId === moduleToDelete.id).length
    : 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => navigate(backPath)}
            className="gap-1.5 px-2 text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Courses
          </Button>
          <span className="text-muted-foreground">/</span>
          <h2 className="text-lg font-semibold text-foreground">{data.course.title}</h2>
          <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-secondary-foreground">
            {data.modules.length} {data.modules.length === 1 ? 'module' : 'modules'}
          </span>
        </div>

        <Button
          type="button"
          className="gap-1.5"
          onClick={() => {
            setEditingModule(null);
            setModuleModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Add Module
        </Button>
      </div>

      <FormAlert message={actionError} variant="error" />

      {data.modules.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No modules yet. Click <strong>Add Module</strong> to organize your course curriculum.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {data.modules.map((mod, idx) => {
            const moduleLessons = data.lessons.filter((l) => l.moduleId === mod.id);
            return (
              <ModuleCard
                key={mod.id}
                module={mod}
                index={idx}
                total={data.modules.length}
                lessonCount={moduleLessons.length}
                isReordering={isReordering}
                onMoveUp={() => handleMoveModule(idx, -1)}
                onMoveDown={() => handleMoveModule(idx, 1)}
                onRename={() => {
                  setEditingModule(mod);
                  setModuleModalOpen(true);
                }}
                onDelete={() => {
                  setDeleteError(null);
                  setModuleToDelete(mod);
                }}
              >
                <ModuleLessonsSection
                  courseId={courseId}
                  moduleId={mod.id}
                  lessons={moduleLessons}
                  onChanged={reload}
                />
              </ModuleCard>
            );
          })}
        </div>
      )}

      {moduleModalOpen && (
        <ModuleFormModal
          key={editingModule?.id ?? 'new'}
          module={editingModule}
          onSave={handleSaveModule}
          onClose={() => {
            setModuleModalOpen(false);
            setEditingModule(null);
          }}
        />
      )}

      <ConfirmDialog
        open={moduleToDelete !== null}
        title="Delete module?"
        description={
          deleteChildCount > 0
            ? `Deleting "${moduleToDelete?.title ?? ''}" will also permanently delete its ${deleteChildCount} lesson(s).`
            : `Are you sure you want to delete "${moduleToDelete?.title ?? ''}"?`
        }
        confirmLabel="Delete Module"
        variant="destructive"
        isLoading={isDeleting}
        error={deleteError}
        onConfirm={handleConfirmDeleteModule}
        onCancel={() => !isDeleting && setModuleToDelete(null)}
      />
    </div>
  );
}
