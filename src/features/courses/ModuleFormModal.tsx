import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { X } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { FormAlert } from '@/components/shared/FormAlert';
import { FormField } from '@/components/shared/FormField';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { moduleFormSchema, type ModuleFormValues } from '@/features/courses/contentSchemas';
import type { Module } from '@/types';

interface ModuleFormModalProps {
  module: Module | null;
  onSave: (values: ModuleFormValues) => Promise<void>;
  onClose: () => void;
}

/** Modal form for adding or renaming a course module. */
export function ModuleFormModal({ module, onSave, onClose }: ModuleFormModalProps) {
  const [submitError, setSubmitError] = useState<string | null>(null);

  const form = useForm<ModuleFormValues>({
    resolver: zodResolver(moduleFormSchema),
    mode: 'onTouched',
    defaultValues: { title: module?.title ?? '' },
  });

  const { errors, isSubmitting } = form.formState;

  const handleSubmit = async (values: ModuleFormValues) => {
    setSubmitError(null);
    try {
      await onSave(values);
    } catch {
      setSubmitError('Failed to save module. Your input has been preserved—please retry.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="module-modal-title"
    >
      <div
        className="fixed inset-0 bg-foreground/40 backdrop-blur-[1px]"
        onClick={() => !isSubmitting && onClose()}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-md rounded-xl border border-border bg-card p-6 text-card-foreground shadow-xl">
        <div className="flex items-center justify-between gap-2 pb-4">
          <h2 id="module-modal-title" className="text-lg font-semibold">
            {module ? 'Rename Module' : 'Add Module'}
          </h2>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4" noValidate>
          <FormAlert message={submitError} variant="error" />

          <FormField
            label="Module title"
            htmlFor="module-title"
            required
            error={errors.title?.message}
          >
            <Input
              id="module-title"
              placeholder="e.g. Module 1: Distributed Consensus"
              aria-invalid={Boolean(errors.title)}
              {...form.register('title')}
            />
          </FormField>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" disabled={isSubmitting} onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Saving...' : module ? 'Save Name' : 'Add Module'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
