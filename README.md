# Pokemon TCG Pocket Manager

A local webapp for tracking Pokemon TCG Pocket card collections and deck availability across multiple people.

## Features

- **Deck Manager** — Create and manage decks (max 20 cards each). Import full deck lists from game8.co URLs.
- **Card Database** — Add cards by expansion code or game8.co URL. Auto-scrapes card details, images, attacks, and stats.
- **Collection Tracker** — Track which cards each person owns with quantity management. Sort by recent, code, or rarity.
- **Deck Availability** — See which decks each person can build, sorted by completion %. Shows missing cards with functional equivalence (alt-art cards count).
- **Pack Completion** — Track how many cards from each booster pack a person owns. Recommends which pack to open next.

## Tech Stack

- **Next.js 16** (App Router, TypeScript, Tailwind CSS)
- **SQLite** via `better-sqlite3` + `drizzle-orm`
- **cheerio** for game8.co scraping

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

The SQLite database (`pokemon.db`) is created automatically on first run.

## How It Works

Cards are identified by expansion codes (e.g. `A1 036`, `A1a 068`, `P-A 005`). When you enter a code or paste a game8.co URL, the app scrapes card details and downloads the card image locally.

Deck availability uses functional equivalence — if two cards have the same name, type, HP, stage, attacks, and retreat cost, they're interchangeable regardless of expansion or rarity.

## Credits

Card data and images are scraped from [game8.co](https://game8.co/games/Pokemon-TCG-Pocket). See [CREDITS.md](CREDITS.md) for full attribution.

## License

[MIT](LICENSE)
