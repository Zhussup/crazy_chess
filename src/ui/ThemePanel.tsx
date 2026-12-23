import React from 'react'
import { PRESETS, THEME_FIELDS, type Theme } from './theme'

export function ThemePanel({
  theme, onChange, onClose,
}: {
  theme: Theme
  onChange: (theme: Theme) => void
  onClose: () => void
}) {
  return (
    <section className="panel theme-panel" aria-label="Настройки цветов">
      <header className="panel-head">
        <h3>Цвета</h3>
        <button type="button" className="btn btn-quiet" onClick={onClose}>Закрыть</button>
      </header>
      <div className="preset-row">
        {(Object.keys(PRESETS) as (keyof typeof PRESETS)[]).map((key) => (
          <button
            key={key}
            type="button"
            className="btn preset"
            onClick={() => onChange({ ...PRESETS[key].theme })}
          >
            <span className="preset-swatch" style={{ background: PRESETS[key].theme.bg, borderColor: PRESETS[key].theme.fg }} />
            {PRESETS[key].name}
          </button>
        ))}
      </div>
      <div className="color-grid">
        {THEME_FIELDS.map(({ key, label }) => (
          <label key={key} className="color-field">
            <input
              type="color"
              value={theme[key]}
              onChange={(e) => onChange({ ...theme, [key]: e.target.value })}
            />
            <span>{label}</span>
            <code>{theme[key]}</code>
          </label>
        ))}
      </div>
    </section>
  )
}
