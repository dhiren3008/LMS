import { z } from 'zod';
import { nonNegativeNumber, requiredText } from '@/lib/validations';
import type { QuestionOption, QuestionType } from '@/types';

const questionOptionSchema = z.object({
    id: z.string().min(1),
    text: requiredText('Option text', 1, 200),
    isCorrect: z.boolean(),
});

/** Validation schema for a single quiz question and its answer options. */
export const questionFormSchema = z.object({
    id: z.string().optional(),
    text: requiredText('Question text', 5, 500),
    type: z.enum(['single', 'multiple']),
    options: z.array(questionOptionSchema).min(2, 'Add at least 2 answer options'),
}).superRefine((question, ctx) => {
    const correctCount = question.options.filter((opt) => opt.isCorrect).length;

    if (correctCount === 0) {
        ctx.addIssue({
            code: 'custom',
            message: 'Mark at least 1 correct answer',
            path: ['options'],
        });
        return
    }

    if (question.type === 'single' && correctCount > 1) {
        ctx.addIssue({
            code: 'custom',
            message: 'Single choice question can only have 1 correct answer',
            path:['options'],
        });
    }
})

/** Validation schema for creating or editing a quiz and its questions. */
export const quizFormSchema = z.object({
  courseId: requiredText('Course'),
  title: requiredText('Quiz title', 3, 120),
  timeLimitMinutes: nonNegativeNumber('Time limit')
    .refine((val) => Number.isInteger(val), 'Time limit must be a whole number')
    .refine((val) => val >= 1 && val <= 180, 'Time limit must be between 1 and 180 minutes'),
  passPercent: nonNegativeNumber('Passing score')
    .refine((val) => Number.isInteger(val), 'Passing score must be a whole number')
    .refine((val) => val >= 1 && val <= 100, 'Passing score must be between 1% and 100%'),
  maxAttempts: nonNegativeNumber('Max attempts')
    .refine((val) => Number.isInteger(val), 'Max attempts must be a whole number')
    .refine((val) => val >= 1 && val <= 20, 'Max attempts must be between 1 and 20'),
  questions: z.array(questionFormSchema).min(1, 'Add at least 1 question to the quiz'),
});

export type QuestionFormValues = z.infer<typeof questionFormSchema>;
export type QuizFormValues = z.infer<typeof quizFormSchema>;

/** Compute the next `opt-<n>` ID inside a question's options list. */
export function getNextOptionId(options: readonly Pick<QuestionOption, 'id'>[]): string {
  let max = 0;
  for (const option of options) {
    const match = /^opt-(\d+)$/.exec(option.id);
    if (!match) continue;
    const num = Number(match[1]);
    if (Number.isSafeInteger(num) && num > max) max = num;
  }
  return `opt-${max + 1}`;
}

/** Build a blank question starter with two default options. */
export function createEmptyQuestion(type: QuestionType = 'single'): QuestionFormValues {
  return {
    text: '',
    type,
    options: [
      { id: 'opt-1', text: '', isCorrect: true },
      { id: 'opt-2', text: '', isCorrect: false },
    ],
  };
}