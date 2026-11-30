import { describe, expect, it } from "vitest";
import type { TodoItem } from "../api";
import { groupByDay, mergeTicked, todoKey } from "./todos";

const item = (date: string, text: string, over: Partial<TodoItem> = {}): TodoItem => ({
  date,
  ord: 0,
  start: 540,
  end: 600,
  title: "A",
  tags: [],
  pos: 0,
  text,
  done: false,
  ...over,
});

describe("todos", () => {
  it("todoKey_identifies_block_and_position", () => {
    expect(todoKey(item("2026-11-30", "x", { pos: 2, ord: 1 }))).toBe("2026-11-30|1|540|600|A|2");
  });

  it("mergeTicked_keeps_ticked_items_missing_from_fresh", () => {
    const a = item("2026-11-30", "a");
    const b = item("2026-11-29", "b");
    const merged = mergeTicked([a], new Map([[todoKey(b), { ...b, done: true }]]));
    expect(merged.map((t) => t.text)).toEqual(["a", "b"]);
    expect(merged[1].done).toBe(true);
  });

  it("mergeTicked_sorts_by_date_desc_then_start_then_pos", () => {
    const early = item("2026-11-30", "early", { start: 480, end: 540 });
    const late = item("2026-11-30", "late", { start: 600, end: 660 });
    const second = item("2026-11-30", "second", { start: 480, end: 540, pos: 1 });
    const merged = mergeTicked([late, early], new Map([[todoKey(second), { ...second, done: true }]]));
    expect(merged.map((t) => t.text)).toEqual(["early", "second", "late"]);
  });

  it("mergeTicked_prefers_fresh_copy", () => {
    const a = item("2026-11-30", "a");
    const merged = mergeTicked([a], new Map([[todoKey(a), { ...a, done: true }]]));
    expect(merged).toEqual([a]);
  });

  it("groupByDay_groups_consecutive_dates", () => {
    const groups = groupByDay([item("2026-11-30", "a"), item("2026-11-30", "b"), item("2026-11-29", "c")]);
    expect(groups.map((g) => [g.date, g.items.map((t) => t.text)])).toEqual([
      ["2026-11-30", ["a", "b"]],
      ["2026-11-29", ["c"]],
    ]);
  });
});
