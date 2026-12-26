'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';

import {
  validateGoalForm,
  type FieldErrors,
  type GoalField,
  type GoalFormValues,
} from '@/lib/goalUtils';
import { createGoalAction } from '@/server/actions/goals';

const initialValues: GoalFormValues = {
  title: '',
  description: '',
  deadline: '',
};

function focusFormField(form: HTMLFormElement | null, field: GoalField | null) {
  if (!form || !field) {
    return;
  }

  const control = form.elements.namedItem(field);

  if (
    control instanceof HTMLInputElement ||
    control instanceof HTMLTextAreaElement ||
    control instanceof HTMLSelectElement
  ) {
    control.focus();
  }
}

function pickFieldErrors(fields: Record<string, string> | undefined): FieldErrors<GoalField> {
  const errors: FieldErrors<GoalField> = {};

  if (!fields) {
    return errors;
  }

  if (fields.title) {
    errors.title = fields.title;
  }

  if (fields.description) {
    errors.description = fields.description;
  }

  if (fields.deadline) {
    errors.deadline = fields.deadline;
  }

  return errors;
}

function firstErrorField(errors: FieldErrors<GoalField>): GoalField | null {
  if (errors.title) {
    return 'title';
  }

  if (errors.deadline) {
    return 'deadline';
  }

  if (errors.description) {
    return 'description';
  }

  return null;
}

export function GoalForm() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState<GoalFormValues>(initialValues);
  const [errors, setErrors] = useState<FieldErrors<GoalField>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleChange =
    (field: GoalField) =>
    (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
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
    const validation = validateGoalForm(values);

    if (!validation.success) {
      setErrors(validation.errors);
      focusFormField(formRef.current, validation.firstField);
      return;
    }

    setErrors({});
    setSubmitting(true);

    try {
      const result = await createGoalAction(validation.data);

      if (!result.ok) {
        const fieldErrors = pickFieldErrors(result.error.fieldErrors);
        const firstField = firstErrorField(fieldErrors);

        if (firstField) {
          setErrors(fieldErrors);
          focusFormField(formRef.current, firstField);
        } else {
          setFormError(result.error.message);
        }

        setSubmitting(false);
        return;
      }

      router.push('/goals');
      router.refresh();
    } catch {
      setFormError('Could not create goal. Try again.');
      setSubmitting(false);
    }
  };

  return (
    <form
      ref={formRef}
      className="app-form"
      noValidate
      aria-busy={submitting || undefined}
      onSubmit={handleSubmit}
    >
      {formError ? (
        <p className="form-error" role="alert">
          {formError}
        </p>
      ) : null}
      <div className="field">
        <label className="field-label" htmlFor="goal-title">
          Title
        </label>
        <input
          id="goal-title"
          name="title"
          className="field-input"
          type="text"
          required
          value={values.title}
          aria-invalid={errors.title ? true : undefined}
          aria-describedby={errors.title ? 'goal-title-error' : undefined}
          onChange={handleChange('title')}
        />
        {errors.title ? (
          <p className="field-error" id="goal-title-error">
            {errors.title}
          </p>
        ) : null}
      </div>
      <div className="field">
        <label className="field-label" htmlFor="goal-description">
          Description
        </label>
        <textarea
          id="goal-description"
          name="description"
          className="field-input field-textarea"
          rows={3}
          value={values.description}
          aria-invalid={errors.description ? true : undefined}
          aria-describedby={errors.description ? 'goal-description-error' : 'goal-description-hint'}
          onChange={handleChange('description')}
        />
        {errors.description ? (
          <p className="field-error" id="goal-description-error">
            {errors.description}
          </p>
        ) : (
          <p className="field-hint" id="goal-description-hint">
            Optional. Note what finishing this goal looks like.
          </p>
        )}
      </div>
      <div className="field">
        <label className="field-label" htmlFor="goal-deadline">
          Deadline
        </label>
        <input
          id="goal-deadline"
          name="deadline"
          className="field-input"
          type="date"
          value={values.deadline}
          aria-invalid={errors.deadline ? true : undefined}
          aria-describedby={errors.deadline ? 'goal-deadline-error' : 'goal-deadline-hint'}
          onChange={handleChange('deadline')}
        />
        {errors.deadline ? (
          <p className="field-error" id="goal-deadline-error">
            {errors.deadline}
          </p>
        ) : (
          <p className="field-hint" id="goal-deadline-hint">
            Optional. Pick the date you want this goal done.
          </p>
        )}
      </div>
      <div className="form-actions">
        <button className="btn-primary" type="submit" disabled={submitting}>
          {submitting ? 'Creating goal...' : 'Create goal'}
        </button>
      </div>
    </form>
  );
}
