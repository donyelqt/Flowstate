'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';

import { EmptyState } from '@/components/EmptyState';
import type { FieldErrors } from '@/lib/goalUtils';
import {
  validateTaskForm,
  type TaskField,
  type TaskFormValues,
} from '@/lib/taskUtils';
import type { Milestone, TaskPriority } from '@/server/db/schema';
import { listMilestonesAction } from '@/server/actions/milestones';
import { createTaskAction } from '@/server/actions/tasks';

export type TaskGoalOption = {
  id: string;
  title: string;
};

type TaskFormProps = {
  goals: TaskGoalOption[];
  initialGoalId?: string;
};

const TASK_FIELDS: readonly TaskField[] = [
  'title',
  'goalId',
  'milestoneId',
  'description',
  'priority',
  'dueDate',
];

function focusFormField(form: HTMLFormElement | null, field: TaskField | null) {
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

function pickFieldErrors(fields: Record<string, string> | undefined): FieldErrors<TaskField> {
  const errors: FieldErrors<TaskField> = {};

  if (!fields) {
    return errors;
  }

  for (const field of TASK_FIELDS) {
    if (fields[field]) {
      errors[field] = fields[field];
    }
  }

  return errors;
}

function firstErrorField(errors: FieldErrors<TaskField>): TaskField | null {
  return TASK_FIELDS.find((field) => errors[field]) ?? null;
}

function isPriority(value: string): value is TaskPriority {
  return value === 'low' || value === 'medium' || value === 'high';
}

export function TaskForm({ goals, initialGoalId }: TaskFormProps) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState<TaskFormValues>({
    goalId: initialGoalId ?? '',
    milestoneId: '',
    title: '',
    description: '',
    priority: 'medium',
    dueDate: '',
  });
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [milestoneError, setMilestoneError] = useState<string | null>(null);
  const [loadingMilestones, setLoadingMilestones] = useState(false);
  const [errors, setErrors] = useState<FieldErrors<TaskField>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const goalId = values.goalId;

    if (!goalId) {
      setMilestones([]);
      setMilestoneError(null);
      return;
    }

    let active = true;

    setLoadingMilestones(true);
    setMilestoneError(null);

    listMilestonesAction(goalId, { limit: 100 })
      .then((result) => {
        if (!active) {
          return;
        }

        if (!result.ok) {
          setMilestones([]);
          setMilestoneError(result.error.message);
        } else {
          setMilestones(result.data.items);
        }

        setLoadingMilestones(false);
      })
      .catch(() => {
        if (!active) {
          return;
        }

        setMilestones([]);
        setMilestoneError('Could not load milestones. Try again.');
        setLoadingMilestones(false);
      });

    return () => {
      active = false;
    };
  }, [values.goalId]);

  const clearFieldError = (field: TaskField) => {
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

  const handleChange =
    (field: 'title' | 'description' | 'dueDate' | 'milestoneId') =>
    (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      const { value } = event.target;

      setValues((current) => ({ ...current, [field]: value }));
      clearFieldError(field);
    };

  const handleGoalChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const { value } = event.target;

    setValues((current) => ({ ...current, goalId: value, milestoneId: '' }));
    clearFieldError('goalId');
    clearFieldError('milestoneId');
  };

  const handlePriorityChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const { value } = event.target;

    if (isPriority(value)) {
      setValues((current) => ({ ...current, priority: value }));
      clearFieldError('priority');
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (submitting) {
      return;
    }

    setFormError(null);
    const validation = validateTaskForm(values);

    if (!validation.success) {
      setErrors(validation.errors);
      focusFormField(formRef.current, validation.firstField);
      return;
    }

    setErrors({});
    setSubmitting(true);

    try {
      const result = await createTaskAction(validation.data);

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

      router.push('/tasks');
      router.refresh();
    } catch {
      setFormError('Could not create task. Try again.');
      setSubmitting(false);
    }
  };

  if (goals.length === 0) {
    return (
      <EmptyState
        title="Create a goal first."
        description="Every task belongs to a goal. Add a goal, then come back to plan the work."
        actionHref="/goals/new"
        actionLabel="Create a goal"
      />
    );
  }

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
        <label className="field-label" htmlFor="task-title">
          Title
        </label>
        <input
          id="task-title"
          name="title"
          className="field-input"
          type="text"
          required
          value={values.title}
          aria-invalid={errors.title ? true : undefined}
          aria-describedby={errors.title ? 'task-title-error' : undefined}
          onChange={handleChange('title')}
        />
        {errors.title ? (
          <p className="field-error" id="task-title-error">
            {errors.title}
          </p>
        ) : null}
      </div>
      <div className="form-grid">
        <div className="field">
          <label className="field-label" htmlFor="task-goal">
            Goal
          </label>
          <select
            id="task-goal"
            name="goalId"
            className="field-input"
            required
            value={values.goalId}
            aria-invalid={errors.goalId ? true : undefined}
            aria-describedby={errors.goalId ? 'task-goal-error' : undefined}
            onChange={handleGoalChange}
          >
            <option value="">Choose a goal</option>
            {goals.map((goal) => (
              <option key={goal.id} value={goal.id}>
                {goal.title}
              </option>
            ))}
          </select>
          {errors.goalId ? (
            <p className="field-error" id="task-goal-error">
              {errors.goalId}
            </p>
          ) : null}
        </div>
        <div className="field">
          <label className="field-label" htmlFor="task-milestone">
            Milestone
          </label>
          <select
            id="task-milestone"
            name="milestoneId"
            className="field-input"
            value={values.milestoneId}
            disabled={!values.goalId || loadingMilestones}
            aria-invalid={errors.milestoneId ? true : undefined}
            aria-describedby={
              errors.milestoneId
                ? 'task-milestone-error'
                : milestoneError
                  ? 'task-milestone-hint'
                  : undefined
            }
            onChange={handleChange('milestoneId')}
          >
            <option value="">{loadingMilestones ? 'Loading milestones...' : 'No milestone'}</option>
            {milestones.map((milestone) => (
              <option key={milestone.id} value={milestone.id}>
                {milestone.title}
              </option>
            ))}
          </select>
          {errors.milestoneId ? (
            <p className="field-error" id="task-milestone-error">
              {errors.milestoneId}
            </p>
          ) : milestoneError ? (
            <p className="field-error" id="task-milestone-hint" role="alert">
              {milestoneError}
            </p>
          ) : null}
        </div>
      </div>
      <div className="field">
        <label className="field-label" htmlFor="task-description">
          Description
        </label>
        <textarea
          id="task-description"
          name="description"
          className="field-input field-textarea"
          rows={3}
          value={values.description}
          aria-invalid={errors.description ? true : undefined}
          aria-describedby={errors.description ? 'task-description-error' : 'task-description-hint'}
          onChange={handleChange('description')}
        />
        {errors.description ? (
          <p className="field-error" id="task-description-error">
            {errors.description}
          </p>
        ) : (
          <p className="field-hint" id="task-description-hint">
            Optional. Add enough detail to start without guessing.
          </p>
        )}
      </div>
      <div className="form-grid">
        <div className="field">
          <label className="field-label" htmlFor="task-priority">
            Priority
          </label>
          <select
            id="task-priority"
            name="priority"
            className="field-input"
            value={values.priority}
            aria-invalid={errors.priority ? true : undefined}
            aria-describedby={errors.priority ? 'task-priority-error' : undefined}
            onChange={handlePriorityChange}
          >
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          {errors.priority ? (
            <p className="field-error" id="task-priority-error">
              {errors.priority}
            </p>
          ) : null}
        </div>
        <div className="field">
          <label className="field-label" htmlFor="task-due-date">
            Due date
          </label>
          <input
            id="task-due-date"
            name="dueDate"
            className="field-input"
            type="date"
            value={values.dueDate}
            aria-invalid={errors.dueDate ? true : undefined}
            aria-describedby={errors.dueDate ? 'task-due-date-error' : 'task-due-date-hint'}
            onChange={handleChange('dueDate')}
          />
          {errors.dueDate ? (
            <p className="field-error" id="task-due-date-error">
              {errors.dueDate}
            </p>
          ) : (
            <p className="field-hint" id="task-due-date-hint">
              Optional. Due today or earlier tasks join your daily plan.
            </p>
          )}
        </div>
      </div>
      <div className="form-actions">
        <button className="btn-primary" type="submit" disabled={submitting}>
          {submitting ? 'Creating task...' : 'Create task'}
        </button>
        <Link className="btn-quiet" href="/tasks">
          Cancel
        </Link>
      </div>
    </form>
  );
}
