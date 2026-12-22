import type { GameState } from '../engine/types'
import { CardFizzle, type CardDef } from './types'

const rewind: CardDef = {
  id: 'rewind',
  name: 'Откат',
  icon: '⏪',
  text: 'Возвращает партию на 2 полухода назад. Карта сгорает при использовании. Недоступна в самом начале партии.',
  timing: 'insteadOfMove',
  steps: ['none'],
  targets: () => null,
  canPlay: (s) => s.history.length >= 3,
  apply: (s) => {
    const hist = s.history
    if (hist.length < 3) throw new CardFizzle('Недостаточно истории для отката')
    const target = hist[hist.length - 3]
    const restored = structuredClone(target) as GameState
    restored.history = hist.slice(0, hist.length - 2)
    const me = s.turn
    restored.hands[me] = restored.hands[me].filter((c) => c.cardId !== 'rewind')
    restored.status = 'playing'
    restored.winner = undefined
    restored.log = [
      { ply: restored.plyCount, text: 'Откат: партия отброшена на 2 полухода назад' },
    ]
    return restored
  },
  seemsPlayable: (s) => s.history.length >= 3,
}

export default rewind
