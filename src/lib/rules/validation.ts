/**
 * Input validation for sign-in, registration and passwords (docs/spec.md, "התחברות").
 * Each check returns null when valid, or an error code the app translates (validation.<code>).
 * The database repeats the registration checks in complete_registration().
 */

export const OTP_LENGTH = 6;
export const OTP_RESEND_SECONDS = 60;
export const PASSWORD_MIN_LENGTH = 8;
export const NAME_MAX_LENGTH = 60;
export const MIN_AGE_YEARS = 5;

export type ValidationError =
  | 'phone_invalid'
  | 'otp_invalid'
  | 'email_required'
  | 'email_invalid'
  | 'password_too_short'
  | 'password_needs_letter_and_digit'
  | 'password_mismatch'
  | 'name_required'
  | 'name_too_long'
  | 'birth_date_required'
  | 'birth_date_invalid'
  | 'birth_date_future'
  | 'birth_date_too_young';

/** Israeli mobile number in E.164 ("+9725XXXXXXXX"), from what people type: 050-123-4567, 0501234567, +972 50 ... */
export function normalizeIsraeliPhone(input: string): string | null {
  const digits = input.replace(/\D/g, '');
  if (/^05\d{8}$/.test(digits)) return `+972${digits.slice(1)}`;
  if (/^9725\d{8}$/.test(digits)) return `+${digits}`;
  return null;
}

export function validatePhone(input: string): ValidationError | null {
  return normalizeIsraeliPhone(input) ? null : 'phone_invalid';
}

export function validateOtp(code: string): ValidationError | null {
  return new RegExp(`^\\d{${OTP_LENGTH}}$`).test(code.trim()) ? null : 'otp_invalid';
}

// Same rule as the database check (simple and permissive: something@something.tld, no spaces).
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateEmail(input: string): ValidationError | null {
  const v = input.trim();
  if (!v) return 'email_required';
  return EMAIL_PATTERN.test(v) && v.length <= 254 ? null : 'email_invalid';
}

/** Matches the Auth server settings: at least 8 characters, letters and digits. */
export function validatePassword(password: string, confirm?: string): ValidationError | null {
  if (password.length < PASSWORD_MIN_LENGTH) return 'password_too_short';
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return 'password_needs_letter_and_digit';
  if (confirm !== undefined && confirm !== password) return 'password_mismatch';
  return null;
}

export function validateName(input: string): ValidationError | null {
  const v = input.trim();
  if (!v) return 'name_required';
  return v.length > NAME_MAX_LENGTH ? 'name_too_long' : null;
}

/** YYYY-MM-DD, a real calendar date, not in the future, at least MIN_AGE_YEARS old. `today` is YYYY-MM-DD. */
export function validateBirthDate(input: string, today: string): ValidationError | null {
  const v = input.trim();
  if (!v) return 'birth_date_required';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return 'birth_date_invalid';
  const d = new Date(`${v}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v || v < '1900-01-01') return 'birth_date_invalid';
  if (v > today) return 'birth_date_future';
  const [y, m, day] = today.split('-');
  const limit = `${Number(y) - MIN_AGE_YEARS}-${m}-${day}`;
  return v > limit ? 'birth_date_too_young' : null;
}

export interface RegistrationInput {
  firstName: string;
  lastName: string;
  email: string;
  birthDate: string;
}

/** All registration fields are required (spec 7.1). Returns the first error per field. */
export function validateRegistration(r: RegistrationInput, today: string) {
  const errors: Partial<Record<keyof RegistrationInput, ValidationError>> = {};
  const set = (k: keyof RegistrationInput, e: ValidationError | null) => { if (e) errors[k] = e; };
  set('firstName', validateName(r.firstName));
  set('lastName', validateName(r.lastName));
  set('email', validateEmail(r.email));
  set('birthDate', validateBirthDate(r.birthDate, today));
  return errors;
}
