# Boardgame Hub — ChatGPT compatibility

Project-owned adapter for this upstream reference. Read [AGENTS.md](../../../AGENTS.md), [WORKFLOW.md](../../WORKFLOW.md) and [SKILL-REGISTRY.md](../../SKILL-REGISTRY.md) first. This adapter limits the upstream instructions in Markdown-only mode; it is not a runtime installation or a claim of upstream execution.

## Scope
Mandatory final static code review for every frontend change, independently of the primary skill. Not a standalone redesign or executed QA.

## Reading route
Read [SKILL.md](SKILL.md) and pinned [references/command.md](references/command.md) before each review; inspect changed frontend files and affected shared call sites. No need to ask for file patterns when the current diff defines scope.

## Boundaries and fallback
Do not fetch remote rules, run upstream CLI, reconfigure CI, or initiate manual/browser/E2E QA. Report applicable accessibility, semantic HTML, focus, layout, forms and loading/empty/error/pending/disabled issues; preserve existing accessibility behavior and avoid unrelated redesign. If the local reference is unavailable, disclose and use project standards, without claiming Vercel review completed.

## Expected output
Actionable file:line or component findings with severity and disposition; record limitations or no findings in inspected scope. Correct in-scope issues if authorized, and repeat final review after corrections. Separate static review from build, CI and deployment.
