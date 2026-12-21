# Boardgame Hub

A browser hub for **Abyss Relay**, **Rail and Ticket**, **Mosaic**, and **Salt, Pepper, Lime**. Per-game themes, rules and local play remain separate; the Framework V2 branch shares infrastructure for adding and maintaining games.

## Run locally

Use Node.js 24 (the workspaces require at least 22.13).

```sh
npm ci
npm run dev
```

For online rooms, start the server separately. Use a scratch database for testing:

```sh
scratch=$(mktemp -d)
ROOM_DB_PATH="$scratch/rooms.sqlite" npm run dev -w @boardgame-hub/server
```

The development web and server use ports 5173 and 3001 by default. For an isolated browser comparison, follow [the QA setup](docs/framework-phase3.md).

## Framework V2

- [Roadmap](docs/framework-roadmap.md)
- [Shared room lifecycle](docs/framework-phase4.md)
- [Match connection and dispatch](docs/framework-phase5.md)
- [Experience integration](docs/framework-phase7.md)
- [Add a game and run contract checks](docs/framework-developer.md)

```sh
bash scripts/qa/framework-gate.sh fast
bash scripts/qa/framework-gate.sh simulations
```

Game-rule changes belong in their game engines. Do not treat a Preview build or local fixture run as a production multiplayer verification.

### Billionaire Classic

Xem [ghi chú bản chơi thử Billionaire](docs/billionaire.md).
