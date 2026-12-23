import { chromium } from 'playwright'

const browser = await chromium.launch()
const ctxA = await browser.newContext({ viewport: { width: 1280, height: 1000 } })
const ctxB = await browser.newContext({ viewport: { width: 1280, height: 1000 } })
const a = await ctxA.newPage()
const b = await ctxB.newPage()
const errors = []
for (const [name, page] of [['A', a], ['B', b]]) {
  page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`))
}
const log = (...x) => console.log(...x)

const BASE = process.env.BASE_URL || 'http://localhost:5173'
await a.goto(BASE + '/', { waitUntil: 'networkidle' })
await a.getByRole('button', { name: '2D', exact: true }).click()
await a.getByRole('button', { name: 'Создать комнату' }).click()
await a.waitForSelector('.room-code')
const code = (await a.locator('.room-code').innerText()).trim()
log('room code:', code)

await b.goto(BASE + '/', { waitUntil: 'networkidle' })
await b.getByRole('button', { name: '2D', exact: true }).click()
await b.getByPlaceholder('КОД').fill(code)
await b.getByRole('button', { name: 'Войти' }).click()
await b.waitForSelector('.room-code')
log('guest joined')

await a.waitForFunction(() => document.querySelector('.online-badge')?.textContent?.includes('соперник'))
await b.waitForFunction(() => document.querySelector('.online-badge')?.textContent?.includes('соперник'))
log('presence ok on both')

await a.waitForSelector('[data-square="e2"]')
// Гость не должен мочь ходить за белых
await b.locator('[data-square="e7"]').click()
await b.locator('[data-square="e5"]').click()
await b.waitForTimeout(400)
const guestHint = (await b.locator('.hint-text').innerText()).trim()
log('guest hint before own turn:', guestHint)
const e5OnHost = await a.evaluate(() => !!document.querySelector('[data-square="e5"] [data-piece]'))
if (e5OnHost) throw new Error('гость смог сходить за соперника!')
log('guest cannot move for white: ok')

await a.locator('[data-square="e2"]').click()
await a.locator('[data-square="e4"]').click()
await b.waitForFunction(() => !!document.querySelector('[data-square="e4"] [data-piece]'), null, { timeout: 8000 })
log('white move synced to B')

const guestHint2 = (await b.locator('.hint-text').innerText()).trim()
log('guest hint on own turn:', guestHint2)
await b.locator('[data-square="e7"]').click()
await b.locator('[data-square="e5"]').click()
await a.waitForFunction(() => !!document.querySelector('[data-square="e5"] [data-piece]'), null, { timeout: 8000 })
log('black move synced to A')

await a.waitForTimeout(400)
await a.screenshot({ path: '/tmp/online-a.png', fullPage: false })
await b.screenshot({ path: '/tmp/online-b.png', fullPage: false })
if (errors.length) log('page errors:', errors.join(' | '))
else log('no page errors')
await browser.close()
