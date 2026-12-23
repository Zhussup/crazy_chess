// @vitest-environment jsdom
import React from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { App } from '../src/App'
import { GameProvider, initialUiState } from '../src/state/store'
import { createGame } from '../src/engine/game'
import type { GameState } from '../src/engine/types'

afterEach(cleanup)

function renderGame(game: GameState) {
  return render(
    <GameProvider initial={initialUiState(game)}>
      <App />
    </GameProvider>,
  )
}

function squareEl(label: string): Element {
  const el = document.querySelector(`[data-square="${label}"]`)
  if (!el) throw new Error(`Нет клетки ${label}`)
  return el
}

function clickSquare(label: string) {
  fireEvent.click(squareEl(label))
}

function hasPiece(label: string): boolean {
  return !!squareEl(label).querySelector('[data-piece]')
}

describe('UI', () => {
  it('ходит пешкой кликами', async () => {
    renderGame(createGame())
    clickSquare('e2')
    clickSquare('e4')
    await waitFor(() => expect(hasPiece('e2')).toBe(false))
    expect(hasPiece('e4')).toBe(true)
    expect(screen.getAllByText(/полуход 1/).length).toBeGreaterThan(0)
  })

  it('после 3-го хода белых в руке появляется карта', () => {
    renderGame(createGame())
    clickSquare('e2')
    clickSquare('e4')
    clickSquare('e7')
    clickSquare('e5')
    clickSquare('g1')
    clickSquare('f3')
    clickSquare('b8')
    clickSquare('c6')
    clickSquare('f1')
    clickSquare('c4')
    expect(screen.getAllByText('1/6').length).toBe(1)
  })

  it('портал переносит фигуру', async () => {
    const game = createGame()
    game.hands.P1.push({ uid: 'portal1', cardId: 'portal' })
    renderGame(game)
    fireEvent.click(screen.getByText('Портал'))
    clickSquare('e2')
    clickSquare('e4')
    await waitFor(() => expect(hasPiece('e2')).toBe(false))
    expect(hasPiece('e4')).toBe(true)
  })

  it('бомба применяется по клику на карту', async () => {
    const game = createGame()
    game.hands.P1.push({ uid: 'bomb1', cardId: 'bomb' })
    renderGame(game)
    fireEvent.click(screen.getByText('Бомба'))
    await waitFor(() => expect(screen.getAllByText('0/6').length).toBeGreaterThanOrEqual(1))
    expect(hasPiece('d8')).toBe(true)
    expect(hasPiece('e8')).toBe(true)
    expect(screen.getAllByText('0/6').length).toBeGreaterThanOrEqual(1)
  })

  it('«Три хода»: конь делает серию из трёх прыжков', async () => {
    const game = createGame()
    game.hands.P1.push({ uid: 'triple1', cardId: 'tripleMove' })
    renderGame(game)
    fireEvent.click(screen.getByText('Три хода'))
    clickSquare('g1')
    clickSquare('f3')
    clickSquare('g5')
    clickSquare('h7')
    await waitFor(() => expect(hasPiece('g1')).toBe(false))
    expect(hasPiece('h7')).toBe(true)
  })

  it('«Блок» играется вместе с ходом и пропускает соперника', () => {
    const game = createGame()
    game.hands.P1.push({ uid: 'block1', cardId: 'block' })
    renderGame(game)
    fireEvent.click(screen.getByText('Блок'))
    clickSquare('e2')
    clickSquare('e4')
    expect(screen.getAllByText(/Ход: Игрок 1/).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/полуход 1/).length).toBeGreaterThan(0)
  })

  it('крестики-нолики: окно поверх доски, знаки ставятся по очереди', async () => {
    const game = createGame()
    game.hands.P1.push({ uid: 'ttt1', cardId: 'tictactoe' })
    renderGame(game)
    fireEvent.click(screen.getByText('Крестики-нолики'))
    const dialog = await screen.findByRole('dialog', { name: 'Крестики-нолики' })
    expect(dialog).toBeTruthy()
    fireEvent.click(screen.getByLabelText('Клетка 5'))
    expect(screen.getByLabelText('Клетка 5').querySelector('[aria-label="крестик"]')).toBeTruthy()
    fireEvent.click(screen.getByLabelText('Клетка 1'))
    expect(screen.getByLabelText('Клетка 1').querySelector('[aria-label="нолик"]')).toBeTruthy()
    // Пока идёт мини-игра, клики по доске ничего не делают
    clickSquare('e2')
    clickSquare('e4')
    expect(hasPiece('e2')).toBe(true)
  })

  it('панель цветов меняет CSS-переменные темы', () => {
    renderGame(createGame())
    fireEvent.click(screen.getByRole('button', { name: 'Цвета' }))
    fireEvent.click(screen.getByRole('button', { name: /Чёрная/ }))
    expect(document.documentElement.style.getPropertyValue('--bg')).toBe('#000000')
    expect(document.documentElement.style.getPropertyValue('--fg')).toBe('#ffffff')
    fireEvent.click(screen.getByRole('button', { name: /Белая/ }))
    expect(document.documentElement.style.getPropertyValue('--bg')).toBe('#ffffff')
  })
})
