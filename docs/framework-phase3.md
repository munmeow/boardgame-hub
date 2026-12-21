# Framework V2 · Phase 3

Four online waiting rooms now use the same presentational component and theme tokens. Games still own their socket handlers, bot labels, capacity, readiness rules, and kick/removal rules. Railway and Mosaic share the results action row; all four games reuse the results section while keeping their own scores, layout, and dialog/inline behavior. This phase changes no game engine, storage, socket event, or invite route.

## Gates

- Run `npm ci`, `npm run build`, `npm run test:framework`, `npm run test:adapters`, `npm run test:spl`, `npm run test:rail -w @boardgame-hub/server`, `npm run test:mosaic -w @boardgame-hub/server`, and `npm exec -w web -- vitest run`.
- The seeded 200-match Rail simulation is separate: `npm run simulate:rail -w @boardgame-hub/server` after the engines are built. Allow several minutes. A wall-clock timeout is not a failed invariant.
- Run the lobby browser smoke against an isolated local server only. It covers private rooms, invite links, ready/start, adding/removing a bot, clipboard rejection fallback, and comparison with the previous layout in Chromium at 390px and 1440px. It does not replace a production connection check.

### Re-run the lobby comparison

1. Build the pre-Phase 3 commit `55f113d` in a separate checkout, with default local server settings. Serve its `apps/web/dist` at `http://localhost:4174`.
2. Build the candidate the same way and serve its `apps/web/dist` at `http://localhost:4173`.
3. Start the candidate backend with a temporary database:
   ```sh
   scratch=$(mktemp -d)
   PORT=3001 ROOM_DB_PATH="$scratch/rooms.sqlite" \
     WEB_ORIGINS=http://localhost:4173,http://localhost:4174 \
     node apps/server/src/index.mjs
   ```
4. In a Python environment with Playwright and Pillow, run `python -m playwright install chromium` and `python scripts/qa/phase3-lobbies.py`. You can set `CHROMIUM_PATH` to an existing executable. The script reports where it wrote screenshots.
5. Stop the backend and both web servers when done. Keep online parity testing off production until the isolated checks pass.

## Candidate verification

- Build and 151 distinct fast automated checks passed, including four new view tests. The isolated Rail simulation completed 200 seeded matches and 43,033 actions with card and ticket invariants intact.
- All four two-browser-context flows passed on both widths. Eight before/after waiting-room captures matched in size and layout; the image gate ignores minor antialiasing variance of up to two levels per RGB channel.
- Match result roles and commands are covered by view tests; the screenshot matrix is for the waiting rooms. This is not a production gameplay or on-device pass.
