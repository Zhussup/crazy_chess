// @vitest-environment jsdom
import React from 'react'
import { describe, expect, it } from 'vitest'
import { render } from '@testing-library/react'
import { CARD_LIST } from '../src/cards/registry'
import { CARD_PALETTE, CardArt } from '../src/ui/cardArt'

describe('арт карт', () => {
  it('у каждой карты есть палитра и SVG-текстура', () => {
    expect(Object.keys(CARD_PALETTE)).toHaveLength(20)
    for (const def of CARD_LIST) {
      const { container, unmount } = render(<CardArt cardId={def.id} />)
      const svg = container.querySelector('svg')
      expect(svg, def.id).toBeTruthy()
      expect(svg!.querySelectorAll('path, rect, circle, ellipse, line, text').length, def.id)
        .toBeGreaterThan(2)
      unmount()
    }
  })
})
