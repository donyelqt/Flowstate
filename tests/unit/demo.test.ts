import { describe, expect, it } from 'vitest';

import {
  addIsoDays,
  buildDemoDataset,
  DEFAULT_DEMO_RESET_INTERVAL_HOURS,
  getDemoResetIntervalMs,
  MAX_DEMO_RESET_INTERVAL_HOURS,
  shouldResetDemoData,
} from '@/lib/demo';

describe('demo helpers', () => {
  it('adds days across month and year boundaries', () => {
    expect(addIsoDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(addIsoDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('builds sample goals, milestones, and tasks relative to a date', () => {
    const dataset = buildDemoDataset(new Date('2026-12-26T12:00:00.000Z'));

    expect(dataset).toHaveLength(3);
    expect(dataset.map((goal) => goal.status)).toEqual(['active', 'active', 'completed']);

    const [portfolio, running, shortcuts] = dataset;

    expect(portfolio.deadline).toBe('2027-01-25');
    expect(portfolio.milestones).toHaveLength(3);
    expect(portfolio.tasks.map((task) => task.priority)).toEqual(['high', 'medium', 'low', 'low']);
    expect(portfolio.tasks[0]).toMatchObject({
      dueDate: '2026-12-26',
      isComplete: false,
      milestoneIndex: 1,
    });
    expect(portfolio.tasks[2].dueDate).toBe('2026-12-25');

    expect(running.deadline).toBe('2027-02-24');
    expect(running.tasks.map((task) => task.dueDate)).toEqual([
      '2026-12-26',
      '2026-12-26',
      '2026-12-29',
      '2026-12-24',
      null,
    ]);

    expect(shortcuts.deadline).toBe('2026-12-21');
    expect(shortcuts.tasks.every((task) => task.isComplete)).toBe(true);
    expect(shortcuts.milestones.every((milestone) => milestone.isComplete)).toBe(true);
  });

  it('returns fresh objects so callers can adjust one dataset safely', () => {
    const first = buildDemoDataset(new Date('2026-12-26T12:00:00.000Z'));
    const second = buildDemoDataset(new Date('2026-12-26T12:00:00.000Z'));

    first[0].tasks[0].title = 'Changed';

    expect(second[0].tasks[0].title).toBe('Outline the portfolio case study');
  });

  it('parses reset intervals with safe bounds', () => {
    expect(getDemoResetIntervalMs(undefined)).toBe(
      DEFAULT_DEMO_RESET_INTERVAL_HOURS * 60 * 60 * 1000,
    );
    expect(getDemoResetIntervalMs('6')).toBe(6 * 60 * 60 * 1000);
    expect(getDemoResetIntervalMs('0')).toBe(
      DEFAULT_DEMO_RESET_INTERVAL_HOURS * 60 * 60 * 1000,
    );
    expect(getDemoResetIntervalMs('not-a-number')).toBe(
      DEFAULT_DEMO_RESET_INTERVAL_HOURS * 60 * 60 * 1000,
    );
    expect(getDemoResetIntervalMs(100000)).toBe(MAX_DEMO_RESET_INTERVAL_HOURS * 60 * 60 * 1000);
  });

  it('decides when the demo data is due for a reset', () => {
    const now = new Date('2026-12-26T12:00:00.000Z');
    const interval = 60 * 60 * 1000;

    expect(shouldResetDemoData(null, now, interval)).toBe(true);
    expect(shouldResetDemoData('not-a-date', now, interval)).toBe(true);
    expect(shouldResetDemoData(new Date('2026-12-26T11:30:00.000Z'), now, interval)).toBe(false);
    expect(shouldResetDemoData(new Date('2026-12-26T11:00:00.000Z'), now, interval)).toBe(true);
    expect(shouldResetDemoData('2026-12-26T10:00:00.000Z', now, interval)).toBe(true);
  });
});
