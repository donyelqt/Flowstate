'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';

import { updateProfileAction } from '@/server/actions/settings';

type Profile = {
  name: string;
  email: string;
};

type Field = 'name' | 'email';

type FieldErrors = Partial<Record<Field, string>>;

function validate(values: Profile): FieldErrors {
  const errors: FieldErrors = {};

  if (!values.name.trim()) {
    errors.name = 'Enter your name.';
  }

  return errors;
}

function pickFieldErrors(fieldErrors: Record<string, string> | undefined): FieldErrors {
  const errors: FieldErrors = {};

  if (!fieldErrors) {
    return errors;
  }

  if (fieldErrors.name) {
    errors.name = fieldErrors.name;
  }

  if (fieldErrors.email) {
    errors.email = fieldErrors.email;
  }

  return errors;
}

export function SettingsAccountForm({ name, email }: { name: string; email: string }) {
  const router = useRouter();
  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const [values, setValues] = useState<Profile>({ name, email });
  const [saved, setSaved] = useState<Profile>({ name, email });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved'>('idle');

  const dirty = values.name !== saved.name;

  useEffect(() => {
    setSaved((current) =>
      current.name === name && current.email === email ? current : { name, email },
    );
    setValues((current) =>
      current.name === name && current.email === email ? current : { name, email },
    );
  }, [name, email]);

  const handleChange = (field: Field) => (event: ChangeEvent<HTMLInputElement>) => {
    const { value } = event.target;

    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      if (!current[field]) {
        return current;
      }

      const next = { ...current };
      delete next[field];
      return next;
    });
    setFormError(null);
    setMessage(null);
    setStatus('idle');
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (status === 'saving') {
      return;
    }

    const nextErrors = validate(values);
    setErrors(nextErrors);
    setFormError(null);

    if (Object.keys(nextErrors).length > 0) {
      if (nextErrors.name) {
        nameRef.current?.focus();
      } else {
        emailRef.current?.focus();
      }

      return;
    }

    const nextProfile = {
      name: values.name.trim(),
    };

    setStatus('saving');
    setMessage(null);

    try {
      const result = await updateProfileAction(nextProfile);

      if (!result.ok) {
        setFormError(result.error.message);

        const fieldErrors = pickFieldErrors(result.error.fieldErrors);

        if (fieldErrors.name || fieldErrors.email) {
          setErrors(fieldErrors);

          if (fieldErrors.name) {
            nameRef.current?.focus();
          } else {
            emailRef.current?.focus();
          }
        } else {
          setErrors({});
        }

        setStatus('idle');
        return;
      }

      setSaved({ name: result.data.name, email: result.data.email });
      setValues({ name: result.data.name, email: result.data.email });
      setErrors({});
      setMessage('Saved changes.');
      setStatus('saved');
      router.refresh();
    } catch {
      setStatus('idle');
      setFormError('Could not save your changes. Try again.');
    }
  };

  const cancel = () => {
    setValues({ name: saved.name, email: saved.email });
    setErrors({});
    setFormError(null);
    setMessage(null);
    setStatus('idle');
  };

  return (
    <form
      className="settings-form"
      noValidate
      aria-busy={status === 'saving' || undefined}
      onSubmit={handleSubmit}
    >
      {formError ? (
        <p className="form-error" role="alert">
          {formError}
        </p>
      ) : null}

      <div className="field">
        <label className="field-label" htmlFor="settings-name">
          Name
        </label>
        <input
          id="settings-name"
          name="name"
          className="field-input"
          autoComplete="name"
          value={values.name}
          onChange={handleChange('name')}
          aria-invalid={errors.name ? true : undefined}
          aria-describedby={errors.name ? 'settings-name-error' : 'settings-name-hint'}
          ref={nameRef}
        />
        {errors.name ? (
          <p className="field-error" id="settings-name-error">
            {errors.name}
          </p>
        ) : (
          <p className="field-hint" id="settings-name-hint">
            Shown in your workspace.
          </p>
        )}
      </div>

      <div className="field">
        <label className="field-label" htmlFor="settings-email">
          Email
        </label>
        <input
          id="settings-email"
          name="email"
          className="field-input"
          type="email"
          autoComplete="email"
          inputMode="email"
          readOnly
          value={values.email}
          onChange={handleChange('email')}
          aria-describedby="settings-email-hint"
          ref={emailRef}
        />
        <p className="field-hint" id="settings-email-hint">
          Email changes are not available in this app.
        </p>
      </div>

      <div className="form-actions">
        <button type="button" className="btn-quiet" onClick={cancel}>
          Cancel
        </button>
        <button type="submit" className="btn-primary" disabled={status === 'saving' || !dirty}>
          {status === 'saving' ? 'Saving...' : 'Save changes'}
        </button>
      </div>

      {message ? (
        <p className="settings-status" role="status">
          {message}
        </p>
      ) : null}
    </form>
  );
}
