import { useCallback, useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Check, ListVideo } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { ConfirmDialog } from '@/components/shared/ConfirmDialog';
import { ErrorStateCard } from '@/components/shared/ErrorStateCard';
import { FormAlert } from '@/components/shared/FormAlert';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { CourseDetailsCard } from '@/features/courses/CourseDetailsCard';
import { CourseSidebarPanel } from '@/features/courses/CourseSidebarPanel';
import {
  createCourse,
  deleteCourse,
  getCourseById,
  getCourseFormOptions,
  updateCourse,
} from '@/features/courses/coursesApi';
import { courseFormSchema, type CourseFormValues } from '@/features/courses/courseSchemas';
import { useAsyncData } from '@/hooks/useAsyncData';
import type { CourseStatus } from '@/types';

const DEFAULT_VALUES: CourseFormValues = {
  title: '',
  description: '',
  thumbnail: '',
  categoryId: '',
  subcategoryId: null,
  isFree: true,
  price: 0,
  level: 'beginner',
  status: 'draft',
  instructorId: '',
};

/** 2-column Create & Edit Course page matching the Admin Console reference layout. */
export function CourseFormPage() {
  const { courseId } = useParams<{ courseId: string }>();
  const isEditMode = Boolean(courseId);
  const navigate = useNavigate();

  const [submitError, setSubmitError] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const fetchFormData = useCallback(async () => {
    const [options, existing] = await Promise.all([
      getCourseFormOptions(),
      courseId ? getCourseById(courseId) : Promise.resolve(null),
    ]);
    return { options, existing };
  }, [courseId]);

  const { data, loading, error, reload } = useAsyncData(
    fetchFormData,
    'Could not load course details. Make sure json-server is running.',
  );

  const initialValues = useMemo<CourseFormValues>(() => {
    const existing = data?.existing;
    if (!existing) return DEFAULT_VALUES;
    return {
      title: existing.title,
      description: existing.description,
      thumbnail: existing.thumbnail,
      categoryId: existing.categoryId,
      subcategoryId: existing.subcategoryId,
      isFree: existing.isFree,
      price: existing.price,
      level: existing.level,
      status: existing.status,
      instructorId: existing.instructorId,
    };
  }, [data?.existing]);

  const form = useForm<CourseFormValues>({
    resolver: zodResolver(courseFormSchema),
    mode: 'onTouched',
    values: initialValues,
  });

  const currentTitle = useWatch({ control: form.control, name: 'title' });
  const currentStatus = useWatch({ control: form.control, name: 'status' });

  const submitWithStatus = (targetStatus: CourseStatus) => {
    form.setValue('status', targetStatus, { shouldValidate: true });
    void form.handleSubmit(async (values) => {
      setSubmitError(null);
      const payload: CourseFormValues = { ...values, status: targetStatus };
      try {
        if (isEditMode && courseId) {
          await updateCourse(courseId, payload);
        } else {
          await createCourse(payload);
        }
        navigate('/admin/courses');
      } catch {
        setSubmitError('Failed to save course. Your inputs have been preserved—please retry.');
      }
    })();
  };

  const handleConfirmDelete = async () => {
    if (!courseId) return;
    setIsDeleting(true);
    setDeleteError(null);
    try {
      await deleteCourse(courseId);
      navigate('/admin/courses');
    } catch {
      setDeleteError('Failed to delete course. Please try again.');
    } finally {
      setIsDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card className="h-96 animate-pulse bg-card" />
        <Card className="h-72 animate-pulse bg-card" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <ErrorStateCard
        title="Unable to Load Course"
        message={error ?? 'Course not found.'}
        onRetry={reload}
        backLabel="Courses"
        onBack={() => navigate('/admin/courses')}
      />
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => navigate('/admin/courses')}
            className="gap-1.5 px-2 text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Courses
          </Button>
          <span className="text-muted-foreground">/</span>
          <h2 className="text-lg font-semibold text-foreground sm:text-xl">
            {isEditMode ? `Edit Course: ${currentTitle || 'Untitled'}` : 'Create New Course'}
          </h2>
          <StatusBadge status={currentStatus} />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isEditMode && courseId && (
            <Button
              type="button"
              variant="outline"
              disabled={form.formState.isSubmitting}
              onClick={() => navigate(`/admin/courses/${courseId}/content`)}
              className="gap-1.5"
            >
              <ListVideo className="h-4 w-4" />
              Manage Content
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            disabled={form.formState.isSubmitting}
            onClick={() => submitWithStatus('draft')}
          >
            Save as draft
          </Button>
          <Button
            type="button"
            disabled={form.formState.isSubmitting}
            onClick={() => submitWithStatus('published')}
            className="gap-1.5"
          >
            <Check className="h-4 w-4" />
            {form.formState.isSubmitting ? 'Saving...' : 'Save & publish'}
          </Button>
        </div>
      </div>

      <FormAlert message={submitError} variant="error" />

      <div className="grid gap-6 lg:grid-cols-[1fr_320px] lg:items-start">
        <CourseDetailsCard form={form} options={data.options} />
        <CourseSidebarPanel
          form={form}
          isEditMode={isEditMode}
          onRequestDelete={() => {
            setDeleteError(null);
            setDeleteOpen(true);
          }}
        />
      </div>

      <ConfirmDialog
        open={deleteOpen}
        title="Delete course?"
        description={`Are you sure you want to delete "${currentTitle || 'this course'}"? This cannot be undone.`}
        confirmLabel="Delete course"
        variant="destructive"
        isLoading={isDeleting}
        error={deleteError}
        onConfirm={handleConfirmDelete}
        onCancel={() => !isDeleting && setDeleteOpen(false)}
      />
    </div>
  );
}
