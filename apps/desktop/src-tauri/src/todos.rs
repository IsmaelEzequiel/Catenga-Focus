//! Todos (M18): checkbox lines (`- [ ] text`) inside block notes. The day file
//! stays the source of truth; this module only reads and flips the marker.

use crate::day_file;
use rusqlite::Connection;
use serde::{Deserialize, Serialize};

/// Which checkbox to tick: the block (by time range and title) and the
/// checkbox's position in it, plus the text the page showed.
#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TodoRef {
    pub date: String,
    /// The block's index in the day file; decides between blocks with the same heading.
    pub ord: usize,
    pub start: u16,
    pub end: u16,
    pub title: String,
    pub pos: usize,
    pub text: String,
}

/// `Stale`: the note no longer has that checkbox there; nothing was written.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(tag = "status", rename_all = "camelCase")]
pub enum TodoWrite {
    Done,
    Stale,
}

/// An indexed todo with the block it lives in (enough to open the block).
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TodoItem {
    pub date: String,
    pub ord: i64,
    pub start: i64,
    pub end: i64,
    pub title: String,
    pub tags: Vec<String>,
    pub pos: i64,
    pub text: String,
    pub done: bool,
}

/// Open todos, newest day first, then in block and line order.
pub fn open(conn: &Connection) -> rusqlite::Result<Vec<TodoItem>> {
    let mut stmt = conn.prepare(
        "SELECT b.date, b.ord, b.start, b.\"end\", b.title, b.tags, t.pos, t.text, t.done
         FROM todos t JOIN blocks b ON b.id = t.block_id
         WHERE t.done = 0
         ORDER BY b.date DESC, b.start, b.ord, t.pos",
    )?;
    stmt.query_map([], |r| {
        let tags: String = r.get(5)?;
        Ok(TodoItem {
            date: r.get(0)?,
            ord: r.get(1)?,
            start: r.get(2)?,
            end: r.get(3)?,
            title: r.get(4)?,
            tags: tags.split_whitespace().map(str::to_string).collect(),
            pos: r.get(6)?,
            text: r.get(7)?,
            done: r.get(8)?,
        })
    })?
    .collect()
}

/// A checkbox line of a block body; `pos` is its index among the body's checkboxes.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct TodoLine {
    pub pos: usize,
    pub text: String,
    pub done: bool,
}

/// A checkbox found in the body: byte offset of the marker char (` `, `x`, `X`).
struct Found {
    marker: usize,
    done: bool,
    text: String,
}

/// `[ \t]*[-*+] \[( |x|X)\] text` with a non-empty text; `line` has no line ending.
fn checkbox(line: &str) -> Option<(usize, bool, String)> {
    let indent = line.len() - line.trim_start_matches([' ', '\t']).len();
    let rest = &line[indent..];
    let bullet = rest.as_bytes().first()?;
    if !matches!(bullet, b'-' | b'*' | b'+') || !rest[1..].starts_with(" [") {
        return None;
    }
    let mark = rest.as_bytes().get(3)?;
    let done = match mark {
        b' ' => false,
        b'x' | b'X' => true,
        _ => return None,
    };
    let after = rest.get(4..)?.strip_prefix("] ")?;
    let text: String = after.replace(['\u{2}', '\u{3}'], "").trim().to_string();
    (!text.is_empty()).then_some((indent + 3, done, text))
}

/// Every checkbox outside fenced code (same fence rules as the day-file parser), in order.
fn scan(body: &str) -> Vec<Found> {
    let mut found = Vec::new();
    let mut fence: Option<(char, usize)> = None;
    let mut offset = 0;
    for raw in body.split_inclusive('\n') {
        let line = raw.trim_end_matches(['\n', '\r']);
        if let Some((ch, len)) = fence {
            if day_file::closes_fence(line, ch, len) {
                fence = None;
            }
        } else if let Some(opener) = day_file::opens_fence(line) {
            fence = Some(opener);
        } else if let Some((at, done, text)) = checkbox(line) {
            found.push(Found {
                marker: offset + at,
                done,
                text,
            });
        }
        offset += raw.len();
    }
    found
}

pub fn parse(body: &str) -> Vec<TodoLine> {
    scan(body)
        .into_iter()
        .enumerate()
        .map(|(pos, f)| TodoLine {
            pos,
            text: f.text,
            done: f.done,
        })
        .collect()
}

/// The body with checkbox `pos` set to `done`, if it is still there with this `text`.
pub fn set_done(body: &str, pos: usize, text: &str, done: bool) -> Option<String> {
    let found = scan(body).into_iter().nth(pos)?;
    if found.text != text {
        return None;
    }
    if found.done == done {
        return Some(body.to_string());
    }
    let mut out = body.to_string();
    out.replace_range(found.marker..found.marker + 1, if done { "x" } else { " " });
    Some(out)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn texts(body: &str) -> Vec<(usize, String, bool)> {
        parse(body)
            .into_iter()
            .map(|t| (t.pos, t.text, t.done))
            .collect()
    }

    #[test]
    fn parses_open_and_done() {
        assert_eq!(
            texts("- [ ] a\n- [x] b\n* [X] c\n  + [ ] d"),
            vec![
                (0, "a".into(), false),
                (1, "b".into(), true),
                (2, "c".into(), true),
                (3, "d".into(), false),
            ]
        );
    }

    #[test]
    fn ignores_non_checkbox_and_empty() {
        assert!(parse("- [ ]\n- [ ]   \n- [] x\n-[ ] y\ntext - [ ] z\n- [y] w").is_empty());
    }

    #[test]
    fn text_is_trimmed_and_markers_removed() {
        assert_eq!(
            texts("- [ ]  call \u{2}Ana\u{3}  \r\n"),
            vec![(0, "call Ana".into(), false)]
        );
    }

    #[test]
    fn fenced_code_is_ignored() {
        assert_eq!(
            texts("```\n- [ ] no\n```\n- [ ] yes"),
            vec![(0, "yes".into(), false)]
        );
        assert_eq!(
            texts("~~~md\n- [ ] no\n~~~\n- [ ] yes"),
            vec![(0, "yes".into(), false)]
        );
    }

    #[test]
    fn fences_follow_the_day_file_rules() {
        // A longer fence is only closed by an equally long one; ``` inside it is code.
        assert_eq!(
            texts("````\n```\n- [ ] no\n````\n- [ ] yes"),
            vec![(0, "yes".into(), false)]
        );
        // ~~~ inside ``` code is code, not a new fence.
        assert_eq!(
            texts("```\n~~~\n- [ ] no\n```\n- [ ] yes"),
            vec![(0, "yes".into(), false)]
        );
        // "```js" inside an open fence doesn't close it.
        assert_eq!(
            texts("```\n```js\n- [ ] no\n```\n- [ ] yes"),
            vec![(0, "yes".into(), false)]
        );
        // Indented 4+ spaces is not a fence.
        assert_eq!(texts("    ```\n- [ ] yes"), vec![(0, "yes".into(), false)]);
    }

    #[test]
    fn set_done_ticks_only_the_nth_of_duplicates() {
        assert_eq!(
            set_done("- [ ] x\n- [ ] x", 1, "x", true).as_deref(),
            Some("- [ ] x\n- [x] x")
        );
    }

    #[test]
    fn set_done_refuses_text_mismatch() {
        assert_eq!(set_done("- [ ] a", 0, "b", true), None);
        assert_eq!(set_done("- [ ] a", 1, "a", true), None);
    }

    #[test]
    fn set_done_unticks_upper_x() {
        assert_eq!(
            set_done("- [X] a", 0, "a", false).as_deref(),
            Some("- [ ] a")
        );
    }

    #[test]
    fn set_done_is_idempotent() {
        assert_eq!(
            set_done("- [x] a", 0, "a", true).as_deref(),
            Some("- [x] a")
        );
    }

    #[test]
    fn set_done_keeps_crlf_and_indent() {
        assert_eq!(
            set_done("  - [ ] a\r\nb\r\n", 0, "a", true).as_deref(),
            Some("  - [x] a\r\nb\r\n")
        );
    }

    #[test]
    fn set_done_skips_fenced_lines_when_counting() {
        assert_eq!(
            set_done("```\n- [ ] a\n```\n- [ ] a", 0, "a", true).as_deref(),
            Some("```\n- [ ] a\n```\n- [x] a")
        );
    }
}
