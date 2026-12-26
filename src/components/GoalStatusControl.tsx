'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import type { GoalStatus } from '@/server/db/schema';
import { updateGoalAction } from '@/server/actions/goals';

type GoalStatusControlProps = {
  goalId: string;
  status: GoalStatus;
};

export function GoalStatusControl({ goalId, status }: GoalStatusControlProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nextStatus: GoalStatus = status === 'active' ? 'completed' : 'active';

  const handleClick = async () => {
    if (pending) {
      return;
    }

    setError(null);
    setPending(true);

    try {
      const result = await updateGoalAction(goalId, { status: nextStatus });

      if (!result.ok) {
        setError(result.error.message);
        setPending(false);
        return;
      }

      setPending(false);
      router.refresh();
    } catch {
      setError('Could not update goal. Try again.');
      setPending(false);
    }
  };

  return (
    <div className="goal-status-control">
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      <button type="button" className="btn-quiet" disabled={pending} onClick={handleClick}>
        {pending ? 'Saving...' : nextStatus === 'completed' ? 'Mark complete' : 'Reopen goal'}
      </button>
    </div>
  );
}
