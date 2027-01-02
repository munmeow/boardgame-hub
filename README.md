# Boardgame Hub

A browser hub for **Abyss Relay**, **Rail and Ticket**, **Mosaic**, **Salt, Pepper, Lime**, **Gemstone Dynasty**, and **The Last Moon**. Per-game themes, rules and local play remain separate; Framework V5 shares infrastructure for adding and maintaining games.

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

## Design Handbook

- **[Bộ tiêu chuẩn thiết kế và phát triển game](docs/standards/README.md)** — đọc trước khi thiết kế game mới; kèm [mẫu GDD](docs/templates/game-design-document.md), [nhật ký phát triển](docs/templates/development-progress.md), [How to Play](docs/templates/how-to-play.md) và [nghiệm thu/phát hành](docs/templates/test-release.md).

## Project development status

- **[Gemstone Dynasty — phát triển hoàn thành, Production](docs/astral-dominion.md)** — luật/chế độ đã chốt, mốc release 2026-12-31, bằng chứng kiểm thử và backlog bảo trì. Hoàn thành scope không thay thế kiểm thử lại bản cuối.

- **[The Last Moon — Phase 8.0 · Production](docs/the-last-moon-progress.md)** — Local Pass & Play, bot và Online. [Hồ sơ nghiệm thu](docs/the-last-moon-test-release.md) gồm kết quả CI, các kiểm tra còn mở và phương án phục hồi.

## Framework V5

- [Feature ownership and duplication audit](docs/framework-feature-audit.md)
- [V5 migration and V5.1 registration gate](docs/framework-v5.md)
- [Shared component contract](docs/standards/06-shared-components.md)
- [Standard new-game workflow](docs/standards/07-new-game-workflow.md)
- [Roadmap](docs/framework-roadmap.md)
- [Shared room lifecycle](docs/framework-phase4.md)
- [Match connection and dispatch](docs/framework-phase5.md)
- [Experience integration](docs/framework-phase7.md)
- **[Cẩm nang v3.0 — xây dựng game mới từ đầu đến Production](docs/new-game-playbook.md)**
- [Add a game and run contract checks](docs/framework-developer.md)

```sh
bash scripts/qa/framework-gate.sh fast
bash scripts/qa/framework-gate.sh simulations
```

Game-rule changes belong in their game engines. Do not treat a Preview build or local fixture run as a production multiplayer verification.
