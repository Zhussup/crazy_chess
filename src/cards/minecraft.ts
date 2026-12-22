import type { CardDef } from './types'

const minecraft: CardDef = {
  id: 'minecraft',
  name: 'Режим Майнкрафта',
  icon: '❤️',
  text: 'Интерфейс навсегда меняется: материал показывается сердечками (39 очков = 10 сердец). Партию не меняет.',
  timing: 'insteadOfMove',
  steps: ['none'],
  targets: () => null,
  canPlay: (s) => !s.minecraftHud,
  apply: (s) => {
    s.minecraftHud = true
    return s
  },
  seemsPlayable: (s) => !s.minecraftHud,
}

export default minecraft
