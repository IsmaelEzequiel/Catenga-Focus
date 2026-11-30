import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import type { Recovery } from "./lib/recovery";

export interface Block {
  /** minutes since 00:00 */
  start: number;
  end: number;
  title: string;
  /** without the leading # */
  tags: string[];
  /** raw markdown under the heading; edit it only through `lib/note.ts` */
  body: string;
}

export interface Config {
  /** tag name -> palette name (sun | clay | leaf | sky) */
  tagColors: Record<string, string>;
  /** how often the visible day is re-fetched from Google Calendar */
  calendarRefreshMinutes: number;
  /** Pomodoro focus length, minutes */
  pomodoroFocusMinutes: number;
  /** Pomodoro break length, minutes */
  pomodoroBreakMinutes: number;
  /** Pomodoros per run */
  pomodoroCycles: number;
}

export interface LoadedDay {
  blocks: Block[];
  /** revision of the file content; "" when the file does not exist */
  rev: string;
}

export type SaveOutcome =
  | { status: "saved"; rev: string }
  /** The file changed outside the app; nothing was written. */
  | { status: "conflict"; blocks: Block[]; rev: string };

export interface DayChanged {
  date: string;
  rev: string;
}

export const loadConfig = () => invoke<Config>("load_config");
export const loadDay = (date: string) => invoke<LoadedDay>("load_day", { date });
export const saveDay = (date: string, blocks: Block[], baseRev: string) =>
  invoke<SaveOutcome>("save_day", { date, blocks, baseRev });
export const recoveryPut = (date: string, blocks: Block[], baseRev: string) =>
  invoke<void>("recovery_put", { date, blocks, baseRev });
export const recoveryList = () => invoke<Recovery[]>("recovery_list");
export const recoveryDrop = (date: string) => invoke<void>("recovery_drop", { date });
export const onDayChanged = (callback: (changed: DayChanged) => void): Promise<UnlistenFn> =>
  listen<DayChanged>("day-changed", (event) => callback(event.payload));

export interface Suggestion {
  label: string;
  count: number;
}

export interface SearchHit {
  date: string;
  start: number;
  end: number;
  ord: number;
  title: string;
  tags: string[];
  /** title with matches wrapped in \u0002 ... \u0003 */
  titleHl: string;
  /** body excerpt, same markers */
  snippet: string;
}

export interface SearchResponse {
  hits: SearchHit[];
  titles: Suggestion[];
  tags: Suggestion[];
  truncated: boolean;
  indexing: boolean;
}

export type HistoryKind = "title" | "tag";

export interface HistoryEntry {
  date: string;
  start: number;
  end: number;
  ord: number;
  title: string;
  tags: string[];
  /** raw block body; show it through `bodyToNote` */
  body: string;
}

export interface HistoryResult {
  kind: HistoryKind;
  label: string;
  /** newest first */
  entries: HistoryEntry[];
  truncated: boolean;
  indexing: boolean;
}

export interface IndexStatus {
  state: "building" | "ready";
  done: number;
  total: number;
}

export const search = (query: string) => invoke<SearchResponse>("search", { query });
export const history = (kind: HistoryKind, value: string) => invoke<HistoryResult>("history", { kind, value });
export const indexStatus = () => invoke<IndexStatus>("index_status");
export const onIndexStatus = (callback: (status: IndexStatus) => void): Promise<UnlistenFn> =>
  listen<IndexStatus>("index-status", (event) => callback(event.payload));

export const serverUrl = () => invoke<string>("server_url");
/** Opens the browser on the login page; resolves with the one-time code from the loopback callback. */
export const signIn = (codeChallenge: string) => invoke<string>("sign_in", { codeChallenge });
export const cancelSignIn = () => invoke<void>("cancel_sign_in");
export const getAccountToken = () => invoke<string | null>("get_account_token");
export const setAccountToken = (token: string) => invoke<void>("set_account_token", { token });
export const clearAccountToken = () => invoke<void>("clear_account_token");

export interface GoogleAccount {
  email: string;
  /** Granted before calendars became projects: the token lacks the calendar-list scope. */
  needsReconnect: boolean;
}

export interface GoogleStatus {
  /** false when this build has no Google client credentials */
  configured: boolean;
  /** at least one account */
  connected: boolean;
  /** in connection order */
  accounts: GoogleAccount[];
  /** any account needs it */
  needsReconnect: boolean;
  /** `googleCalendarId` new blocks are created in (the default already resolved) */
  newEventCalendarId: string | null;
  /** the notifications events created by the app get */
  newEventReminder: Reminder;
}

/** `default` = the calendar's own defaults in Google; `popup` = one notification (no email) `minutes` before. */
export type Reminder = { kind: "default" } | { kind: "none" } | { kind: "popup"; minutes: number };

export interface CalEvent {
  id: string;
  /** minutes since 00:00, clamped to the day */
  start: number;
  end: number;
  title: string;
  /** Kept hidden on the Google event; without '#' */
  tags: string[];
  /** "series:<recurringEventId>" for an occurrence of a repeating event, "event:<id>" for a one-off made a project, else null */
  projectKey: string | null;
  /** `Project.id` when the project row exists */
  projectId: number | null;
  /** Google's color for the event's calendar (#rrggbb) */
  color: string;
}

export interface CalendarDay {
  events: CalEvent[];
  /** unix ms of the last successful fetch; null when never fetched */
  fetchedAt: number | null;
}

export const googleStatus = () => invoke<GoogleStatus>("google_status");
/** Opens the browser on Google's consent page; resolves once connected. Adds an account (or reconnects one). */
export const googleConnect = (codeChallenge: string, codeVerifier: string, state: string) =>
  invoke<GoogleStatus>("google_connect", { codeChallenge, codeVerifier, state });
export const googleCancelConnect = () => invoke<void>("google_cancel_connect");
export const googleDisconnect = (email: string) => invoke<GoogleStatus>("google_disconnect", { email });
/** Where new blocks are created (a `Calendar.googleCalendarId`). */
export const googleSetNewEventCalendar = (googleCalendarId: string) =>
  invoke<GoogleStatus>("google_set_new_event_calendar", { googleCalendarId });
/** The notifications events created by the app get from now on. */
export const googleSetNewEventReminder = (reminder: Reminder) =>
  invoke<GoogleStatus>("google_set_new_event_reminder", { reminder });
/** Cached events only; empty when not connected. */
export const calendarDay = (date: string) => invoke<CalendarDay>("calendar_day", { date });
/** Fetches in the background; the result arrives as "calendar-changed" / "calendar-error". */
export const calendarRefresh = (date: string) => invoke<void>("calendar_refresh", { date });
/** Creates the event in the "new blocks go to" calendar. */
export const calendarCreate = (date: string, start: number, end: number, title: string, tags: string[]) =>
  invoke<CalEvent>("calendar_create", { date, start, end, title, tags });
export const calendarUpdate = (date: string, eventId: string, start: number, end: number, title: string, tags: string[]) =>
  invoke<CalEvent>("calendar_update", { date, eventId, start, end, title, tags });
/** Keeps the tags hidden on the event (the whole series for a repeating one); title and time are untouched. */
export const calendarSetTags = (date: string, eventId: string, tags: string[]) =>
  invoke<CalEvent>("calendar_set_tags", { date, eventId, tags });
/** How a block's event repeats: like Google's "Daily / Every weekday / Weekly on…". */
export type RepeatFreq = "daily" | "weekdays" | "weekly";
export interface Repeat {
  freq: RepeatFreq;
  /** For "weekly": 0 = Monday … 6 = Sunday */
  days: number[];
  /** Last day with an occurrence (YYYY-MM-DD, inclusive); null repeats forever */
  until: string | null;
}
/** Makes a one-off event repeat in Google, then re-reads the day (the result arrives as "calendar-changed"). */
export const calendarSetRepeat = (date: string, eventId: string, repeat: Repeat) =>
  invoke<void>("calendar_set_repeat", { date, eventId, repeat });
/** Deletes the event in Google Calendar (only that occurrence of a repeating series); already gone counts as done. */
export const calendarDelete = (date: string, eventId: string) => invoke<void>("calendar_delete", { date, eventId });

export interface CalendarChanged {
  date: string;
}
export interface CalendarError {
  date: string;
  message: string;
}
export const onCalendarChanged = (callback: (changed: CalendarChanged) => void): Promise<UnlistenFn> =>
  listen<CalendarChanged>("calendar-changed", (event) => callback(event.payload));
export const onCalendarError = (callback: (error: CalendarError) => void): Promise<UnlistenFn> =>
  listen<CalendarError>("calendar-error", (event) => callback(event.payload));

export type TimerMode = "free" | "pomodoro";

/** Snapshot of the block a session belongs to; minutes like `Block`. */
export interface BlockRef {
  start: number;
  end: number;
  title: string;
  tags: string[];
  /** Project key ("series:<id>" | "event:<id>") of the block's matched event; null when none */
  project: string | null;
}

export interface Session {
  /** RFC 3339; also the session's id */
  start: string;
  /** null while running */
  end: string | null;
  mode: TimerMode;
  block: BlockRef;
  /** whole minutes (so far, when running) */
  minutes: number;
}

export type TimerStatus =
  | { state: "idle" }
  | {
      state: "running";
      date: string;
      block: BlockRef;
      mode: TimerMode;
      phase: "focus" | "break";
      sessionStart: string;
      /** RFC 3339; Pomodoro only */
      phaseEndsAt: string | null;
      /** RFC 3339; when the current phase began (progress rings) */
      phaseStart: string;
      /** 1-based; null for a free timer */
      cycle: number | null;
      cycles: number | null;
      focusMinutes: number | null;
      breakMinutes: number | null;
    }
  | { state: "stale"; date: string; block: BlockRef; mode: TimerMode; sessionStart: string; lastSeen: string };

export interface SessionLink {
  from: BlockRef;
  to: BlockRef;
}

export const timerStatus = () => invoke<TimerStatus>("timer_status");
export interface PomodoroPlan {
  focusMinutes: number;
  breakMinutes: number;
  cycles: number;
}

/** `plan: null` means the config defaults; it is ignored for a free timer. */
export const timerStart = (date: string, block: BlockRef, mode: TimerMode, plan: PomodoroPlan | null) =>
  invoke<TimerStatus>("timer_start", { date, block, mode, plan });
/** During a break: starts the next focus now (or ends the run after the last break). */
export const timerSkipBreak = () => invoke<TimerStatus>("timer_skip_break");
export const timerStop = () => invoke<TimerStatus>("timer_stop");
export const timerResolveStale = (keepRunning: boolean) => invoke<TimerStatus>("timer_resolve_stale", { keepRunning });
export const timerSessions = (date: string) => invoke<Session[]>("timer_sessions", { date });
export const timerDeleteSession = (date: string, start: string) =>
  invoke<Session[]>("timer_delete_session", { date, start });
export const timerRelink = (date: string, links: SessionLink[]) => invoke<void>("timer_relink", { date, links });

export interface SessionsChanged {
  date: string;
}
export const onTimerChanged = (callback: (status: TimerStatus) => void): Promise<UnlistenFn> =>
  listen<TimerStatus>("timer-changed", (event) => callback(event.payload));
export const onSessionsChanged = (callback: (changed: SessionsChanged) => void): Promise<UnlistenFn> =>
  listen<SessionsChanged>("sessions-changed", (event) => callback(event.payload));

export type DashRange = "week" | "month" | "30d" | "year" | "all";
export interface TitleStat {
  label: string;
  /** Normalised title (grouping key). */
  key: string;
  minutes: number;
  sessions: number;
  doneDays: number;
  currentStreak: number;
  longestStreak: number;
}
/** A title's share of one tag; untitled sessions have `label` and `key` "". */
export interface TagTitle {
  label: string;
  key: string;
  minutes: number;
  sessions: number;
}
/** `key` "" is the Untagged group (always last). */
export interface TagStat {
  label: string;
  key: string;
  minutes: number;
  sessions: number;
  titles: TagTitle[];
}
/** `done` = a finished session or a note that day. */
export interface DayCell {
  date: string;
  minutes: number;
  done: boolean;
  note: boolean;
}
export interface Habit {
  label: string;
  key: string;
  currentStreak: number;
  longestStreak: number;
  /** Last 30 days, oldest first. */
  days: DayCell[];
}
export interface CalendarCell {
  date: string;
  minutes: number;
  done: boolean;
}
export interface Dashboard {
  range: DashRange;
  /** Null for "all". */
  from: string | null;
  to: string;
  totals: { minutes: number; sessions: number; activeDays: number; currentStreak: number; longestStreak: number };
  titles: TitleStat[];
  tags: TagStat[];
  /** Last 53 weeks ending today, every day present, oldest first. */
  calendar: CalendarCell[];
  habits: Habit[];
  indexing: boolean;
}

export const dashboard = (range: DashRange) => invoke<Dashboard>("dashboard", { range });

/** A `- [ ] text` line in a block's note (M18). `pos`: its index among the block's checkboxes. */
export interface TodoItem {
  date: string;
  ord: number;
  start: number;
  end: number;
  title: string;
  tags: string[];
  pos: number;
  text: string;
  done: boolean;
}

/** Open todos from every note, newest day first. */
export const todos = () => invoke<TodoItem[]>("todos");
/** `stale`: the note changed and no longer has that checkbox there; nothing was written. */
export const todoSetDone = (t: TodoItem, done: boolean) =>
  invoke<{ status: "done" | "stale" }>("todo_set_done", {
    todo: { date: t.date, start: t.start, end: t.end, title: t.title, pos: t.pos, text: t.text },
    done,
  });

/** A Google calendar: it only decides what shows on the timeline. */
export interface Calendar {
  id: number;
  googleCalendarId: string;
  name: string;
  /** Google's backgroundColor (#rrggbb); data, shown through an inline CSS variable */
  color: string;
  showOnTimeline: boolean;
  isPrimary: boolean;
  /** Email of the Google account that owns it; null until the next calendar refresh fills it */
  account: string | null;
  /** The calendar is no longer in the user's Google list */
  archived: boolean;
}
/** A recurring event series (or a one-off event made a project). */
export interface Project {
  id: number;
  kind: "series" | "event";
  /** "series:<id>" | "event:<id>"; what timer sessions store as their project */
  key: string;
  name: string;
  /** Its calendar's color (#rrggbb); data, shown through an inline CSS variable */
  color: string;
  calendarName: string;
  /** Hidden by the user, or the series/event no longer exists */
  archived: boolean;
}
export type TagColor = "sun" | "clay" | "leaf" | "sky";
export interface Tag {
  /** Null for a tag only seen in notes (not saved yet). */
  id: number | null;
  /** Without '#'. */
  name: string;
  color: TagColor;
  saved: boolean;
  goalCount: number;
}
/** `time`: minutes of timer sessions a day; `count`: an amount checked in by hand each day (pages, reps). */
export type GoalKind = "time" | "count";
export interface Goal {
  id: number;
  kind: GoalKind;
  /** The card's name; for a time goal with no project, tag or title it is also the block title that counts. */
  name: string | null;
  projectId: number | null;
  tagIds: number[];
  /** Optional title filter. */
  title: string | null;
  /** Time goals (a placeholder on count goals). */
  minutesPerDay: number;
  /** Count goals: the amount per day. */
  targetCount: number | null;
  /** Count goals: what is counted ("pages"). */
  unit: string | null;
  /** YYYY-MM-DD */
  start: string;
  /** Null = no end. */
  days: number | null;
  archived: boolean;
}
/** Tags by name: unknown names are created. */
export interface GoalDraft {
  kind: GoalKind;
  name: string | null;
  projectId: number | null;
  tagNames: string[];
  title: string | null;
  minutesPerDay: number;
  targetCount: number | null;
  unit: string | null;
  start: string;
  days: number | null;
}
export interface GoalDay {
  date: string;
  /** Minutes, or the count for a count goal. */
  minutes: number;
  met: boolean;
}
export interface GoalProgress {
  goal: Goal;
  project: Project | null;
  tags: Tag[];
  status: "upcoming" | "active" | "finished";
  /** Minutes, or the count for a count goal (same for `totalMinutes`). */
  todayMinutes: number;
  elapsedDays: number;
  /** Days that reached the target. */
  metDays: number;
  /** Days with any progress; they keep the streak going. */
  doneDays: number;
  /** Sum of each elapsed day's share of the target, in thousandths (≤ 1000 a day). */
  score: number;
  totalMinutes: number;
  /** Consecutive days with any progress. */
  currentStreak: number;
  longestStreak: number;
  /** Last day of the goal; null if it has no end. */
  end: string | null;
  /** Oldest first. */
  last14: GoalDay[];
}

export const calendars = () => invoke<Calendar[]>("calendars");
export const calendarSetShown = (id: number, shown: boolean) => invoke<Calendar[]>("calendar_set_shown", { id, shown });
export const projects = () => invoke<Project[]>("projects");
/** Reads the calendar list and the repeating events from Google; needs a connected account. */
export const projectsRefresh = () => invoke<Project[]>("projects_refresh");
/** Makes a one-off event a project. */
export const projectFromEvent = (date: string, eventId: string) =>
  invoke<Project[]>("project_from_event", { date, eventId });
export const projectSetArchived = (id: number, archived: boolean) =>
  invoke<Project[]>("project_set_archived", { id, archived });
export const tags = () => invoke<Tag[]>("tags");
export const tagSave = (name: string, color: TagColor) => invoke<Tag[]>("tag_save", { name, color });
export const tagDelete = (id: number) => invoke<Tag[]>("tag_delete", { id });

export const goals = () => invoke<GoalProgress[]>("goals");
export const goalsArchived = () => invoke<GoalProgress[]>("goals_archived");
export const goalCreate = (draft: GoalDraft) => invoke<GoalProgress[]>("goal_create", { draft });
export const goalUpdate = (id: number, draft: GoalDraft) => invoke<GoalProgress[]>("goal_update", { id, draft });
export const goalSetArchived = (id: number, archived: boolean) =>
  invoke<GoalProgress[]>("goal_set_archived", { id, archived });
export const goalDelete = (id: number) => invoke<GoalProgress[]>("goal_delete", { id });
/** What a count goal got on `date` (0 clears the day). */
export const goalSetCount = (id: number, date: string, amount: number) =>
  invoke<GoalProgress[]>("goal_set_count", { id, date, amount });
export const onGoalsChanged = (callback: () => void): Promise<UnlistenFn> =>
  listen<Record<string, never>>("goals-changed", () => callback());
export const onProjectsChanged = (callback: () => void): Promise<UnlistenFn> =>
  listen<Record<string, never>>("projects-changed", () => callback());
export const onCalendarsChanged = (callback: () => void): Promise<UnlistenFn> =>
  listen<Record<string, never>>("calendars-changed", () => callback());
export interface NotesDirInfo {
  path: string;
  /** `path` with `~` for the home folder. */
  display: string;
  isDefault: boolean;
  /** Set by `CATENGA_NOTES_DIR` (development): not changeable here. */
  fromEnv: boolean;
}
export const notesDirInfo = () => invoke<NotesDirInfo>("notes_dir_info");
/** Saves the folder for the next start (`null` = the default); the backend validates it. Call `appRestart` after. */
export const setNotesDir = (path: string | null) => invoke<void>("set_notes_dir", { path });
export const appRestart = () => invoke<void>("app_restart");

/** Hides the window; the app keeps running in the background (quits instead when there is no way back). */
export const appHide = () => invoke<void>("app_hide");
export const appShow = () => invoke<void>("app_show");
/** Quits for real; call it only after the notes are saved. */
export const appExit = () => invoke<void>("app_exit");
/** The quit was refused (notes not saved): stop the backend's fallback exit. */
export const appCancelQuit = () => invoke<void>("app_cancel_quit");
/** Cmd/Ctrl+Q, app menu or tray Quit: flush the notes, then call `appExit`. */
export const onQuitRequested = (callback: () => void): Promise<UnlistenFn> =>
  listen<null>("app-quit-requested", () => callback());

/** A menu bar item was clicked; `ghost` is a calendar event with no block yet. */
export interface OpenBlockRequest {
  date: string;
  start: number;
  end: number;
  title: string;
  ghost: boolean;
}
export const onOpenBlock = (callback: (request: OpenBlockRequest) => void): Promise<UnlistenFn> =>
  listen<OpenBlockRequest>("open-block", (event) => callback(event.payload));

/** The menu bar "Start now" item was clicked. */
export const onStartNow = (callback: () => void): Promise<UnlistenFn> => listen<null>("start-now", () => callback());

export const onTagsChanged = (callback: () => void): Promise<UnlistenFn> =>
  listen<Record<string, never>>("tags-changed", () => callback());
/** Both "tags-changed" and "goals-changed" (a goal can create tags and changes their use count). */
export const goalsChangedOrTags = async (callback: () => void): Promise<UnlistenFn> => {
  const [a, b] = await Promise.all([onTagsChanged(callback), onGoalsChanged(callback)]);
  return () => {
    a();
    b();
  };
};

/** Account sync of projects, tags and goals (M9a). */
export interface SyncStatus {
  state: "off" | "idle" | "syncing" | "error" | "offline";
  /** unix ms of the last successful sync */
  lastSyncedAt: number | null;
  error: string | null;
  /** local changes not synced yet */
  pending: number;
  /** the notes folder (M9b) */
  files: {
    /** notes files changed here and not synced yet */
    pending: number;
    /** conflict copies in the notes folder (both versions were kept), relative paths */
    conflicts: string[];
    /** files over the size limit, not synced */
    skipped: string[];
    /** the server has no notes storage configured yet */
    unavailable: boolean;
  };
}
export const syncNow = () => invoke<SyncStatus>("sync_now");
export const syncStatus = () => invoke<SyncStatus>("sync_status");
export const onSyncStatus = (callback: (status: SyncStatus) => void): Promise<UnlistenFn> =>
  listen<SyncStatus>("sync-status", (event) => callback(event.payload));
