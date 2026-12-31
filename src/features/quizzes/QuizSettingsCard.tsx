import type { FieldErrors, UseFormRegister } from 'react-hook-form';
import { FormField } from '@/components/shared/FormField';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import type { InstructorCourseOption } from '@/features/assignments/assignmentsApi';
import type { QuizFormValues } from '@/features/quizzes/quizSchemas';

interface QuizSettingsCardProps {
  register: UseFormRegister<QuizFormValues>;
  errors: FieldErrors<QuizFormValues>;
  courses: InstructorCourseOption[];
}

const SELECT_CLASS =
  'h-9 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50';

/** Quiz metadata settings card (course, title, time limit, passing %, max attempts). */
export function QuizSettingsCard({ register, errors, courses }: QuizSettingsCardProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Quiz Settings</CardTitle>
      </CardHeader>

      <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-12">
        <FormField
          label="Assigned course"
          htmlFor="quiz-course"
          required
          error={errors.courseId?.message}
          className="md:col-span-5"
        >
          <select
            id="quiz-course"
            className={SELECT_CLASS}
            aria-invalid={Boolean(errors.courseId)}
            {...register('courseId')}
          >
            {courses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.title}
              </option>
            ))}
          </select>
        </FormField>

        <FormField
          label="Quiz title"
          htmlFor="quiz-title"
          required
          error={errors.title?.message}
          className="md:col-span-7"
        >
          <Input
            id="quiz-title"
            placeholder="e.g. Module 2: Consensus & Replication Check"
            aria-invalid={Boolean(errors.title)}
            {...register('title')}
          />
        </FormField>

        <FormField
          label="Time limit (minutes)"
          htmlFor="quiz-time-limit"
          required
          error={errors.timeLimitMinutes?.message}
          className="md:col-span-4"
        >
          <Input
            id="quiz-time-limit"
            type="number"
            min={1}
            max={180}
            aria-invalid={Boolean(errors.timeLimitMinutes)}
            {...register('timeLimitMinutes', { valueAsNumber: true })}
          />
        </FormField>

        <FormField
          label="Passing score (%)"
          htmlFor="quiz-pass-percent"
          required
          error={errors.passPercent?.message}
          className="md:col-span-4"
        >
          <Input
            id="quiz-pass-percent"
            type="number"
            min={1}
            max={100}
            aria-invalid={Boolean(errors.passPercent)}
            {...register('passPercent', { valueAsNumber: true })}
          />
        </FormField>

        <FormField
          label="Max attempts"
          htmlFor="quiz-max-attempts"
          required
          error={errors.maxAttempts?.message}
          className="md:col-span-4"
        >
          <Input
            id="quiz-max-attempts"
            type="number"
            min={1}
            max={20}
            aria-invalid={Boolean(errors.maxAttempts)}
            {...register('maxAttempts', { valueAsNumber: true })}
          />
        </FormField>
      </CardContent>
    </Card>
  );
}
