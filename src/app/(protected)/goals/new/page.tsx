import type { Metadata } from 'next';
import Link from 'next/link';

import { GoalForm } from '@/components/GoalForm';

export const metadata: Metadata = {
  title: 'New goal - Flowstate',
  description: 'Create a goal with a title, description, and optional deadline.',
};

export default function NewGoalPage() {
  return (
    <div className="container page">
      <header className="page-head">
        <div>
          <p className="eyebrow">Plan</p>
          <h1>New goal</h1>
          <p className="page-lede">
            Name the outcome. Add a deadline so milestones and tasks have a target.
          </p>
        </div>
        <div className="page-actions">
          <Link className="btn-quiet" href="/goals">
            Back to goals
          </Link>
        </div>
      </header>

      <section className="panel panel-narrow" aria-label="Create goal form">
        <GoalForm />
      </section>
    </div>
  );
}
