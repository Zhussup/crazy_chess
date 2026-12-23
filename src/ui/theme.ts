// Тема интерфейса: все цвета — CSS-переменные, которые можно менять на лету.

export interface Theme {
  bg: string
  fg: string
  muted: string
  line: string
  boardLight: string
  boardDark: string
  pieceLight: string
  pieceDark: string
  accent: string
}

export const THEME_FIELDS: { key: keyof Theme; label: string }[] = [
  { key: 'bg', label: 'Фон' },
  { key: 'fg', label: 'Текст' },
  { key: 'muted', label: 'Второстепенный текст' },
  { key: 'line', label: 'Линии' },
  { key: 'boardLight', label: 'Светлые клетки' },
  { key: 'boardDark', label: 'Тёмные клетки' },
  { key: 'pieceLight', label: 'Белые фигуры' },
  { key: 'pieceDark', label: 'Чёрные фигуры' },
  { key: 'accent', label: 'Подсветка ходов' },
]

export const PRESETS: Record<'light' | 'dark', { name: string; theme: Theme }> = {
  light: {
    name: 'Белая',
    theme: {
      bg: '#ffffff',
      fg: '#000000',
      muted: '#6e6e6e',
      line: '#000000',
      boardLight: '#ffffff',
      boardDark: '#bdbdbd',
      pieceLight: '#ffffff',
      pieceDark: '#000000',
      accent: '#000000',
    },
  },
  dark: {
    name: 'Чёрная',
    theme: {
      bg: '#000000',
      fg: '#ffffff',
      muted: '#8c8c8c',
      line: '#ffffff',
      boardLight: '#d6d6d6',
      boardDark: '#767676',
      pieceLight: '#ffffff',
      pieceDark: '#000000',
      accent: '#ffffff',
    },
  },
}

export const DEFAULT_THEME = PRESETS.light.theme

const THEME_KEY = 'crazy-chess-theme-v1'
const HEX = /^#[0-9a-f]{6}$/i

export function loadTheme(): Theme {
  try {
    const raw = window.localStorage.getItem(THEME_KEY)
    if (!raw) return DEFAULT_THEME
    const parsed = JSON.parse(raw) as Partial<Theme>
    const theme = { ...DEFAULT_THEME }
    for (const { key } of THEME_FIELDS) {
      const value = parsed[key]
      if (typeof value === 'string' && HEX.test(value)) theme[key] = value
    }
    return theme
  } catch {
    return DEFAULT_THEME
  }
}

export function saveTheme(theme: Theme): void {
  try {
    window.localStorage.setItem(THEME_KEY, JSON.stringify(theme))
  } catch {
    /* приватный режим — тема просто не запомнится */
  }
}

/** hex + прозрачность → rgba() */
export function alpha(hex: string, a: number): string {
  const h = HEX.test(hex) ? hex.slice(1) : '000000'
  const r = parseInt(h.slice(0, 2), 16)
  const g = parseInt(h.slice(2, 4), 16)
  const b = parseInt(h.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${a})`
}

/** Насколько цвет светлый (0..1) — чтобы подобрать контрастную подпись. */
export function luminance(hex: string): number {
  const h = HEX.test(hex) ? hex.slice(1) : '000000'
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrastOn(hex: string): string {
  return luminance(hex) > 0.55 ? '#000000' : '#ffffff'
}

export function applyTheme(theme: Theme): void {
  const root = document.documentElement.style
  root.setProperty('--bg', theme.bg)
  root.setProperty('--fg', theme.fg)
  root.setProperty('--muted', theme.muted)
  root.setProperty('--line', theme.line)
  root.setProperty('--board-light', theme.boardLight)
  root.setProperty('--board-dark', theme.boardDark)
  root.setProperty('--piece-light', theme.pieceLight)
  root.setProperty('--piece-dark', theme.pieceDark)
  root.setProperty('--accent', theme.accent)
  root.setProperty('--soft', alpha(theme.fg, 0.06))
  root.setProperty('--softer', alpha(theme.fg, 0.03))
  document.documentElement.style.colorScheme = luminance(theme.bg) > 0.5 ? 'light' : 'dark'
}
