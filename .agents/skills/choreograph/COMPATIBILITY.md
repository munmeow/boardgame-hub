# Boardgame Hub — ChatGPT compatibility

Project-owned adapter for this upstream reference. Read [AGENTS.md](../../../AGENTS.md), [WORKFLOW.md](../../WORKFLOW.md) and [SKILL-REGISTRY.md](../../SKILL-REGISTRY.md) first. This adapter limits the upstream instructions in Markdown-only mode; it is not a runtime installation or a claim of upstream execution.

## Scope
Multi-element UI sequences such as transitions, card movements and result presentation; never gameplay sequencing.

## Reading route
Read [SKILL.md](SKILL.md) and relevant [RECIPES.md](RECIPES.md). Inspect existing shared result presentation and BoardMotion before proposing sequences.

## Boundaries and fallback
Do not fork shared victory/result presentation, block visible controls, reveal hidden information, or delay authoritative match completion. Use interruptible sequences and reduced-motion alternatives; no timing changes to game rules. Do not run upstream or browser tests unless requested.

## Expected output
Describe lead/support elements, timing and interruption behavior; reuse project primitives. Improve Animations reviews motion and Vercel reviews final changed frontend code.
