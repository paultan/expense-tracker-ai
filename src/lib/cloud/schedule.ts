import type { ScheduleRule } from './types';

export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function at(base: Date, time: string): Date {
  const [h, m] = time.split(':').map(Number);
  return new Date(base.getFullYear(), base.getMonth(), base.getDate(), h || 0, m || 0, 0, 0);
}

/** The first run strictly after `after`, in local time. */
export function nextRun(rule: ScheduleRule, after: Date): Date {
  switch (rule.frequency) {
    case 'daily': {
      const c = at(after, rule.time);
      if (c <= after) c.setDate(c.getDate() + 1);
      return c;
    }
    case 'weekly': {
      const c = at(after, rule.time);
      c.setDate(c.getDate() + ((rule.weekday - c.getDay() + 7) % 7));
      if (c <= after) c.setDate(c.getDate() + 7);
      return c;
    }
    case 'monthly': {
      const day = Math.min(Math.max(rule.dayOfMonth, 1), 28);
      const c = at(new Date(after.getFullYear(), after.getMonth(), day), rule.time);
      if (c <= after) c.setMonth(c.getMonth() + 1);
      return c;
    }
  }
}

export function upcomingRuns(rule: ScheduleRule, from: Date, count: number): Date[] {
  const out: Date[] = [];
  let cursor = from;
  for (let i = 0; i < count; i++) {
    cursor = nextRun(rule, cursor);
    out.push(cursor);
  }
  return out;
}

function formatTime(time: string): string {
  const [h, m] = time.split(':').map(Number);
  return new Date(2000, 0, 1, h, m).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

function ordinal(n: number): string {
  const suffix = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (suffix[(v - 20) % 10] ?? suffix[v] ?? suffix[0]);
}

export function describeRule(rule: ScheduleRule): string {
  const t = formatTime(rule.time);
  if (rule.frequency === 'daily') return `Every day at ${t}`;
  if (rule.frequency === 'weekly') return `Every ${WEEKDAYS[rule.weekday]} at ${t}`;
  return `Monthly on the ${ordinal(rule.dayOfMonth)} at ${t}`;
}
