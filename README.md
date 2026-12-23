# Crazy Chess

Chess with 26 random cards: bombs, creepers, portals, dinosaurs, a Hog Rider, Tommy Vercetti, Max Verstappen, a BMW from Need for Speed, a traffic cop, a game of tic-tac-toe and assorted chaos. Pawn promotion is a dice roll. Play hot-seat on one screen or online with a room code.

<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/billiards.png" alt="Billiards: chess, UNO, dominoes and a pool table on one board" width="380" /><br />
      <sub>Billiards — classic edition</sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/billiards-chaos.jpg" alt="Billiards: a chaotic crossover of dozens of game characters on a chessboard" width="380" /><br />
      <sub>Billiards — expanded universe</sub>
    </td>
  </tr>
</table>

> *"Billiards" — chess, UNO, dominoes, a pool table and every game character ever. Honestly, that's the whole design brief.*

## Quick start

```bash
npm install

# Local hot-seat:
npm run dev                  # http://localhost:5173

# Local + online server (one command):
npm run dev:all              # Vite :5173 + WebSocket :8787

# Production: build and serve everything from one server
npm start                    # http://localhost:8787

npm test                     # 61 unit/UI tests
```

Demo hand with every card type: `http://localhost:5173/?demo=1` (dev only).

## Playing online with a friend

1. Run `npm run dev:all` (or `npm run build && npm start` for production) on your machine.
2. Click "Create room" — you get a 4-letter code.
3. Your friend opens the same game and enters the code (or you send them the `.../?room=CODE` link).
4. Moves stay in sync: the server stores and relays the game state.

- **Same Wi-Fi:** your friend opens `http://<your-LAN-IP>:5173` (dev) or `:8787` (production). Both Vite and the server listen on all interfaces.
- **Over the internet:** run the same server on a VPS or a machine with a public IP, or tunnel it (for example `cloudflared tunnel --url http://localhost:8787`) and share the tunnel URL.
- Only the player whose turn it is can act: the UI blocks out-of-turn actions and the server rejects them, resending the current state. The model is simple — the acting client computes the state, the server stores and relays it. Fine for testing with friends; no accounts or anti-cheat.
- Use different devices or browsers for the two players: the player id lives in that browser's localStorage.

## What's new in the deck

| Card | What it does |
|---|---|
| Tic-tac-toe | Starts a tic-tac-toe minigame on top of the board. Winner draws 2 cards, loser discards one. Chess is paused meanwhile. |
| Hog Rider | Jumps up to 5 ranks from your edge, over everything, and smashes an enemy "building": a rook or a Tower. |
| Tommy Vercetti | Buys out an enemy pawn, knight or bishop — it switches to your side. |
| Max Verstappen | Overtake: one of your pieces flies forward along its file, through everything, to any empty square. |
| BMW M3 GTR | Drives across a rank from the edge, hits up to 2 light enemy pieces and parks as an obstacle. |
| Traffic cop | Stops an enemy piece for 2 turns and tows every car off the board. |

**Random promotion.** A pawn reaching the last rank rolls one of four outcomes: thrown back to its starting rank, a normal promotion, a swarm of five pawns around it, or it becomes a billiard ball and takes a random shot.

Full rules: [RULES.md](RULES.md) (Russian).

## Look and feel

Flat, minimal, black and white: no rounded corners, no shadows, no gradients. Every color is a CSS variable — open **Colors** in the top bar to pick the White or Black preset or set your own background, text, lines, board squares, pieces and highlight color. The choice is saved in the browser and applies to the 2D board, the 3D scene, cards and the billiards preview.

## Controls

- Click your piece to see legal moves, click a square to move.
- Click a card in hand to arm it, then pick a target on the board.
- "Block" is armed with a click and played alongside your next move.
- "Three Moves": pick a piece, then up to 3 destinations; "Done" ends the chain early.
- "Billiards": pick the ball square, then adjust angle and power in the modal.
- "Resurrection": pick a fallen piece in the modal, then a square on your half.
- Esc cancels the current selection.
- "2D/3D" switches between the react-chessboard board and the Three.js scene (orbit camera: drag to rotate, scroll to zoom).
- Online, you see the board from your own side, and your opponent's cards face down.

## Project layout

```
src/engine/   pure chess engine (moves, check/mate, snapshots, turn pipeline)
src/cards/    card registry: one file per card + helpers and billiards simulation
src/state/    UI reducer (target selection, modals, toasts, server state)
src/ui/       2D board, 3D board, hands, HUD, online panel, theme, tic-tac-toe, modals
src/net/      WebSocket room client
server/       Node server: rooms + serves the built frontend (port 8787)
scripts/      Playwright checks and screenshots: 3D, clicks, online with two browsers
tests/        Vitest: engine, cards, UI (jsdom + Testing Library)
RULES.md      full rules and rulings (Russian)
```

A new card is one file in `src/cards/` with a `CardDef` plus one line in `src/cards/registry.ts`.

## Tech

- React 19 + Vite 5 + TypeScript.
- **2D:** `react-chessboard@5.12.4` — base pieces come from `defaultPieces`, recolored by the theme; the extras (archer, creeper, tower, soldier, cube, car) are custom flat SVGs.
- **3D:** Three.js — flat-colored board and solid pieces in theme colors, neutral lighting and shadows, OrbitControls, raycast clicks. Loaded as a separate chunk only when 3D is enabled.
- **Online:** `ws` + `express` on Node, room codes, state relay.
- Each of the 26 cards has a monochrome emblem (`src/ui/cardArt.tsx`) drawn in the current text color, so the art follows the theme.

## Checks

```bash
npm test                            # engine, cards, UI
npx playwright install chromium     # once
node scripts/check3d.mjs            # the 3D board actually renders
node scripts/click3d.mjs            # a 3D board click selects a piece
node scripts/online-test.mjs        # two sessions: room, join, move sync, turn lock
node scripts/server-guard-test.mjs  # server rejects out-of-turn moves
node scripts/screens.mjs <dir>      # screenshots: light, dark, 3D, tic-tac-toe, mobile
```

The game auto-saves to localStorage. 61 tests.

## Note on names

Characters, cars and games referenced by the cards belong to their owners. This is a non-commercial fan prototype for playing with friends; a public release would need original replacements.
