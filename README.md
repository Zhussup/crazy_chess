# Crazy Chess

Chess with 20 random cards: bombs, creepers, portals, dinosaurs and assorted chaos. Play hot-seat on one screen or online with a room code.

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

npm test                     # 37 unit/UI tests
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

## Controls

- Click your piece to see legal moves, click a square to move.
- Click a card in hand to arm it, then pick a target on the board.
- "Block" is armed with a click and played alongside your next move.
- "Three Moves": pick a piece, then up to 3 destinations; "Done" ends the chain early.
- "Billiards": pick the ball square, then adjust angle and power in the modal.
- "Resurrection": pick a fallen piece in the modal, then a square on your half.
- Esc cancels the current selection.
- "2D/3D" switches between the react-chessboard board and the Three.js scene (orbit camera: drag to rotate, scroll to zoom).

## Project layout

```
src/engine/   pure chess engine (moves, check/mate, snapshots, turn pipeline)
src/cards/    card registry: one file per card + helpers and billiards simulation
src/state/    UI reducer (target selection, modals, toasts, server state)
src/ui/       2D board, 3D board, hands, HUD, online panel, modals
src/net/      WebSocket room client
server/       Node server: rooms + serves the built frontend (port 8787)
scripts/      Playwright checks: 3D clicks and online with two browsers
tests/        Vitest: engine, cards, UI (jsdom + Testing Library)
RULES.md      full rules and rulings (Russian)
```

A new card is one file in `src/cards/` with a `CardDef` plus one line in `src/cards/registry.ts`.

## Tech

- React 19 + Vite 5 + TypeScript.
- **2D:** `react-chessboard@5.12.4` — base pieces come from `defaultPieces`; the extras (archer, creeper, tower, soldier, cube) are custom SVGs drawn in the same style.
- **3D:** Three.js — a board with procedural wood textures, solid pieces, lighting and shadows, OrbitControls, and raycast clicks. Loaded as a separate chunk only when 3D is enabled.
- **Online:** `ws` + `express` on Node, room codes, state relay.
- Each of the 20 cards has its own SVG texture with a palette and pattern (`src/ui/cardArt.tsx`); the cards themselves are 3D objects (tilt, shine, thickness).

## Checks

```bash
npm test                            # engine, cards, UI
npx playwright install chromium     # once
node scripts/check3d.mjs            # the 3D board actually renders
node scripts/click3d.mjs            # a 3D board click selects a piece
node scripts/online-test.mjs        # two sessions: room, join, move sync, turn lock
node scripts/server-guard-test.mjs  # server rejects out-of-turn moves
```

The game auto-saves to localStorage. 37 tests.

## Rules

See [RULES.md](RULES.md) for the full rule set and rulings (currently in Russian).
