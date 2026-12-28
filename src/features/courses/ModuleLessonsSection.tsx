import { useState } from 'react';
import { Plus } from 'lucide-react';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { FormAlert } from '@/components/shared/FormAlert';
import { Button } from '@/components/ui/button';
import {
  createLesson,
  deleteLesson,
  swapPositions,
  updateLesson,
} from '@/features/courses/contentApi';
import type { LessonFormValues } from '@/features/courses/contentSchemas';
import { LessonFormModal } from '@/features/courses/LessonFormModal';
import { LessonRowItem } from '@/features/courses/LessonRowItem';
import type { Lesson } from '@/types';

interface ModuleLessonsSectionProps {
  courseId: string;
  moduleId: string;
  lessons: Lesson[];
  onChanged: () => void;
}

/** Manages lessons (add, edit, delete, reorder) inside a single ModuleCard. */
export function ModuleLessonsSection({
  courseId,
  moduleId,
  lessons,
  onChanged,
}: ModuleLessonsSectionProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);
  const [lessonToDelete, setLessonToDelete] = useState<Lesson | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isReordering, setIsReordering] = useState(false);

  const handleSave = async (values: LessonFormValues) => {
    setActionError(null);
    if (editingLesson) {
      await updateLesson(editingLesson.id, values);
    } else {
      const nextPos = lessons.length > 0 ? Math.max(...lessons.map((l) => l.position)) + 1 : 1;
      await createLesson(courseId, moduleId, nextPos, values);
    }
    setModalOpen(false);
    setEditingLesson(null);
    onChanged();
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const current = lessons[index];
    const target = lessons[index + direction];
    if (!current || !target) return;

    setIsReordering(true);
    setActionError(null);
    try {
      await swapPositions('lessons', current, target);
      onChanged();
    } catch {
      setActionError('Could not reorder lessons. Please try again.');
    } finally {
      setIsReordering(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!lessonToDelete) return;
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await deleteLesson(lessonToDelete.id);
      setLessonToDelete(null);
      onChanged();
    } catch {
      setDeleteError('Failed to delete lesson. Please try again.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-3">
      <FormAlert message={actionError} variant="error" />

      {lessons.length === 0 ? (
        <p className="py-2 text-xs text-muted-foreground">
          No lessons in this module yet. Add a lesson below.
        </p>
      ) : (
        <div className="space-y-2.5">
          {lessons.map((lesson, idx) => (
            <LessonRowItem
              key={lesson.id}
              lesson={lesson}
              index={idx}
              total={lessons.length}
              isReordering={isReordering}
              onMoveUp={() => handleMove(idx, -1)}
              onMoveDown={() => handleMove(idx, 1)}
              onEdit={() => {
                setEditingLesson(lesson);
                setModalOpen(true);
              }}
              onDelete={() => {
                setDeleteError(null);
                setLessonToDelete(lesson);
              }}
            />
          ))}
        </div>
      )}

      <div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="gap-1.5"
          onClick={() => {
            setEditingLesson(null);
            setModalOpen(true);
          }}
        >
          <Plus className="h-3.5 w-3.5" />
          Add Lesson
        </Button>
      </div>

      {modalOpen && (
        <LessonFormModal
          key={editingLesson?.id ?? 'new'}
          lesson={editingLesson}
          onSave={handleSave}
          onClose={() => {
            setModalOpen(false);
            setEditingLesson(null);
          }}
        />
      )}

      <ConfirmDialog
        open={lessonToDelete !== null}
        title="Delete lesson?"
        description={`Are you sure you want to delete "${lessonToDelete?.title ?? ''}"?`}
        confirmLabel="Delete"
        variant="destructive"
        isLoading={isDeleting}
        error={deleteError}
        onConfirm={handleConfirmDelete}
        onCancel={() => !isDeleting && setLessonToDelete(null)}
      />
    </div>
  );
}
