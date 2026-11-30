import { useCallback, useEffect, useRef, useState } from "react";
import { onDayChanged, onIndexStatus, todoSetDone, todos, type TodoItem } from "../api";
import { fmtRange } from "../lib/search";
import { fmtDateShort } from "../lib/time";
import { groupByDay, mergeTicked, todoKey } from "../lib/todos";
import { Banner } from "./ui/Banner";
import "../todos.css";

interface Props {
  onOpenBlock: (todo: TodoItem) => void;
}

/** Open `- [ ]` lines from every note; ticking one writes `[x]` into its day file. */
export function TodosView({ onOpenBlock }: Props) {
  const [fresh, setFresh] = useState<TodoItem[] | null>(null);
  // Ticked on this page: kept on screen, struck through, until the page is left.
  const [ticked, setTicked] = useState<Map<string, TodoItem>>(new Map());
  const [error, setError] = useState<string | null>(null);
  const [stale, setStale] = useState(false);
  const latest = useRef(0);

  const reload = useCallback(() => {
    const id = ++latest.current;
    todos().then(
      (list) => {
        if (id !== latest.current) return;
        setFresh(list);
        setError(null);
      },
      (e) => id === latest.current && setError(String(e)),
    );
  }, []);

  useEffect(() => {
    reload();
    let cancelled = false;
    const unlisten: (() => void)[] = [];
    const keep = (p: Promise<() => void>) =>
      p.then(
        (fn) => (cancelled ? fn() : unlisten.push(fn)),
        () => {}, // no live refresh; reopening the page still loads
      );
    keep(onDayChanged(reload));
    keep(onIndexStatus((s) => s.state === "ready" && reload()));
    return () => {
      cancelled = true;
      unlisten.forEach((fn) => fn());
    };
  }, [reload]);

  const toggle = async (t: TodoItem, done: boolean) => {
    const key = todoKey(t);
    try {
      const r = await todoSetDone(t, done);
      if (r.status === "stale") {
        setStale(true);
        setTicked((m) => {
          const next = new Map(m);
          next.delete(key);
          return next;
        });
      } else {
        setTicked((m) => {
          const next = new Map(m);
          if (done) next.set(key, { ...t, done: true });
          else next.delete(key);
          return next;
        });
      }
    } catch (e) {
      setError(String(e));
    }
    reload();
  };

  const items = fresh === null ? [] : mergeTicked(fresh, ticked);

  return (
    <section className="todos" aria-label="Todos">
      <div className="todos__scroll">
        <div className="todos__col">
          <h2 className="todos__title">Todos</h2>
          {error && (
            <Banner variant="inline" onDismiss={() => setError(null)}>
              {error}
            </Banner>
          )}
          {stale && (
            <Banner tone="info" variant="inline" onDismiss={() => setStale(false)}>
              That note changed, so the list was refreshed.
            </Banner>
          )}
          {fresh !== null && items.length === 0 && (
            <p className="todos__empty">
              No open todos. Write <code>- [ ] something</code> in a note to add one.
            </p>
          )}
          {groupByDay(items).map((g) => (
            <section key={g.date} className="todos__day" aria-label={fmtDateShort(g.date)}>
              <h3 className="todos__date">{fmtDateShort(g.date)}</h3>
              <ul className="todos__list">
                {g.items.map((t) => {
                  const key = todoKey(t);
                  return (
                    <li key={key} className={`todos__item${t.done ? " todos__item--done" : ""}`}>
                      <input
                        type="checkbox"
                        className="todos__check"
                        checked={t.done}
                        onChange={(e) => void toggle(t, e.target.checked)}
                        aria-label={t.done ? `Mark "${t.text}" as not done` : `Mark "${t.text}" as done`}
                      />
                      <button type="button" className="todos__text" onClick={() => onOpenBlock(t)} title="Open the note">
                        {t.text}
                      </button>
                      <span className="todos__block">
                        {fmtRange(t.start, t.end)} · {t.title || "Untitled"}
                        {t.tags.map((tag) => ` #${tag}`).join("")}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </section>
  );
}
