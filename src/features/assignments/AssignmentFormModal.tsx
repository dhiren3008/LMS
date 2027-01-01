import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { FormAlert } from '@/components/shared/FormAlert';
import { FormField } from '@/components/shared/FormField';
import { ModalDialog } from '@/components/shared/ModalDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  createAssignment,
  updateAssignment,
  type InstructorCourseOption,
} from '@/features/assignments/assignmentsApi';
import {
  assignmentFormSchema,
  toISTDateTimeLocal,
  type AssignmentFormValues,
} from '@/features/assignments/assignmentSchemas';
import type { Assignment } from '@/types';

interface AssignmentFormModalProps {
  open: boolean;
  assignment: Assignment | null;
  courses: InstructorCourseOption[];
  defaultCourseId?: string;
  onSaved: () => void;
  onClose: () => void;
}

const CONTROL_CLASS =
  'w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50';

function getDefaultDeadlineIST(): string {
  const sevenDaysFromNow = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  return toISTDateTimeLocal(sevenDaysFromNow.toISOString());
}

/** Modal wrapper that remounts form state cleanly each time it opens. */
export function AssignmentFormModal(props: AssignmentFormModalProps) {
  if (!props.open) return null;
  return (
    <AssignmentFormContent
      key={props.assignment?.id ?? `new-${props.defaultCourseId ?? 'default'}`}
      {...props}
    />
  );
}

function AssignmentFormContent({
  assignment,
  courses,
  defaultCourseId,
  onSaved,
  onClose,
}: AssignmentFormModalProps) {
  const [submitError, setSubmitError] = useState<string | null>(null);
  const isEdit = Boolean(assignment);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AssignmentFormValues>({
    resolver: zodResolver(assignmentFormSchema),
    mode: 'onTouched',
    defaultValues: {
      courseId: assignment?.courseId ?? defaultCourseId ?? courses[0]?.id ?? '',
      title: assignment?.title ?? '',
      description: assignment?.description ?? '',
      deadline: assignment ? toISTDateTimeLocal(assignment.deadline) : getDefaultDeadlineIST(),
      maxMarks: assignment?.maxMarks ?? 100,
    },
  });

  const onSubmit = async (values: AssignmentFormValues) => {
    setSubmitError(null);
    try {
      if (assignment) {
        await updateAssignment(assignment.id, values);
      } else {
        await createAssignment(values);
      }
      onSaved();
      onClose();
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Could not save assignment. Your typed input has been preserved.',
      );
    }
  };

  return (
    <ModalDialog
      open
      title={isEdit ? 'Edit assignment' : 'Create assignment'}
      description="Set instructions, due date (IST), and maximum marks for your students."
      disabled={isSubmitting}
      onClose={onClose}
      className="max-w-lg"
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <FormAlert message={submitError} variant="error" />

        <FormField htmlFor="assign-course" label="Course" required error={errors.courseId?.message}>
          <select
            id="assign-course"
            className={`${CONTROL_CLASS} h-9`}
            aria-invalid={Boolean(errors.courseId)}
            disabled={isSubmitting || courses.length === 0}
            {...register('courseId')}
          >
            <option value="">Select a course...</option>
            {courses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.title} {course.status === 'draft' ? '(Draft)' : ''}
              </option>
            ))}
          </select>
        </FormField>

        <FormField htmlFor="assign-title" label="Assignment title" required error={errors.title?.message}>
          <Input
            id="assign-title"
            placeholder="e.g. Typed DataTable Component Lab"
            aria-invalid={Boolean(errors.title)}
            disabled={isSubmitting}
            {...register('title')}
          />
        </FormField>

        <FormField
          htmlFor="assign-description"
          label="Instructions"
          required
          error={errors.description?.message}
        >
          <textarea
            id="assign-description"
            rows={3}
            placeholder="Describe deliverables, formatting, and evaluation criteria..."
            className={`${CONTROL_CLASS} py-2`}
            aria-invalid={Boolean(errors.description)}
            disabled={isSubmitting}
            {...register('description')}
          />
        </FormField>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            htmlFor="assign-deadline"
            label="Deadline"
            labelRight={<span className="text-xs leading-none text-muted-foreground">IST</span>}
            required
            error={errors.deadline?.message}
          >
            <Input
              id="assign-deadline"
              type="datetime-local"
              aria-invalid={Boolean(errors.deadline)}
              disabled={isSubmitting}
              {...register('deadline')}
            />
          </FormField>

          <FormField
            htmlFor="assign-max-marks"
            label="Max marks"
            required
            error={errors.maxMarks?.message}
          >
            <Input
              id="assign-max-marks"
              type="number"
              min={1}
              max={1000}
              aria-invalid={Boolean(errors.maxMarks)}
              disabled={isSubmitting}
              {...register('maxMarks', { valueAsNumber: true })}
            />
          </FormField>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" disabled={isSubmitting} onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting || courses.length === 0}>
            {isSubmitting ? 'Saving...' : isEdit ? 'Save changes' : 'Create assignment'}
          </Button>
        </div>
      </form>
    </ModalDialog>
  );
}
