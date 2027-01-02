# Boardgame Hub — Agent instructions

## Required project context
Before UI work read README.md, docs/standards/README.md, docs/standards/02-design-system.md, docs/standards/06-shared-components.md, docs/framework-feature-audit.md and docs/new-game-playbook.md. Read the affected game's GDD and existing source exports/call sites. Follow Framework V5 and the approved scope.

## UI/UX skill routing
Use ChatGPT Markdown compatibility mode by default. Read [.agents/WORKFLOW.md](.agents/WORKFLOW.md) and [.agents/SKILL-REGISTRY.md](.agents/SKILL-REGISTRY.md) before selecting skills. Fetch relevant local Markdown explicitly via GitHub, reading the project-owned COMPATIBILITY.md for each selected skill before its upstream SKILL.md and references. No Codex, Skills CLI, Python, hooks or external binaries required. Do not claim a skill was loaded if unavailable.

| Skill | Ownership | Upstream |
|---|---|---|
| UI/UX Pro Max | Design lead: information hierarchy, user flows, layout, tokens, typography and component proposals | https://github.com/nextlevelbuilder/ui-ux-pro-max-skill |
| Impeccable | Design audit and targeted polish: clutter, visual hierarchy, responsive layout and interaction clarity | https://github.com/pbakaus/impeccable |
| Emil Kowalski Skills | Motion only: easing, transitions, feedback, animation timing and interruption | https://github.com/emilkowalski/skills |
| Vercel Web Design Guidelines | Final frontend code/design review; report issues, do not independently redesign | https://github.com/vercel-labs/agent-skills (web-design-guidelines) |

### Workflow
1. Inventory existing shared components and feature owners; identify the actual UX problem and affected consumers.
2. For new UI/layout or substantial responsive design, UI/UX Pro Max proposes changes within the current design system. Reuse Inter, semantic tokens and existing components; no parallel design system.
3. Implement the smallest coherent change. For relevant UI design or polish changes, Impeccable audits the result and proposes targeted corrections; no wholesale redesign without approval.
4. Use Emil only where motion changes are relevant. Preserve shared BoardMotion, reduced-motion behavior, server timing and action acknowledgement; animation must never control game rules.
5. For every frontend change, Vercel guidelines perform the final static review of changed frontend code and states (loading, empty, disabled, error, pending), layout, forms and interactions. Review findings are not executed QA. Follow existing QA policy; do not launch manual/browser/E2E tests unless requested. Never disable CI gates.
6. Use the report format in WORKFLOW.md: actual skill references read, decisions, changed files, affected shared consumers, unresolved findings, commit SHA, CI, QA and deployment status separately. If unavailable, report that explicitly and use project standards rather than pretending to have used the skill.

### Conflict resolution and scope
Approved user requirements and game rules > project standards and shared contracts > assigned skill guidance > agent preferences. Preserve existing accessibility behavior; no separate accessibility redesign initiative unless requested. Keep EN/VI, game-specific themes and responsive board layouts. Never force identical board geometry across games. Do not add duplicate controls, dialogs, resume features, room state, timers or result systems. Every visible control must have a clear purpose and real action. Preserve engine, online protocol, hidden information, persistence and routes. Extend canonical shared APIs compatibly rather than forking. Do not change unrelated games or deploy merely because a skill recommends it. Follow the current approved release scope.

### ChatGPT compatibility status
All six upstream skill entry documents are stored in .agents/skills/. UI/UX Pro Max and Impeccable are intentionally static-reference subsets, not complete upstream runtime installations. Follow the registry's reading routes and project constraints over upstream execution instructions. Vercel standalone license file was not located. Automatic discovery is not assumed. For new ChatGPT conversations use [.agents/CHATGPT-PROJECT-INSTRUCTIONS.md](.agents/CHATGPT-PROJECT-INSTRUCTIONS.md) as the Project bootstrap. Runtime execution and automatic loading are not verified.
