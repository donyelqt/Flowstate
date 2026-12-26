'use client';

import { useRef, useState, type FormEvent } from 'react';

import { EmptyState } from '@/components/EmptyState';
import { validateMilestoneForm } from '@/lib/goalUtils';
import type { Milestone } from '@/server/db/schema';
import {
  addMilestoneAction,
  setMilestoneCompleteAction,
} from '@/server/actions/milestones';

type MilestoneListProps = {
  goalId: string;
  initialMilestones: Milestone[];
};

export function MilestoneList({ goalId, initialMilestones }: MilestoneListProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [milestones, setMilestones] = useState<Milestone[]>(initialMilestones);
  const [title, setTitle] = useState('');
  const [titleError, setTitleError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [pendingId, setPendingId] = useState<string | null>(null);

  const handleAdd = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (adding) {
      return;
    }

    setFormError(null);
    const validation = validateMilestoneForm({ title });

    if (!validation.success) {
      setTitleError(validation.errors.title ?? 'Enter a milestone title.');
      inputRef.current?.focus();
      return;
    }

    setTitleError(null);
    setAdding(true);

    try {
      const result = await addMilestoneAction(goalId, validation.data);

      if (!result.ok) {
        if (result.error.fieldErrors?.title) {
          setTitleError(result.error.fieldErrors.title);
          inputRef.current?.focus();
        } else {
          setFormError(result.error.message);
        }

        setAdding(false);
        return;
      }

      setMilestones((current) => [...current, result.data]);
      setTitle('');
      setAdding(false);
      inputRef.current?.focus();
    } catch {
      setFormError('Could not add milestone. Try again.');
      setAdding(false);
    }
  };

  const handleToggle = async (milestone: Milestone) => {
    if (pendingId) {
      return;
    }

    setListError(null);
    setPendingId(milestone.id);

    try {
      const result = await setMilestoneCompleteAction(milestone.id, !milestone.isComplete);

      if (!result.ok) {
        setListError(result.error.message);
        setPendingId(null);
        return;
      }

      setMilestones((current) =>
        current.map((item) => (item.id === milestone.id ? result.data : item)),
      );
      setPendingId(null);
    } catch {
      setListError('Could not update milestone. Try again.');
      setPendingId(null);
    }
  };

  return (
    <div className="milestone-panel">
      <form className="inline-form" noValidate onSubmit={handleAdd}>
        {formError ? (
          <p className="form-error" role="alert">
            {formError}
          </p>
        ) : null}
        <div className="field">
          <label className="field-label" htmlFor="milestone-title">
            Add milestone
          </label>
          <div className="inline-controls">
            <input
              ref={inputRef}
              id="milestone-title"
              name="title"
              className="field-input"
              type="text"
              value={title}
              aria-invalid={titleError ? true : undefined}
              aria-describedby={titleError ? 'milestone-title-error' : undefined}
              onChange={(event) => {
                setTitle(event.target.value);
                setTitleError(null);
                setFormError(null);
              }}
            />
            <button className="btn-primary" type="submit" disabled={adding}>
              {adding ? 'Adding...' : 'Add milestone'}
            </button>
          </div>
          {titleError ? (
            <p className="field-error" id="milestone-title-error">
              {titleError}
            </p>
          ) : null}
        </div>
      </form>

      {listError ? (
        <p className="form-error" role="alert">
          {listError}
        </p>
      ) : null}

      {milestones.length === 0 ? (
        <EmptyState
          title="No milestones yet."
          description="Add checkpoints to break this goal into clear steps."
        />
      ) : (
        <ul className="milestone-list">
          {milestones.map((milestone) => (
            <li className="milestone-row" key={milestone.id}>
              <label className="milestone-check">
                <input
                  type="checkbox"
                  checked={milestone.isComplete}
                  disabled={pendingId === milestone.id}
                  onChange={() => handleToggle(milestone)}
                />
                <span
                  className={
                    milestone.isComplete ? 'milestone-title is-complete' : 'milestone-title'
                  }
                >
                  {milestone.title}
                </span>
              </label>
              <span className="status-text">
                {milestone.isComplete ? 'Complete' : 'In progress'}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
