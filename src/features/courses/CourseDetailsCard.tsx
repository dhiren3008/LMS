import { useWatch, type UseFormReturn } from 'react-hook-form';
import { cn } from 'cn';
import { FormField } from '@/components/shared/FormField';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import type { CourseFormOptions } from '@/features/courses/coursesApi';
import type { CourseFormValues } from '@/features/courses/courseSchemas';

interface CourseDetailsCardProps {
  form: UseFormReturn<CourseFormValues>;
  options: CourseFormOptions;
}

const fieldControlClass =
  'h-9 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive';

/** Left-column Course Details card matching the Edit Course layout. */
export function CourseDetailsCard({ form, options }: CourseDetailsCardProps) {
  const selectedCategoryId = useWatch({ control: form.control, name: 'categoryId' });
  const selectedSubcategoryId = useWatch({ control: form.control, name: 'subcategoryId' }) ?? '';
  const isFree = useWatch({ control: form.control, name: 'isFree' });
  const { errors } = form.formState;

  const parentCategories = options.categories.filter((c) => c.parentId === null);
  const subcategories = options.categories.filter((c) => c.parentId === selectedCategoryId);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Course Details</CardTitle>
      </CardHeader>

      <CardContent className="space-y-4">
        <FormField label="Course title" htmlFor="course-title" required error={errors.title?.message}>
          <Input
            id="course-title"
            placeholder="e.g. Distributed Systems Architecture"
            aria-invalid={Boolean(errors.title)}
            {...form.register('title')}
          />
        </FormField>

        <FormField
          label="Description"
          htmlFor="course-description"
          required
          error={errors.description?.message}
        >
          <textarea
            id="course-description"
            rows={4}
            placeholder="Summarize what students will learn in this course..."
            aria-invalid={Boolean(errors.description)}
            className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive"
            {...form.register('description')}
          />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label="Category"
            htmlFor="course-category"
            required
            error={errors.categoryId?.message}
          >
            <select
              id="course-category"
              className={fieldControlClass}
              aria-invalid={Boolean(errors.categoryId)}
              value={selectedCategoryId}
              onChange={(e) => {
                form.setValue('categoryId', e.target.value, { shouldValidate: true });
                form.setValue('subcategoryId', null);
              }}
            >
              <option value="">Select category</option>
              {parentCategories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </FormField>

          <FormField label="Subcategory" htmlFor="course-subcategory">
            <select
              id="course-subcategory"
              className={fieldControlClass}
              disabled={subcategories.length === 0}
              value={selectedSubcategoryId}
              onChange={(e) =>
                form.setValue('subcategoryId', e.target.value || null, { shouldValidate: true })
              }
            >
              <option value="">{subcategories.length === 0 ? 'None' : 'Select subcategory'}</option>
              {subcategories.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.name}
                </option>
              ))}
            </select>
          </FormField>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Difficulty level" htmlFor="course-level" required>
            <select id="course-level" className={fieldControlClass} {...form.register('level')}>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </FormField>

          <FormField
            label="Assigned instructor"
            htmlFor="course-instructor"
            required
            error={errors.instructorId?.message}
          >
            <select
              id="course-instructor"
              className={fieldControlClass}
              aria-invalid={Boolean(errors.instructorId)}
              {...form.register('instructorId')}
            >
              <option value="">Select instructor</option>
              {options.instructors.map((inst) => (
                <option key={inst.id} value={inst.id}>
                  {inst.name}
                </option>
              ))}
            </select>
          </FormField>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 sm:items-start">
          <FormField label="Pricing model" required>
            <div className="grid grid-cols-2 gap-2.5">
              {[
                { label: 'Free', free: true },
                { label: 'Paid', free: false },
              ].map((opt) => {
                const active = isFree === opt.free;
                return (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => {
                      form.setValue('isFree', opt.free, { shouldValidate: true });
                      if (opt.free) form.setValue('price', 0, { shouldValidate: true });
                    }}
                    className={cn(
                      'flex h-9 items-center gap-2 rounded-lg border px-3 text-sm font-medium transition-colors',
                      active
                        ? 'border-primary bg-secondary/50 text-foreground'
                        : 'border-input bg-card text-muted-foreground hover:text-foreground',
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-4 w-4 items-center justify-center rounded-full border',
                        active ? 'border-primary bg-primary' : 'border-muted-foreground/50',
                      )}
                    >
                      {active && <span className="h-1.5 w-1.5 rounded-full bg-primary-foreground" />}
                    </span>
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </FormField>

          <FormField
            label="Price (USD)"
            htmlFor="course-price"
            required={!isFree}
            error={errors.price?.message}
          >
            <Input
              id="course-price"
              type="number"
              min={0}
              step="0.01"
              disabled={isFree}
              aria-invalid={Boolean(errors.price)}
              {...form.register('price', {
                setValueAs: (v) => (v === '' || Number.isNaN(Number(v)) ? 0 : Number(v)),
              })}
            />
          </FormField>
        </div>
      </CardContent>
    </Card>
  );
}
