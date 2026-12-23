// @vitest-environment jsdom
import React from 'react'
import { describe, expect, it } from 'vitest'
import { render } from '@testing-library/react'
import { CARD_LIST } from '../src/cards/registry'
import { CARD_ART_IDS, CardArt } from '../src/ui/cardArt'

describe('арт карт', () => {
  it('у каждой из 26 карт есть монохромная эмблема', () => {
    expect(CARD_ART_IDS).toHaveLength(26)
    for (const def of CARD_LIST) {
      const { container, unmount } = render(<CardArt cardId={def.id} />)
      const svg = container.querySelector('svg')
      expect(svg, def.id).toBeTruthy()
      expect(svg!.querySelectorAll('path, rect, circle, ellipse, line, text').length, def.id).toBeGreaterThan(0)
      // Эмблема рисуется цветом темы, а не зашитыми цветами
      const hardcoded = Array.from(svg!.querySelectorAll('[fill], [stroke]')).filter((el) => {
        const v = `${el.getAttribute('fill') ?? ''} ${el.getAttribute('stroke') ?? ''}`
        return /#[0-9a-f]{3,6}/i.test(v)
      })
      expect(hardcoded, def.id).toHaveLength(0)
      unmount()
    }
  })
})
