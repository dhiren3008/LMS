import { z } from 'zod';

const HTTP_URL_REGEX = /^https?:\/\/.+/;

function isHttpOrLocalPath(value: string): boolean {
  return HTTP_URL_REGEX.test(value) || value.startsWith('/');
}

/** Trimmed required text field with clear minimum (and optional maximum) length messages. */
export function requiredText(label: string, minLength = 1, maxLength?: number) {
  let schema = z.string().trim().min(1, `${label} is required`);

  if (minLength > 1) {
    schema = schema.min(minLength, `${label} must be at least ${minLength} characters`);
  }
  if (maxLength !== undefined) {
    schema = schema.max(maxLength, `${label} must be at most ${maxLength} characters`);
  }

  return schema;
}

/** Validated email address (trimmed). */
export const emailField = z
  .string()
  .trim()
  .min(1, 'Email is required')
  .email('Please enter a valid email address');

/** Validated password (minimum 6 characters). */
export const passwordField = z
  .string()
  .min(1, 'Password is required')
  .min(6, 'Password must be at least 6 characters');

/** Optional http(s) URL field (may be left blank). */
export function optionalHttpUrl(label = 'URL') {
  return z
    .string()
    .trim()
    .refine(
      (val) => val === '' || HTTP_URL_REGEX.test(val),
      `${label} must be a valid http(s) URL or left blank`,
    );
}

/** Required http(s) URL or local /path field (e.g. lesson video URL). */
export function requiredUrlOrPath(label = 'URL') {
  return z
    .string()
    .trim()
    .min(1, `${label} is required`)
    .refine(isHttpOrLocalPath, `${label} must be a valid http(s) URL or /path`);
}

/** Optional image source: blank, http(s) URL, local /path, or FileInput data URL. */
export const optionalImageSource = z
  .string()
  .trim()
  .refine(
    (val) => val === '' || isHttpOrLocalPath(val) || val.startsWith('data:image/'),
    'Enter a valid image URL, upload an image, or leave blank',
  );

/** Finite non-negative numeric value (e.g. course price or marks). */
export function nonNegativeNumber(label: string) {
  return z
    .number({ message: `${label} must be a valid number` })
    .refine((val) => Number.isFinite(val), `${label} must be a valid number`)
    .min(0, `${label} cannot be negative`);
}

export const PASSWORD_MISMATCH_MESSAGE = 'Passwords do not match';
