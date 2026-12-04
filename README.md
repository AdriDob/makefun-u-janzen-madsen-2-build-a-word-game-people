# EMBERWORD

A word game that burns. Spell words of 4+ letters on a 5×5 letter lattice by clicking
(or dragging across, or typing) adjacent letters. Every letter a found word uses heats
up; three uses and it **burns out** and is replaced by a fresh letter. Words that share
a letter with the one before them build a **chain multiplier** (×1.5, ×2, ×2.5…).
One round is 90 seconds.

A make.fun competition entry for
[*Build a Word Game People Want to Play*](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).

![EMBERWORD on make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/AdriDob/makefun-u-janzen-madsen-2-build-a-word-game-people/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/AdriDob/makefun-u-janzen-madsen-2-build-a-word-game-people/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

## Play it

The game is plain static files — no build step, no install, no network:

```sh
node serve.ts            # serves game/ on http://localhost:8080
```

Then open <http://localhost:8080> in a desktop browser. Any static file server works too.

## Layout

- `game/` — the playable app (`index.html`, `style.css`, `src/*.js`, `words.txt` dictionary)
- `screenshots/` — renders of the game used in the entry dossier
- `main.ts` — the entry program: copies `game/` + `screenshots/` to `/output` and writes `dossier.json` via `vendor/makefun-game.ts`
- `serve.ts` — local static server for development
- `vendor/makefun-game.ts` — make.fun's dossier library, unchanged

Hand it in locally with:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Scoring

Each word scores its letter values (Scrabble-style: Q and Z are 10) plus a length bonus,
multiplied by the chain factor (×1, ×1.5, ×2 … up to ×5). A word counts toward the chain
when it shares at least one letter with the previously accepted word. Letters crack on
every use and burn out on the third, so rare tiles are a resource you spend.

## Controls

| Input | Action |
| --- | --- |
| Click / drag letters | Build a word along adjacent tiles |
| Type letters | Pick a matching neighbouring tile |
| `Enter` | Submit the word |
| `Backspace` | Undo the last letter |
| `Esc` | Clear the path |
| `Space` | Start / restart |

## License

MIT — see [LICENSE](LICENSE).
