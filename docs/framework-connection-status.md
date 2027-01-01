# Shared Online Connection Status — 2027-01-01

Scope: all six current online games, lobby/waiting room and match. Local unchanged. Component code implemented on main-based feature branch; no AI experiment merge, backend changes or deployment initiated. QA NOT_RUN (manual test/build requested separately per playbook). Static presentation test cases included.

## Design
- Immediate connecting status; real elapsed wait timer; after 8 seconds or a transport error, show that a server *may* be waking (no asserted hosting diagnosis).
- After 45 seconds, show long wait; socket keeps its existing retry policy. Manual retry offered after 12 seconds or a transport error when no busy request, with a 5-second UI cooldown. Manual retry only reconnects/handshakes, not resubmitting mutations.
- Distinguish room restoration, browser offline signal, confirmed connection, backend not configured, and replaced session. Do not offer retry for unconfigured or replaced sessions. Game/room errors remain separate.
- Shared status is visible above entry or waiting-room controls; match header shows compact connection chip with expanded warning below header while disconnected. Form input and Local play unaffected. Bilingual copy follows current game locale; English-only legacy screens keep English. Use Inter tokens, semantic contrast, responsive layout and reduced motion; no fake progress bar or promised cold-start duration.
- Legacy Abyss and SPL adapters use same timeout/backoff settings as shared hook. No periodic wake-up or extra network traffic added. Existing server/role/turn/reconnect policies unchanged.

## Integration
ConnectionStatus.tsx and connection-status.css in apps/web/src/app/online. Existing useRoomConnection remains authoritative for Rail, Mosaic, Gemstone and Last Moon; existing legacy adapters for Abyss and SPL remain in place. Gemstone missing backend is handled separately so no empty wait screen. Preserve per-game seat recovery and validation errors.

## Acceptance checklist (not run)
1. Open Online while server is awake; expected immediate connected chip, no clock.
2. Delayed cold start; expected connecting → waiting after 8s → long wait after 45s; inputs remain usable, create/join stays disabled until connected.
3. Offline/online browser transition; status reflects browser offline hint while connecting, then actual socket state. Manual retry must not replay any action.
4. Resume a saved active room; no false ready before seat handshake, no stale snapshot; replacement does not offer retry. Verify per-game takeover rules unchanged.
5. Missing Gemstone URL; show configuration notice, do not attempt a socket.
6. Desktop/mobile, VI/EN, reduced-motion, keyboard focus, lobby and match in each of six games. Confirm no extra polling and no status in Local.
