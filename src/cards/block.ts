import type { CardDef } from './types'

const block: CardDef = {
  id: 'block',
  name: 'Блок',
  icon: '🚫',
  text: 'Играется вместе с обычным ходом: соперник пропускает свой следующий ход. Нельзя играть, если после твоего хода соперник под шахом.',
  timing: 'withMove',
  steps: ['none'],
  targets: () => null,
  canPlay: () => true,
  apply: (s) => s,
  seemsPlayable: () => false,
}

export default block
