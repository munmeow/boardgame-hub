# Development Progress — The Last Moon

Last updated: 2026-12-31 | Owner: munmeow | Game ID: the-last-moon
Branch: preview/the-last-moon | Scope: OPEN | Next milestone: Preview experience and isolated deployment readiness
Playbook: [v2.0](new-game-playbook.md) · [GDD](the-last-moon.md) · [Guide](the-last-moon-how-to-play.md) · [Test & Release](the-last-moon-test-release.md)
Source baseline before this increment: f1011329598b54178d5bb6777a7fbe5539355d37. Playbook copied from main without merging game code.

| Phase | Code | Deployment | QA |
|---|---|---|---|
| Product/GDD | IMPLEMENTED (core scope; remaining technical decisions open) | N/A | NOT_RUN |
| Scaffold | IMPLEMENTED | N/A | NOT_RUN |
| Engine | Existing implementation; no rule changes in this increment | N/A | NOT_RUN |
| Demo UI | IN_PROGRESS | NOT_DEPLOYED (this increment not yet verified) | NOT_RUN |
| Online | IN_PROGRESS | NOT_DEPLOYED (this increment not yet verified) | NOT_RUN |
| Experience | IN_PROGRESS | NOT_DEPLOYED (this increment not yet verified) | NOT_RUN |
| Preview/QA | IN_PROGRESS | NOT_DEPLOYED (this increment not yet verified) | NOT_RUN |
| Production | NOT_STARTED | NOT_DEPLOYED | NOT_RUN |
| Handover | NOT_STARTED | N/A | NOT_RUN |

Deployment state describes this increment only; existing historical deployment readiness must be recorded separately from branch code. No manual tests/builds run in this increment. CI remains unchanged.

## Increment
- Shared framework result presentation, private action notification, EN/VI language selection without reconnecting, reconnect status and retry, seated-player connection/takeover indicators, narrator respects shared sound/volume, mobile layout.
- Library online onboarding guide; does not replace full design/rule documentation.
- Waiting room: edit applied deck or clear draft, remove expired disconnected seats, reset configured deck and readiness when membership changes.
- No gameplay engine changes, no other game implementations changed, no main merge, no service deployment triggered manually.
- The Last Moon uses its existing in-memory room store; server restarts cannot restore rooms. Do not claim durable reconnect through restart. Browser reconnection to the same running process is a separate capability.
- Next: establish compatible isolated Preview frontend/backend baselines; review original game design, privacy, edge cases, and release gates. No production release until separately approved.

## Evidence
Code paths in this increment: `apps/web/src/app/games/the-last-moon/`, the scoped library entry in `App.tsx`, `apps/server/src/the-last-moon-rooms.mjs`. Release and QA evidence pending.
