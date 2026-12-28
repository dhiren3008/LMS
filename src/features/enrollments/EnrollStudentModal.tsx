import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { FormAlert } from '@/components/shared/FormAlert';
import { FormField } from '@/components/shared/FormField';
import { ModalDialog } from '@/components/shared/ModalDialog';
import { Button } from '@/components/ui/button';
import { enrollStudentByAdmin } from '@/features/enrollments/enrollmentsApi';
import {
  enrollStudentSchema,
  type EnrollStudentFormValues,
} from '@/features/enrollments/enrollmentSchemas';
import type { Course, SafeUser } from '@/types';

interface EnrollStudentModalProps {
  adminId: string;
  students: SafeUser[];
  courses: Course[];
  instructorsById: Map<string, SafeUser>;
  enrolledPairs: Set<string>;
  onClose: () => void;
  onEnrolled: () => void;
}

const SELECT_CLASS =
  'h-9 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50';

/** Modal form allowing an Admin to enroll an active student into a published course. */
export function EnrollStudentModal({
  adminId,
  students,
  courses,
  instructorsById,
  enrolledPairs,
  onClose,
  onEnrolled,
}: EnrollStudentModalProps) {
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<EnrollStudentFormValues>({
    resolver: zodResolver(enrollStudentSchema),
    mode: 'onTouched',
    defaultValues: { userId: '', courseId: '', paymentMode: 'paid' },
  });

  const selectedStudentId = useWatch({ control, name: 'userId' });
  const selectedCourseId = useWatch({ control, name: 'courseId' });
  const selectedCourse = courses.find((c) => c.id === selectedCourseId) ?? null;
  const selectedInstructor = selectedCourse
    ? instructorsById.get(selectedCourse.instructorId)
    : undefined;

  const onSubmit = async (values: EnrollStudentFormValues) => {
    setSubmitError(null);
    try {
      await enrollStudentByAdmin(values, adminId);
      onEnrolled();
      onClose();
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Could not complete enrollment. Please try again.',
      );
    }
  };

  return (
    <ModalDialog
      open
      title="Enroll student"
      description="Assign an active student to a published course."
      disabled={isSubmitting}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {submitError && <FormAlert message={submitError} variant="error" />}

        <FormField htmlFor="enroll-student" label="Student" required error={errors.userId?.message}>
          <select
            id="enroll-student"
            className={SELECT_CLASS}
            aria-invalid={Boolean(errors.userId)}
            disabled={isSubmitting}
            {...register('userId')}
          >
            <option value="">Select an active student...</option>
            {students.map((student) => (
              <option key={student.id} value={student.id}>
                {student.name} ({student.email})
              </option>
            ))}
          </select>
        </FormField>

        <FormField htmlFor="enroll-course" label="Course" required error={errors.courseId?.message}>
          <select
            id="enroll-course"
            className={SELECT_CLASS}
            aria-invalid={Boolean(errors.courseId)}
            disabled={isSubmitting}
            {...register('courseId')}
          >
            <option value="">Select a published course...</option>
            {courses.map((course) => {
              const alreadyEnrolled =
                Boolean(selectedStudentId) &&
                enrolledPairs.has(`${selectedStudentId}:${course.id}`);
              const priceTag = course.isFree ? 'Free' : `$${course.price.toFixed(2)}`;
              return (
                <option key={course.id} value={course.id} disabled={alreadyEnrolled}>
                  {course.title} · {priceTag}
                  {alreadyEnrolled ? ' (Already enrolled)' : ''}
                </option>
              );
            })}
          </select>
        </FormField>

        {selectedCourse && (
          <div className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
            Instructor:{' '}
            <span className="font-medium text-foreground">
              {selectedInstructor?.name ?? 'Unassigned'}
            </span>{' '}
            · {selectedCourse.isFree ? 'Free course' : `Course price: $${selectedCourse.price.toFixed(2)}`}
          </div>
        )}

        {selectedCourse && !selectedCourse.isFree && (
          <FormField label="Payment handling" required>
            <div className="grid grid-cols-2 gap-2">
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-input bg-background px-3 py-2 text-xs font-medium text-foreground">
                <input type="radio" value="paid" {...register('paymentMode')} />
                Record ${selectedCourse.price.toFixed(2)}
              </label>
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-input bg-background px-3 py-2 text-xs font-medium text-foreground">
                <input type="radio" value="comp" {...register('paymentMode')} />
                Comp / Free override
              </label>
            </div>
          </FormField>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting || students.length === 0 || courses.length === 0}>
            {isSubmitting ? 'Enrolling...' : 'Enroll student'}
          </Button>
        </div>
      </form>
    </ModalDialog>
  );
}
