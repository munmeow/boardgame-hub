# Astral Dominion — Local Demo
Original celestial engine-building game. Preview only; no backend, account, online rooms, AI or saved-match persistence in this demo. Two to four human players share a device.

- 60 original structures, 20 per tier, and 10 guardians.
- Gather diverse energy, focus two when supply has at least three, publicly seal a card, construct, or transmute two ordinary energy into one Aether.
- Sealing grants no energy; all seals are public. Aether comes from transmutation.
- 18 AP triggers the last round; highest score wins, then fewest structures. Remaining ties are shared.
- Original CSS celestial illustrations are placeholders for future commissioned artwork.
- The pure engine implements the shared GameEngine contract and is separate from React. The registry only exposes a local route. A dedicated engine workspace, shared controller, bots, persistence and online integration are later phases.

Run the demo: npm ci; npm run dev; choose Astral Dominion from the library.
Tests: npm run test:framework; npm exec -w web -- vitest run src/app/games/astral-dominion.
