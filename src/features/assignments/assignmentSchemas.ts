import { z } from 'zod';
import { IST_TIMEZONE } from '@/lib/utils';
import { nonNegativeNumber, requiredText } from '@/lib/validations';

/** Parse an IST `YYYY-MM-DDTHH:mm` datetime-local value into a Date. */
function parseISTDateTimeLocal(value: string): Date {
  const trimmed = value.trim();
  const normalized = trimmed.length === 16 ? `${trimmed}:00+05:30` : `${trimmed}+05:30`;
  return new Date(normalized);
}

/** Format an ISO UTC timestamp into `YYYY-MM-DDTHH:mm` in IST for `<input type="datetime-local" />`. */
export function toISTDateTimeLocal(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return '';

  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: IST_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(parsed);

  const lookup = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  const hour = lookup.hour === '24' ? '00' : lookup.hour;
  return `${lookup.year}-${lookup.month}-${lookup.day}T${hour}:${lookup.minute}`;
}

/** Convert an IST `datetime-local` input value into an ISO UTC timestamp for `db.json`. */
export function istDateTimeLocalToISO(localValue: string): string {
  const parsed = parseISTDateTimeLocal(localValue);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error('Please enter a valid deadline date and time.');
  }
  return parsed.toISOString();
}

/** Validation schema for creating or editing an assignment. */
export const assignmentFormSchema = z.object({
  courseId: requiredText('Course'),
  title: requiredText('Title', 3, 120),
  description: requiredText('Instructions', 5, 1000),
  deadline: requiredText('Deadline').refine(
    (val) => !Number.isNaN(parseISTDateTimeLocal(val).getTime()),
    'Please enter a valid deadline date and time',
  ),
  maxMarks: nonNegativeNumber('Max marks')
    .refine((val) => Number.isInteger(val), 'Max marks must be a whole number')
    .refine((val) => val >= 1 && val <= 1000, 'Max marks must be between 1 and 1000'),
});

export type AssignmentFormValues = z.infer<typeof assignmentFormSchema>;

/** Validation schema factory for grading a student submission against the assignment's `maxMarks`. */
export function createGradeSubmissionSchema(maxMarks: number) {
  return z.object({
    marks: nonNegativeNumber('Marks')
      .refine((val) => Number.isInteger(val), 'Marks must be a whole number')
      .refine((val) => val <= maxMarks, `Marks cannot exceed ${maxMarks}`),
    feedback: requiredText('Feedback', 3, 1000),
  });
}

export type GradeSubmissionValues = z.infer<ReturnType<typeof createGradeSubmissionSchema>>;
