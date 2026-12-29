import { describe, expect, it } from 'vitest';

import {
  EMAIL_MAX_LENGTH,
  NAME_MAX_LENGTH,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  getAuthErrorFeedback,
  validateSignIn,
  validateSignUp,
} from '@/lib/auth-validation';

describe('validateSignUp', () => {
  it('accepts valid values, trims name and email, and lowercases email', () => {
    const result = validateSignUp({
      name: '  Ada Lovelace  ',
      email: '  Ada@Example.COM  ',
      password: ' correct horse battery staple ',
    });

    expect(result).toEqual({
      success: true,
      data: {
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        password: ' correct horse battery staple ',
      },
    });
  });

  it('reports every empty field and points to the first invalid field', () => {
    const result = validateSignUp({ name: '', email: '', password: '' });

    expect(result).toEqual({
      success: false,
      firstField: 'name',
      errors: {
        name: 'Enter your name.',
        email: 'Enter your email.',
        password: 'Enter a password.',
      },
    });
  });

  it('rejects a whitespace-only name', () => {
    const result = validateSignUp({
      name: '   ',
      email: 'ada@example.com',
      password: 'password123',
    });

    expect(result).toEqual({
      success: false,
      firstField: 'name',
      errors: { name: 'Enter your name.' },
    });
  });

  it('rejects malformed email addresses', () => {
    const result = validateSignUp({
      name: 'Ada Lovelace',
      email: 'ada@',
      password: 'password123',
    });

    expect(result).toEqual({
      success: false,
      firstField: 'email',
      errors: { email: 'Enter a valid email address.' },
    });
  });

  it('rejects short passwords', () => {
    const result = validateSignUp({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'a'.repeat(PASSWORD_MIN_LENGTH - 1),
    });

    expect(result).toEqual({
      success: false,
      firstField: 'password',
      errors: { password: `Use at least ${PASSWORD_MIN_LENGTH} characters.` },
    });
  });

  it('rejects values over the maximum lengths', () => {
    const result = validateSignUp({
      name: 'a'.repeat(NAME_MAX_LENGTH + 1),
      email: `${'a'.repeat(EMAIL_MAX_LENGTH)}@example.com`,
      password: 'a'.repeat(PASSWORD_MAX_LENGTH + 1),
    });

    expect(result).toEqual({
      success: false,
      firstField: 'name',
      errors: {
        name: `Keep your name under ${NAME_MAX_LENGTH} characters.`,
        email: `Keep your email under ${EMAIL_MAX_LENGTH} characters.`,
        password: `Keep your password under ${PASSWORD_MAX_LENGTH} characters.`,
      },
    });
  });

  it('accepts values exactly at the boundaries', () => {
    const result = validateSignUp({
      name: 'a'.repeat(NAME_MAX_LENGTH),
      email: 'ada@example.com',
      password: 'a'.repeat(PASSWORD_MIN_LENGTH),
    });

    expect(result.success).toBe(true);
  });

  it('accepts passwords exactly at the maximum length', () => {
    const result = validateSignUp({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'a'.repeat(PASSWORD_MAX_LENGTH),
    });

    expect(result.success).toBe(true);
  });

  it('reports a null sign-up input without field errors', () => {
    const result = validateSignUp(null);

    expect(result).toEqual({
      success: false,
      firstField: null,
      errors: {},
    });
  });
});

describe('validateSignIn', () => {
  it('accepts valid values, trims and lowercases email, and keeps password intact', () => {
    const result = validateSignIn({
      email: '  Ada@Example.COM ',
      password: ' pass word ',
    });

    expect(result).toEqual({
      success: true,
      data: { email: 'ada@example.com', password: ' pass word ' },
    });
  });

  it('reports every empty field and points to the first invalid field', () => {
    const result = validateSignIn({ email: '', password: '' });

    expect(result).toEqual({
      success: false,
      firstField: 'email',
      errors: { email: 'Enter your email.', password: 'Enter your password.' },
    });
  });

  it('rejects malformed email addresses', () => {
    const result = validateSignIn({ email: 'not-an-email', password: 'password123' });

    expect(result).toEqual({
      success: false,
      firstField: 'email',
      errors: { email: 'Enter a valid email address.' },
    });
  });

  it('rejects values over the maximum lengths', () => {
    const result = validateSignIn({
      email: `${'a'.repeat(EMAIL_MAX_LENGTH)}@example.com`,
      password: 'a'.repeat(PASSWORD_MAX_LENGTH + 1),
    });

    expect(result).toEqual({
      success: false,
      firstField: 'email',
      errors: {
        email: `Keep your email under ${EMAIL_MAX_LENGTH} characters.`,
        password: `Keep your password under ${PASSWORD_MAX_LENGTH} characters.`,
      },
    });
  });

  it('reports a null sign-in input without field errors', () => {
    const result = validateSignIn(null);

    expect(result).toEqual({
      success: false,
      firstField: null,
      errors: {},
    });
  });
});

describe('getAuthErrorFeedback', () => {
  it('returns null for missing errors', () => {
    expect(getAuthErrorFeedback(null)).toBeNull();
    expect(getAuthErrorFeedback(undefined)).toBeNull();
  });

  it('maps duplicate account errors to the email field', () => {
    expect(getAuthErrorFeedback({ code: 'USER_ALREADY_EXISTS' })).toEqual({
      field: 'email',
      message: 'An account with this email already exists. Sign in instead.',
    });
    expect(getAuthErrorFeedback({ code: 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL' })).toEqual({
      field: 'email',
      message: 'An account with this email already exists. Sign in instead.',
    });
  });

  it('maps invalid email errors to the email field', () => {
    expect(getAuthErrorFeedback({ code: 'INVALID_EMAIL' })).toEqual({
      field: 'email',
      message: 'Enter a valid email address.',
    });
  });

  it('maps password length errors to the password field', () => {
    expect(getAuthErrorFeedback({ code: 'PASSWORD_TOO_SHORT' })).toEqual({
      field: 'password',
      message: `Use at least ${PASSWORD_MIN_LENGTH} characters.`,
    });
    expect(getAuthErrorFeedback({ code: 'PASSWORD_TOO_LONG' })).toEqual({
      field: 'password',
      message: `Keep your password under ${PASSWORD_MAX_LENGTH} characters.`,
    });
  });

  it('maps wrong credentials to a form error', () => {
    expect(getAuthErrorFeedback({ code: 'INVALID_EMAIL_OR_PASSWORD' })).toEqual({
      field: 'form',
      message: 'Email or password is incorrect.',
    });
  });

  it('falls back to a generic form error for unknown shapes and codes', () => {
    const fallback = { field: 'form', message: 'Could not complete the request. Try again.' };

    expect(getAuthErrorFeedback('network')).toEqual(fallback);
    expect(getAuthErrorFeedback({ code: 42 })).toEqual(fallback);
    expect(getAuthErrorFeedback({ code: 'SOMETHING_NEW' })).toEqual(fallback);
    expect(getAuthErrorFeedback(new Error('boom'))).toEqual(fallback);
  });
});
