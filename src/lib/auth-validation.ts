import { z } from 'zod';

export const NAME_MAX_LENGTH = 80;
export const EMAIL_MAX_LENGTH = 254;
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

const nameSchema = z
  .string()
  .trim()
  .min(1, 'Enter your name.')
  .max(NAME_MAX_LENGTH, `Keep your name under ${NAME_MAX_LENGTH} characters.`);

const emailSchema = z
  .string()
  .trim()
  .min(1, 'Enter your email.')
  .max(EMAIL_MAX_LENGTH, `Keep your email under ${EMAIL_MAX_LENGTH} characters.`)
  .pipe(z.email('Enter a valid email address.'))
  .transform((value) => value.toLowerCase());

const newPasswordSchema = z
  .string()
  .min(1, 'Enter a password.')
  .min(PASSWORD_MIN_LENGTH, `Use at least ${PASSWORD_MIN_LENGTH} characters.`)
  .max(PASSWORD_MAX_LENGTH, `Keep your password under ${PASSWORD_MAX_LENGTH} characters.`);

const existingPasswordSchema = z
  .string()
  .min(1, 'Enter your password.')
  .max(PASSWORD_MAX_LENGTH, `Keep your password under ${PASSWORD_MAX_LENGTH} characters.`);

const signUpSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: newPasswordSchema,
});

const signInSchema = z.object({
  email: emailSchema,
  password: existingPasswordSchema,
});

export type SignUpValues = z.input<typeof signUpSchema>;
export type SignUpField = keyof SignUpValues;
export type SignInValues = z.input<typeof signInSchema>;
export type SignInField = keyof SignInValues;

export type FieldErrors<TField extends string> = Partial<Record<TField, string>>;

type ValidationFailure<TField extends string> = {
  success: false;
  errors: FieldErrors<TField>;
  firstField: TField | null;
};

export type SignUpValidation =
  { success: true; data: z.output<typeof signUpSchema> } | ValidationFailure<SignUpField>;

export type SignInValidation =
  { success: true; data: z.output<typeof signInSchema> } | ValidationFailure<SignInField>;

function collectFieldErrors<TField extends string>(
  issues: readonly { path: readonly PropertyKey[]; message: string }[],
): { errors: FieldErrors<TField>; firstField: TField | null } {
  const errors: FieldErrors<TField> = {};

  for (const issue of issues) {
    const field = issue.path[0];

    if (typeof field === 'string' && !(field in errors)) {
      errors[field as TField] = issue.message;
    }
  }

  const first = issues[0]?.path[0];

  return {
    errors,
    firstField: typeof first === 'string' ? (first as TField) : null,
  };
}

export function validateSignUp(values: SignUpValues): SignUpValidation {
  const result = signUpSchema.safeParse(values);

  if (result.success) {
    return { success: true, data: result.data };
  }

  return { success: false, ...collectFieldErrors<SignUpField>(result.error.issues) };
}

export function validateSignIn(values: SignInValues): SignInValidation {
  const result = signInSchema.safeParse(values);

  if (result.success) {
    return { success: true, data: result.data };
  }

  return { success: false, ...collectFieldErrors<SignInField>(result.error.issues) };
}

export type AuthErrorField = 'email' | 'password' | 'form';

export type AuthErrorFeedback = {
  field: AuthErrorField;
  message: string;
};

const FALLBACK_AUTH_ERROR: AuthErrorFeedback = {
  field: 'form',
  message: 'Could not complete the request. Try again.',
};

export function getAuthErrorFeedback(error: unknown): AuthErrorFeedback | null {
  if (error === null || error === undefined) {
    return null;
  }

  const code =
    typeof error === 'object' && 'code' in error && typeof error.code === 'string'
      ? error.code
      : undefined;

  switch (code) {
    case 'USER_ALREADY_EXISTS':
    case 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL':
      return {
        field: 'email',
        message: 'An account with this email already exists. Sign in instead.',
      };
    case 'INVALID_EMAIL':
      return { field: 'email', message: 'Enter a valid email address.' };
    case 'PASSWORD_TOO_SHORT':
      return {
        field: 'password',
        message: `Use at least ${PASSWORD_MIN_LENGTH} characters.`,
      };
    case 'PASSWORD_TOO_LONG':
      return {
        field: 'password',
        message: `Keep your password under ${PASSWORD_MAX_LENGTH} characters.`,
      };
    case 'INVALID_EMAIL_OR_PASSWORD':
      return { field: 'form', message: 'Email or password is incorrect.' };
    default:
      return FALLBACK_AUTH_ERROR;
  }
}
