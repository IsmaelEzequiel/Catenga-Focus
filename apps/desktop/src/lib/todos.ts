import type { TodoItem } from "../api";

/** A todo's identity: its block (date, index in the file, time range, title) and its position among the block's checkboxes. */
export const todoKey = (t: TodoItem): string => `${t.date}|${t.ord}|${t.start}|${t.end}|${t.title}|${t.pos}`;

const byListOrder = (a: TodoItem, b: TodoItem) =>
  b.date.localeCompare(a.date) || a.start - b.start || a.ord - b.ord || a.pos - b.pos;

/** The fresh list plus todos ticked on this page that the index no longer lists as open (shown struck through). */
export function mergeTicked(fresh: TodoItem[], ticked: Map<string, TodoItem>): TodoItem[] {
  const present = new Set(fresh.map(todoKey));
  const kept = [...ticked.entries()].filter(([key]) => !present.has(key)).map(([, t]) => ({ ...t, done: true }));
  return [...fresh, ...kept].sort(byListOrder);
}

/** Consecutive todos of the same day, order kept. */
export function groupByDay(items: TodoItem[]): { date: string; items: TodoItem[] }[] {
  const groups: { date: string; items: TodoItem[] }[] = [];
  for (const t of items) {
    const last = groups[groups.length - 1];
    if (last?.date === t.date) last.items.push(t);
    else groups.push({ date: t.date, items: [t] });
  }
  return groups;
}
