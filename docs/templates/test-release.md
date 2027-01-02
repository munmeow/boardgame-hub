# Test & Release — <Game ID>

Date: | Reviewer: | GDD version: | Release scope: | Approval reference:  
Frontend branch/SHA/deployment: | Backend branch/SHA/deployment:  
Environment: Isolated local / Preview / Production | QA status: NOT_RUN / PASS / FAIL / DEFERRED / N/A

## Acceptance matrix

Use status values instead of a checked box for unexecuted checks. For N/A/DEFERRED give reason, owner decision and outstanding risk. Run new tests when requested; keep existing CI gates, never invent PASS.

| Check | Status | Evidence / scenario / reason |
|---|---|---|
| GDD and edge-case decisions approved | NOT_RUN | |
| Engine contract, unit tests, seeded simulations | NOT_RUN | |
| Local end-to-end (N/A if Online-only) | NOT_RUN | |
| Local snapshot restore, phase/legacy/invalid/blocked, commit-before-motion, explicit discard (N/A if no approved recovery) | NOT_RUN | |
| Same-device private handoff, stale action, hide/background/return, no secret persistence (N/A if no private Local phase) | NOT_RUN | |
| Online min–max clients if in scope (N/A if Local-only) | NOT_RUN | |
| Private view, transport metadata, actor/revision, stale/duplicate | NOT_RUN | |
| Disconnect/reconnect/takeover/reload/rematch (per GDD) | NOT_RUN | |
| Timer/phase deadline/pause/timeout, unlimited default | NOT_RUN | |
| EN/VI, How to Play before match, responsive 390/1440 + landscape | NOT_RUN | |
| Keyboard, focus, reduced motion, asset provenance | NOT_RUN | |
| Shared framework/game regression, fast gate, simulations | NOT_RUN | |
| Preview isolated FE/backend/DB, namespace/health | NOT_RUN | |
| Vercel deployment exact SHA and status | NOT_RUN | |
| Render deployment exact SHA and status (if applicable) | NOT_RUN | |
| Production smoke with approved scope | NOT_RUN | |
| Documentation / release note links | NOT_RUN | |

## Evidence log (append per actual run)

| Date UTC/local TZ | Check | Command/scenario | Commit(s) | Environment | Outcome/count/seed | Evidence link or observed error |
|---|---|---|---|---|---|---|

CI status, build READY, smoke and E2E are different records. A test run at an older commit is historical evidence, not PASS for latest changes. An unavailable log or endpoint is a blocker/uncertainty, not a failure diagnosis without evidence.

## Release baseline

| Environment | Frontend SHA/deployment/state | Backend SHA/deployment/state | Endpoint/namespace/isolation notes |
|---|---|---|---|
| Preview | | | |
| Production | | | |

No secrets; link to authorized dashboards if needed. Check branch head vs last READY/live exactly. Frontend READY with older or incompatible backend is not a working online demo. Record rollback-compatible pair and environment approval before changing Production.

## Exceptions / known issues

| Issue | Severity/scope | NOT_RUN / DEFERRED / FAIL / N/A | Decision/approver | Risk / next step |
|---|---|---|---|---|

## Rollback

Compatible prior frontend/backend SHAs/deployment IDs, database migration/backup requirements, trigger and verification procedure; never reset production DB to address UI issues.

## Handover

Development scope: OPEN / CLOSED / MAINTENANCE; owner/date:  
Release: NOT_DEPLOYED / READY / FAILED / STALE; verified target and SHA:  
QA: NOT_RUN / PASS / FAIL / DEFERRED / N/A; remaining acceptance checks:  
Links: GDD, How to Play, development progress, relevant shared framework docs and maintenance backlog. Record code completion separately from production verification and never mark unsampled checks as passed.
