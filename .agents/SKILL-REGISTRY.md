# ChatGPT skill registry

Read only the relevant local Markdown files using GitHub. No Codex, CLI, Python, external binary or hook required. The project compatibility guidance below is not a claim that upstream tooling has run.

| Task | Primary | Review |
|---|---|---|
| New page/game UI, layout, responsive | UI/UX Pro Max | Impeccable |
| Existing UI clarity, polish | Impeccable | Vercel |
| New motion | Emil design engineering | Improve animations |
| Existing motion | Improve animations | Vercel |
| Multi-element sequence | Choreograph | Improve animations |
| Frontend review | Vercel | Impeccable if needed |
| Backend/game rules only | None | None |

## Local reading routes
- UI/UX Pro Max: [SKILL](skills/ui-ux-pro-max/SKILL.md), [quick reference](skills/ui-ux-pro-max/references/quick-reference.md), [pro rules](skills/ui-ux-pro-max/references/pro-rules.md). Use static guidance only; do not claim database search or generate a parallel design system. Preserve Inter, semantic tokens and game themes.
- Impeccable: [SKILL](skills/impeccable/SKILL.md), then one of [critique](skills/impeccable/reference/critique.md), [audit](skills/impeccable/reference/audit.md), [polish](skills/impeccable/reference/polish.md), [distill](skills/impeccable/reference/distill.md), [adapt](skills/impeccable/reference/adapt.md), [clarify](skills/impeccable/reference/clarify.md). Apply static principles only: hierarchy, density, purposeful controls, clear states, responsive fit. Skip upstream engine, hooks, telemetry, browser mandates and design-system generation.
- Emil: [new motion](skills/emil-design-eng/SKILL.md), [existing motion](skills/improve-animations/SKILL.md), [sequences](skills/choreograph/SKILL.md). Read relevant local recipes/rules. Preserve shared motion primitives and never drive game logic with animation.
- Vercel: [SKILL](skills/web-design-guidelines/SKILL.md), [local guidelines](skills/web-design-guidelines/references/command.md). Review changed code and report actionable findings; do not fetch remote instructions or require browser testing.

Upstream files are reference material; project instructions take precedence. Missing optional dependencies are intentional in ChatGPT mode. Never claim execution of upstream tools or runtime validation without evidence.
