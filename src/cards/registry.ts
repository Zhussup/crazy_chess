import { isKingInCheck } from '../engine/board'
import { legalMovesFrom } from '../engine/moves'
import type { CardId, CardInstance, GameState, PlayerId, Pos } from '../engine/types'
import type { CardDef } from './types'
import bomb from './bomb'
import elPrimo from './elPrimo'
import dinosaur from './dinosaur'
import billiard from './billiard'
import archer from './archer'
import bow from './bow'
import tower from './tower'
import creeper from './creeper'
import soldier from './soldier'
import heat from './heat'
import tornado from './tornado'
import portal from './portal'
import tripleMove from './tripleMove'
import block from './block'
import reverse from './reverse'
import rewind from './rewind'
import resurrection from './resurrection'
import villager from './villager'
import cube from './cube'
import minecraft from './minecraft'
import tictactoe from './tictactoe'
import hogRider from './hogRider'
import tommy from './tommy'
import verstappen from './verstappen'
import nfsCar from './nfsCar'
import gai from './gai'

export const CARD_DEFS: Record<CardId, CardDef> = {
  bomb: bomb as CardDef,
  elPrimo: elPrimo as CardDef,
  dinosaur: dinosaur as CardDef,
  billiard: billiard as CardDef,
  archer: archer as CardDef,
  bow: bow as CardDef,
  tower: tower as CardDef,
  creeper: creeper as CardDef,
  soldier: soldier as CardDef,
  heat: heat as CardDef,
  tornado: tornado as CardDef,
  portal: portal as CardDef,
  tripleMove: tripleMove as CardDef,
  block: block as CardDef,
  reverse: reverse as CardDef,
  rewind: rewind as CardDef,
  resurrection: resurrection as CardDef,
  villager: villager as CardDef,
  cube: cube as CardDef,
  minecraft: minecraft as CardDef,
  tictactoe: tictactoe as CardDef,
  hogRider: hogRider as CardDef,
  tommy: tommy as CardDef,
  verstappen: verstappen as CardDef,
  nfsCar: nfsCar as CardDef,
  gai: gai as CardDef,
}

export const CARD_LIST: CardDef[] = Object.values(CARD_DEFS)

let cardSeq = 0

function reverseInHands(state: GameState): boolean {
  return (
    state.hands.P1.some((c) => c.cardId === 'reverse') ||
    state.hands.P2.some((c) => c.cardId === 'reverse')
  )
}

/** Выдать случайную карту игроку. Reverse выпадает не больше раза за партию. */
export function drawCard(
  state: GameState,
  player: PlayerId,
  rng: () => number,
  handLimit = 6,
): CardInstance | null {
  if (state.hands[player].length >= handLimit) return null
  const excludeReverse = state.reverseUsed || reverseInHands(state)
  const pool = excludeReverse ? CARD_LIST.filter((d) => d.id !== 'reverse') : CARD_LIST
  const def = pool[Math.floor(rng() * pool.length)]
  cardSeq += 1
  const inst: CardInstance = { uid: `card${cardSeq}`, cardId: def.id }
  state.hands[player].push(inst)
  return inst
}

function seededRng(seed: number): () => number {
  let x = seed >>> 0
  return () => {
    x = (x * 1664525 + 1013904223) >>> 0
    return x / 4294967296
  }
}

/** Разыгрывается ли карта с этими целями так, что король игрока цел. */
function playsSafely(state: GameState, cardId: CardId, picks: any[], seed: number): boolean {
  const def = CARD_DEFS[cardId]
  const rng = seededRng(seed)
  try {
    if (!def.canPlay(state, picks, rng)) return false
    const after = def.apply(structuredClone(state), picks, rng)
    return !isKingInCheck(after.board, after.sides[state.turn])
  } catch {
    return false
  }
}

const SEARCH_BUDGET = 4000

/** Варианты целей карты для перебора (с ограничением). */
function* pickCandidates(state: GameState, def: CardDef): Generator<any[]> {
  const steps = def.steps
  if (steps.length === 1 && steps[0] === 'none') {
    yield []
    return
  }
  if (def.id === 'resurrection') {
    const dead = state.graveyard[state.sides[state.turn]]
    for (const piece of dead) {
      for (const cell of def.targets(state, 1, [piece.id]) ?? []) yield [piece.id, cell]
    }
    return
  }
  if (def.id === 'tripleMove') {
    const color = state.sides[state.turn]
    for (const from of def.targets(state, 0, []) ?? []) {
      for (const m of legalMovesFrom(state, color, from)) yield [from, m.to]
    }
    return
  }
  const first: Pos[] = def.targets(state, 0, []) ?? []
  if (def.id === 'billiard') {
    for (const start of first) {
      for (let deg = 0; deg < 360; deg += 15) {
        for (const power of [4, 8, 12]) yield [start, { angle: (deg * Math.PI) / 180, power }]
      }
    }
    return
  }
  if (steps.length === 1) {
    for (const t of first) yield [t]
    return
  }
  for (const t of first) {
    for (const t2 of def.targets(state, 1, [t]) ?? []) yield [t, t2]
  }
}

/**
 * Можно ли сыграть эту карту прямо сейчас, не оставив своего короля под шахом.
 * Перебирает цели (для случайных карт — несколько зёрен), с бюджетом попыток.
 */
export function cardIsPlayable(state: GameState, inst: CardInstance): boolean {
  const def = CARD_DEFS[inst.cardId]
  if (def.timing === 'withMove') return false
  if (!def.seemsPlayable(state)) return false
  // Откат переносит в прошлое — проверка безопасности короля к нему не применяется
  if (def.id === 'rewind') return def.canPlay(state, [], Math.random)
  // Перебор не трогает историю: снимки огромные и картам не нужны
  const base: GameState = { ...state, history: [] }
  const random = def.id === 'bomb' || def.id === 'tornado' || def.id === 'cube'
  let tries = 0
  for (const picks of pickCandidates(base, def)) {
    for (let seed = 1; seed <= (random ? 6 : 1); seed++) {
      if (++tries > SEARCH_BUDGET) return false
      if (playsSafely(base, def.id, picks, seed)) return true
    }
  }
  return false
}

/** Есть ли у игрока хоть одна карта, которую можно сыграть сейчас (для мата/пата). */
export function anyPlayableCard(state: GameState, player: PlayerId): boolean {
  if (state.turn !== player) {
    state = { ...state, turn: player }
  }
  return state.hands[player].some((inst) => cardIsPlayable(state, inst))
}

/** Подсветка целей карты для UI. */
export function cardTargets(
  state: GameState,
  cardId: CardId,
  step: number,
  picks: any[],
) {
  return CARD_DEFS[cardId].targets(state, step, picks)
}

export function canPlayCard(
  state: GameState,
  cardId: CardId,
  picks: any[],
  rng: () => number = Math.random,
): boolean {
  return CARD_DEFS[cardId].canPlay(state, picks, rng)
}
