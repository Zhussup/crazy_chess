import { chromium } from 'playwright'

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1440, height: 1250 } })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
await page.goto('http://localhost:5173/?demo=1', { waitUntil: 'networkidle' })
await page.waitForSelector('.board3d-host canvas')
await page.waitForTimeout(1500)
const canvas = page.locator('.board3d-host canvas')
const box = await canvas.boundingBox()
if (!box) throw new Error('нет canvas')
// Клик примерно в центр нижней трети — там белая пешка
await page.mouse.click(box.x + box.width * 0.5, box.y + box.height * 0.72)
await page.waitForTimeout(500)
const hint = (await page.locator('.hint-text').innerText()).trim()
console.log('hint after click:', hint)
console.log('selected ring visible:', await page.evaluate(() => {
  const host = document.querySelector('.board3d-host')
  return !!host && host.querySelectorAll('canvas').length === 1
}))
console.log('errors:', errors.length ? errors.join(' | ') : 'none')
await page.screenshot({ path: '/tmp/cc-3d-click.png' })
await browser.close()
