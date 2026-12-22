import type { CardId, CardInstance, GameState, PlayerId } from '../engine/types'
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

/** Есть ли у игрока хоть одна карта, которой он может сейчас сыграть (для мата/пата). */
export function anyPlayableCard(state: GameState, player: PlayerId): boolean {
  return state.hands[player].some((inst) => {
    const def = CARD_DEFS[inst.cardId]
    if (def.timing === 'withMove') return false
    return def.seemsPlayable(state)
  })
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
