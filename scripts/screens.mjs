import { chromium } from 'playwright'
const out = process.argv[2]
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const errors = []
async function shot(name, { url = 'http://localhost:5173/?demo=1', theme, view = '2D', w = 1440, h = 1500, before } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } })
  if (theme) await ctx.addInitScript((t) => localStorage.setItem('crazy-chess-theme-v1', t), JSON.stringify(theme))
  const page = await ctx.newPage()
  page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`))
  await page.goto(url, { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: view, exact: true }).click()
  await page.waitForTimeout(view === '3D' ? 2500 : 600)
  if (before) await before(page)
  await page.screenshot({ path: `${out}/${name}.png`, fullPage: true })
  await ctx.close()
}
await shot('light-2d')
await shot('light-3d', { view: '3D', h: 1100 })
await shot('dark-2d', { theme: { bg: '#000000', fg: '#ffffff', muted: '#8c8c8c', line: '#ffffff', boardLight: '#d6d6d6', boardDark: '#767676', pieceLight: '#ffffff', pieceDark: '#000000', accent: '#ffffff' } })
await shot('ttt', { h: 1100, before: async (p) => {
  await p.getByText('Крестики-нолики', { exact: true }).last().click()
  for (const cell of [5, 1, 9, 3]) await p.getByLabel(`Клетка ${cell}`).click()
} })
await shot('mobile', { w: 400, h: 1800 })
console.log(errors.length ? errors.join('\n') : 'no page errors')
await browser.close()
