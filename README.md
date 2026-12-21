# scribble.io 🎨

A fast, responsive, real-time multiplayer drawing and guessing party game inspired by skribbl.io — built for **PC, tablet, and mobile**, hosted globally on **Cloudflare Workers + Durable Objects**.

🌐 **Live Demo:** https://scribble-io.godfather-douarena.workers.dev

## Features

- **Real-time Multiplayer (PC & Mobile)**
  - Native WebSocket engine running identically on Node.js (`ws`) and Cloudflare Workers + Durable Objects (`GameRoomDO` per room + SQLite-backed `RoomDirectoryDO` for live global player counts & public rooms).
  - Public matchmaking, **Live Public Rooms Browser**, and invite links/codes (`/?room=ABC123` or `/room/ABC123`).
  - Full touch support on phones & tablets (safe-area insets, anti-scroll canvas drawing, responsive toolbars, 16px inputs to prevent mobile auto-zoom).
- **1,000+ Categorized Words in 4 Languages**
  - **1,039 English words** across 11 themed categories (`Animals`, `Food & Drink`, `Objects`, `Nature`, `Vehicles`, `Places & Buildings`, `Clothing`, `Sports & Hobbies`, `People & Fantasy`, `Tech & Space`, `Fun & Symbols`), plus Spanish, French, and German word banks.
  - Supports **Normal**, **Hidden**, and **Combination** modes, word difficulty filters (`Easy / Medium / Hard`), and custom word lists.
- **Authentic AI Bots**
  - **90+ handcrafted multi-layer illustrations** (covering 176+ words + side-by-side Combination art) rendered with leak-proof vector fills and animated brush strokes.
  - **Anti-cheat guessing gate:** bots never guess before you actually draw enough strokes/coverage on the canvas.
  - Bot archetypes (`Artist`, `Speedster`, `Jokester`, `Thinker`, `Casual`), same-category plausible wrong guesses, realistic typos, compliments, emoji reactions, and live `"is typing..."` indicators.
- **Deep Room & Avatar Customization**
  - Room Name, Public/Private listing, Players (`2–20`), Draw Time, Choose Time, Rounds, Word Count, Hints, Bot Skill, Canvas Themes (`Classic White`, `Warm Cream`, `Dark Chalkboard`, `Sketch Grid`), Shape Tools toggle, Category Hint toggle, and Close-Guess alerts.
  - Avatar Customizer with **6 body shapes**, **32 colors**, **18 eyes**, **18 mouths**, and **16 hats/accessories**.
- **Interactive Canvas & Juice**
  - 26-color palette (left/right click primary & secondary colors), 5 brush sizes, scanline Flood Fill, Eraser, **Line / Rectangle / Circle** shape tools, Undo/Clear sync, live drawer cursor, floating emoji reactions, confetti bursts, guess streaks, Web Audio SFX, and **Save Art (PNG)**.

## Run Locally

```bash
npm install
npm start
```

Open `http://localhost:3000`.

## Deploy Globally to Cloudflare Workers

```bash
npx wrangler deploy
```

Configured in `wrangler.jsonc` with:
- `ASSETS` static serving from `./public`
- `GameRoomDO` (SQLite-backed Durable Object, one per room)
- `RoomDirectoryDO` (SQLite-backed global room directory & online counter)
- Observability logs and traces enabled
