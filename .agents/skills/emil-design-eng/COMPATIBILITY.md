# Boardgame Hub — ChatGPT compatibility

Project-owned adapter for this upstream reference. Read [AGENTS.md](../../../AGENTS.md), [WORKFLOW.md](../../WORKFLOW.md) and [SKILL-REGISTRY.md](../../SKILL-REGISTRY.md) first. This adapter limits the upstream instructions in Markdown-only mode; it is not a runtime installation or a claim of upstream execution.

## Scope
New or changed single-component UI motion: easing, duration, entrance/exit, hover/press and acknowledgement.

## Reading route
Read [SKILL.md](SKILL.md) and relevant [RECIPES.md](RECIPES.md) / [TECHNIQUES.md](TECHNIQUES.md). Inspect shared BoardMotion, preferences and existing animation primitives first.

## Boundaries and fallback
Choose existing primitives and CSS where suitable; do not introduce a motion dependency or global motion state without approval. Preserve reduced-motion, interruptibility, focus and authoritative server/engine timing; an animation cannot govern a legal action or result. No runtime performance claims without measurements; no manual/browser/E2E testing unless requested.

## Expected output
Motion intent, timing/property choices, affected shared consumers and reduced-motion/interrupt behavior. Review existing motion using Improve Animations and final frontend review using Vercel.
