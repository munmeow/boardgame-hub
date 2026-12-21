# Billionaire Classic · Playtest

Billionaire is an original presentation of classic property-trading mechanics. Refer to the [Hasbro C1009 rule leaflet](https://instructions.hasbro.com/api/download/C1009_en-my_monopoly-classic-game.pdf) for the reference rules. Billionaire does not use Monopoly artwork, card wording, trademarks in the game UI, or a copy of the board design.

## Playtest scope

Open **Boardgame Hub → Billionaire → Chơi thử Classic**. Configure 2–6 seats shared on one device, with optional computer opponents. The game saves on the current browser; it does not sync between devices. This release is local only, with no online rooms, real-money features, alternate victory conditions, or Custom setup.

Classic is an elimination game: the last solvent player wins. No round cap or parking jackpot. A turn can ask you to roll, buy or auction, pay or raise funds, respond to a trade, or finish the turn. Extra rolls, jail, mortgages and buildings are handled by the rules engine rather than by the view.

## Engineering

- Original board and deterministic rules/action transitions are in `apps/web/src/app/games/billionaire/engine.ts`.
- The browser adapter and save envelope are in `Billionaire.tsx`. It renders the currently legal actions and offers no online link.
- To introduce Custom later, make the rules configuration part of each saved match; do not reinterpret old Classic saves or add settings to Classic.
- `npm run test:framework` checks routing; `npm exec -w web -- vitest run src/app/games/billionaire` checks Classic.

This digital edition takes turns for bidding (passing exits that auction) and opens management/trade controls at decision boundaries rather than allowing someone to interrupt an active roll or another auction. A scarcity auction chooses an eligible lot for each potential bidder; it does not reproduce negotiation over where to place the last building. There is no claim of component-for-component or timing equivalence with tabletop Monopoly.

Browser smoke: serve the built `apps/web/dist` at `http://localhost:4173` and run `python scripts/qa/billionaire-playtest.py` with Playwright Chromium installed. Use `BILLIONAIRE_ORIGIN` to point at another authorized test origin.
