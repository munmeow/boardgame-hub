# Framework V2 · Phase 7 client experience

- **Timeline.** Shared presentation timers are cancellable even when a callback
  has already been queued. Rail and Mosaic scoring and SPL card motion retain their
  original delays and their game-specific reduced-motion fallback. Rail skips cannot
  rewind a score step, and repeated Mosaic skips cannot commit the same round twice.
  Server timing and authoritative reconnect snapshots are not changed.
- **Audio.** SPL/Rail cues and the global sound button share a low-level oscillator
  implementation. Existing preferences, gesture unlock, envelopes, deduplication,
  and cue timing stay with their original callers. Completed notes release nodes.
- **History.** Mosaic and Rail read the existing local version 1 keys plus separate
  version 2 history envelopes, keeping at most 100 unique records for each game.
  New completions write only the version 2 key. Reading is non-mutating; the original
  keys are never overwritten or deleted. The decoder keeps only display fields,
  deduplicates repeated match notifications, and tolerates bad data or blocked storage.
  An older build still reads its original key (it cannot see v2-only new completions).
  No network history, room protocol, or game rules were added.

Run `npm run build` plus
`npm exec -w web -- vitest run src/app/experience/experience.test.ts`.
The shared tests cover presentation timing, cancel/skip guard, audio timing,
non-destructive history merge and repeated completion. Browser acceptance should
still sample OS reduced motion, actual sound output on a real device, and game-level
reconnect/results, rather than inferring those from mocked timing or audio nodes.
