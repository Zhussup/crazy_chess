import React from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { GameProvider, initialUiState } from './state/store'
import { createGame } from './engine/game'
import type { GameState } from './engine/types'
import './styles.css'

const SAVE_KEY = 'crazy-chess-save-v1'

function loadGame(): GameState | null {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as GameState
    if (!parsed || !Array.isArray(parsed.board) || parsed.board.length !== 8) return null
    if (!parsed.sides || !parsed.hands || !parsed.history) return null
    if (parsed.status !== 'playing') return null
    return parsed
  } catch {
    return null
  }
}

function demoGame(): GameState {
  const g = createGame()
  g.hands.P1.push(
    { uid: 'd1', cardId: 'bomb' },
    { uid: 'd2', cardId: 'portal' },
    { uid: 'd3', cardId: 'creeper' },
    { uid: 'd4', cardId: 'tictactoe' },
    { uid: 'd5', cardId: 'tripleMove' },
    { uid: 'd6', cardId: 'billiard' },
  )
  g.hands.P2.push(
    { uid: 'd7', cardId: 'tictactoe' },
    { uid: 'd8', cardId: 'hogRider' },
    { uid: 'd9', cardId: 'tommy' },
    { uid: 'd10', cardId: 'verstappen' },
    { uid: 'd11', cardId: 'nfsCar' },
    { uid: 'd12', cardId: 'gai' },
  )
  g.board[4][3] = { id: 'demo_creeper', color: 'b', type: 'creeper', fuse: 2, moved: true }
  g.board[5][5] = { id: 'demo_tower', color: 'w', type: 'tower', towerTurns: 3, moved: true }
  g.board[5][1] = { id: 'demo_archer', color: 'w', type: 'archer', moved: true }
  g.board[4][6] = { id: 'demo_cube', color: 'b', type: 'cube', moved: true }
  g.board[3][1] = { id: 'demo_car', color: 'b', type: 'car', moved: true }
  g.effects.push({ kind: 'frozen', side: 'b', pieceId: 'b_n1', turnsLeft: 2 })
  g.plyCount = 12
  return g
}

const initialGame =
  import.meta.env.DEV && new URLSearchParams(window.location.search).has('demo')
    ? demoGame()
    : loadGame() ?? createGame()

const root = createRoot(document.getElementById('root')!)
root.render(
  <React.StrictMode>
    <GameProvider initial={initialUiState(initialGame)}>
      <App />
    </GameProvider>
  </React.StrictMode>,
)
