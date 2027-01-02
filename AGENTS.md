# Boardgame Hub — Agent instructions

## Required project context
Before UI work read README.md, docs/standards/README.md, docs/standards/02-design-system.md, docs/standards/06-shared-components.md, docs/framework-feature-audit.md and docs/new-game-playbook.md. Read the affected game's GDD and existing source exports/call sites. Follow Framework V5 and the approved scope.

## UI/UX skill routing
Use the following upstream Agent Skills when available. Install project-locally with the Skills CLI from the repository root; inspect upstream instructions and dependencies before installation, select only the intended skills, and record resolved versions. Do not claim a skill was loaded if unavailable.

| Skill | Ownership | Upstream |
|---|---|---|
| UI/UX Pro Max | Design lead: information hierarchy, user flows, layout, tokens, typography and component proposals | https://github.com/nextlevelbuilder/ui-ux-pro-max-skill |
| Impeccable | Design audit and targeted polish: clutter, visual hierarchy, responsive layout and interaction clarity | https://github.com/pbakaus/impeccable |
| Emil Kowalski Skills | Motion only: easing, transitions, feedback, animation timing and interruption | https://github.com/emilkowalski/skills |
| Vercel Web Design Guidelines | Final frontend code/design review; report issues, do not independently redesign | https://github.com/vercel-labs/agent-skills (web-design-guidelines) |

### Workflow
1. Inventory existing shared components and feature owners; identify the actual UX problem and affected consumers.
2. UI/UX Pro Max proposes changes within the current design system. Reuse Inter, semantic tokens and existing components; no parallel design system.
3. Implement the smallest coherent change. Impeccable audits the result and proposes targeted corrections; no wholesale redesign without approval.
4. Use Emil only where motion changes are relevant. Preserve shared BoardMotion, reduced-motion behavior, server timing and action acknowledgement; animation must never control game rules.
5. Vercel guidelines review changed frontend code and states (loading, empty, disabled, error, pending), layout, forms and interactions. Review findings are not executed QA. Follow existing QA policy; do not launch manual/browser/E2E tests unless requested. Never disable CI gates.
6. Record skill(s) actually loaded, decisions, affected shared consumers, unresolved findings and QA status. If unavailable, report that explicitly and use project standards rather than pretending to have used the skill.

### Conflict resolution and scope
Approved user requirements and game rules > project standards and shared contracts > assigned skill guidance > agent preferences. Preserve existing accessibility behavior; no separate accessibility redesign initiative unless requested. Keep EN/VI, game-specific themes and responsive board layouts. Never force identical board geometry across games. Do not add duplicate controls, dialogs, resume features, room state, timers or result systems. Every visible control must have a clear purpose and real action. Preserve engine, online protocol, hidden information, persistence and routes. Extend canonical shared APIs compatibly rather than forking. Do not change unrelated games or deploy merely because a skill recommends it. Follow the current approved release scope.

### Installation status
This file registers the four upstream sources and their responsibilities; it does not itself install their SKILL.md files. Verify upstream availability and exact skill names before running installation. Keep installed skill sources project-local and review their diffs before committing; never execute unreviewed upstream scripts or expose secrets.
