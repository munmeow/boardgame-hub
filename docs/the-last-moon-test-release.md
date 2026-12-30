# Test & Release — the-last-moon
Commit: pending | Date: 2026-12-31 | Reviewer: pending | Environment: Preview (not provisioned)
- [ ] GDD và luật biên duyệt
- [ ] Engine contract, unit, simulation
- [ ] Local end-to-end
- [ ] Online 3–10 clients
- [ ] Private view, reconnect, stale/duplicate, rematch
- [ ] VI/EN, How to Play, responsive 390/1440
- [ ] Keyboard, focus, reduced motion, asset rights
- [ ] Regression, fast gate, simulations
- [ ] Preview độc lập
- [ ] Vercel deployment verified
- [ ] Render deployment verified
- [ ] Production smoke
- [ ] Docs/release note
## Evidence
| Check | Command/scenario | Result | Evidence/seed |
|---|---|---|---|
| GDD | Handbook/template review | Draft | [GDD](the-last-moon.md) |
| Engine | Fixed seed, actions, card conservation, all endgame cases | Not run | Pending |
| Secrecy | Private projection and transport metadata, local handoff | Not run | Pending |
| Online | 3–10 clients, disconnect, abort, restart, rematch | Not run | Pending |
| Regression | bash scripts/qa/framework-gate.sh fast; simulations | Not run | Pending |
## Exceptions / known issues
Rules and room policies await owner approval; no implementation or deployments. Night timing and privacy transport feasibility need review. Local pass-and-play is casual privacy only. No AI/history proposed.
## Rollback
Before release record exact compatible frontend/backend SHAs, deployment IDs and DB backup/migration compatibility. Restore compatible versions and verify hub, health, namespace and isolated room; never reset production DB.
