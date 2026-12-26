'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';

import { authClient } from '@/auth/client';
import {
  getAuthErrorFeedback,
  validateSignUp,
  type FieldErrors,
  type SignUpField,
  type SignUpValues,
} from '@/lib/auth-validation';

import { AuthField, focusField } from './AuthField';

const initialValues: SignUpValues = {
  name: '',
  email: '',
  password: '',
};

export function SignUpForm() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState<SignUpValues>(initialValues);
  const [errors, setErrors] = useState<FieldErrors<SignUpField>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (field: SignUpField) => (event: ChangeEvent<HTMLInputElement>) => {
    const { value } = event.target;

    setValues((current) => ({ ...current, [field]: value }));
    setFormError(null);
    setErrors((current) => {
      if (!current[field]) {
        return current;
      }

      const next = { ...current };
      delete next[field];
      return next;
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (submitting) {
      return;
    }

    setFormError(null);
    const validation = validateSignUp(values);

    if (!validation.success) {
      setErrors(validation.errors);
      focusField(formRef.current, validation.firstField);
      return;
    }

    setErrors({});
    setSubmitting(true);

    try {
      const { error } = await authClient.signUp.email(validation.data);

      if (error) {
        const feedback = getAuthErrorFeedback(error);

        if (feedback?.field === 'email') {
          setErrors({ email: feedback.message });
          focusField(formRef.current, 'email');
        } else if (feedback?.field === 'password') {
          setErrors({ password: feedback.message });
          focusField(formRef.current, 'password');
        } else {
          setFormError(feedback?.message ?? 'Could not create your account. Try again.');
        }

        setSubmitting(false);
        return;
      }

      router.push('/');
      router.refresh();
    } catch {
      setFormError('Could not create your account. Try again.');
      setSubmitting(false);
    }
  };

  return (
    <form
      ref={formRef}
      className="auth-form"
      noValidate
      aria-busy={submitting || undefined}
      onSubmit={handleSubmit}
    >
      {formError ? (
        <p className="form-error" role="alert">
          {formError}
        </p>
      ) : null}
      <AuthField
        id="sign-up-name"
        name="name"
        label="Name"
        type="text"
        autoComplete="name"
        required
        value={values.name}
        error={errors.name}
        onChange={handleChange('name')}
      />
      <AuthField
        id="sign-up-email"
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
        required
        value={values.email}
        error={errors.email}
        onChange={handleChange('email')}
      />
      <AuthField
        id="sign-up-password"
        name="password"
        label="Password"
        type="password"
        autoComplete="new-password"
        required
        value={values.password}
        error={errors.password}
        hint="At least 8 characters."
        onChange={handleChange('password')}
      />
      <button className="btn-primary auth-submit" type="submit" disabled={submitting}>
        {submitting ? 'Creating account…' : 'Create account'}
      </button>
    </form>
  );
}
