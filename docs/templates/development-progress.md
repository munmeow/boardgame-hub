# Development Progress — <Game Name>

Last updated: YYYY-MM-DD | Owner: | Game ID: | Branch:  
GDD version: | Baseline main SHA: | Latest game SHA:  
Scope lifecycle: OPEN / CLOSED / MAINTENANCE | Next approved milestone:  
Links: GDD · How to Play · Test & Release · Asset provenance (if applicable)

## Scope

| Area | Approved choice | Reference/decision |
|---|---|---|
| Mode | Local / Online / Online-only | |
| Seats / languages | | |
| Turn timer / required phase clock | Unlimited by default / GDD exception | |
| AI / takeover / reconnect | | |
| History / spectators / replay | Not included by default | |
| Snapshot / persistence | | |

## Phases

Record **code, deploy and QA separately**. Do not use a percentage as a substitute for a concrete deliverable.

| Phase | Expected output | Code | Deploy | QA | Evidence/next action |
|---|---|---|---|---|---|
| 1. Product/GDD | Scope/rules/edge cases approved | NOT_STARTED | N/A | NOT_RUN | |
| 2. Scaffold | Workspace/branch/ID/docs | NOT_STARTED | N/A | NOT_RUN | |
| 3. Engine | Contract/data/actions/projection | NOT_STARTED | N/A | NOT_RUN | |
| 4. Demo UI | Modes/guide/UX/results | NOT_STARTED | NOT_DEPLOYED | NOT_RUN | |
| 5. Online | Authoritative backend/room/reconnect | NOT_STARTED | NOT_DEPLOYED | NOT_RUN | |
| 6. Experience | Responsive/motion/audio/approved AI | NOT_STARTED | NOT_DEPLOYED | NOT_RUN | |
| 7. Preview/QA | Compatible deployments/evidence | NOT_STARTED | NOT_DEPLOYED | NOT_RUN | |
| 8. Production | Approved release/rollback | NOT_STARTED | NOT_DEPLOYED | NOT_RUN | |
| 9. Handover | Release record/maintenance | NOT_STARTED | N/A | NOT_RUN | |

- Code: NOT_STARTED / IN_PROGRESS / IMPLEMENTED / BLOCKED / N/A.
- Deploy: NOT_DEPLOYED / BUILDING / READY / FAILED / STALE / N/A; record exact SHA and site/service.
- QA: NOT_RUN / PASS / FAIL / DEFERRED / N/A; evidence must include actual run/commit/environment; record reason and owner decision for deferral or N/A.

## Deployment baseline

| Environment | Frontend branch/SHA/deployment/state | Backend branch/SHA/deployment/state | Namespace / isolation verified? |
|---|---|---|---|
| Preview | | | |
| Production | | | |

Record public URLs if appropriate, never secrets or session tokens. If frontend build is older than branch HEAD, record STALE; a CI pass or a READY old build is not proof of the latest online demo. If backend is shared/absent, mark blocker for isolated Preview rather than assuming Production is safe.

## Decisions and change log

| Date | Decision/change | Files/commit | Who approved | Effect on GDD/guide/QA |
|---|---|---|---|---|

## Open blockers / backlog

| ID | What remains | Severity/scope | Evidence | Next action |
|---|---|---|---|---|

## Closeout (after owner confirms)

Release baseline and scope closed:  
Verified checks and exact versions:  
Outstanding QA / limitations:  
Operational notes, rollback references:  
Next project/maintenance policy:  

Do not change historical PASS/FAIL records to match newer code. Link scenario evidence in Test & Release. A code-only task does not run fresh QA; update observed statuses and note what remains.
