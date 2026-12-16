import { describe, expect, it } from 'vitest';
import {
  normalizeIsraeliPhone,
  validateBirthDate,
  validateEmail,
  validateName,
  validateOtp,
  validatePassword,
  validateRegistration,
} from './validation';

const TODAY = '2026-12-16';

describe('phone', () => {
  it.each([
    ['050-123-4567', '+972501234567'],
    ['0501234567', '+972501234567'],
    ['+972 50 123 4567', '+972501234567'],
    ['972501234567', '+972501234567'],
  ])('%s -> %s', (input, out) => expect(normalizeIsraeliPhone(input)).toBe(out));

  it.each(['', '03-123-4567', '050-123-456', '+1 415 212 7777', 'abc'])('rejects %s', (input) =>
    expect(normalizeIsraeliPhone(input)).toBeNull());
});

describe('SMS code', () => {
  it('needs exactly 6 digits', () => {
    expect(validateOtp('123456')).toBeNull();
    expect(validateOtp(' 123456 ')).toBeNull();
    expect(validateOtp('12345')).toBe('otp_invalid');
    expect(validateOtp('12a456')).toBe('otp_invalid');
  });
});

describe('email', () => {
  it('is required and must look like an address', () => {
    expect(validateEmail('dana@example.com')).toBeNull();
    expect(validateEmail('  ')).toBe('email_required');
    expect(validateEmail('dana@example')).toBe('email_invalid');
    expect(validateEmail('dana example.com')).toBe('email_invalid');
  });
});

describe('password', () => {
  it('needs 8+ characters with letters and digits, and matching confirmation', () => {
    expect(validatePassword('dance2027')).toBeNull();
    expect(validatePassword('dance27')).toBe('password_too_short');
    expect(validatePassword('dancedance')).toBe('password_needs_letter_and_digit');
    expect(validatePassword('12345678')).toBe('password_needs_letter_and_digit');
    expect(validatePassword('dance2027', 'dance2028')).toBe('password_mismatch');
    expect(validatePassword('dance2027', 'dance2027')).toBeNull();
  });
});

describe('name', () => {
  it('is required and not absurdly long', () => {
    expect(validateName('Dana')).toBeNull();
    expect(validateName('   ')).toBe('name_required');
    expect(validateName('x'.repeat(61))).toBe('name_too_long');
  });
});

describe('birth date', () => {
  it('is a real past date, at least 5 years ago', () => {
    expect(validateBirthDate('1996-04-12', TODAY)).toBeNull();
    expect(validateBirthDate('', TODAY)).toBe('birth_date_required');
    expect(validateBirthDate('12/04/1996', TODAY)).toBe('birth_date_invalid');
    expect(validateBirthDate('1996-02-30', TODAY)).toBe('birth_date_invalid');
    expect(validateBirthDate('1850-01-01', TODAY)).toBe('birth_date_invalid');
    expect(validateBirthDate('2027-01-01', TODAY)).toBe('birth_date_future');
    expect(validateBirthDate('2023-01-01', TODAY)).toBe('birth_date_too_young');
    expect(validateBirthDate('2021-12-16', TODAY)).toBeNull();
  });
});

describe('registration (spec 7.1: name, email and birth date are all required)', () => {
  it('reports every missing field', () => {
    expect(validateRegistration({ firstName: '', lastName: '', email: '', birthDate: '' }, TODAY)).toEqual({
      firstName: 'name_required', lastName: 'name_required', email: 'email_required', birthDate: 'birth_date_required',
    });
    expect(validateRegistration({ firstName: 'Dana', lastName: 'Levi', email: 'dana@example.com', birthDate: '1996-04-12' }, TODAY)).toEqual({});
  });
});
