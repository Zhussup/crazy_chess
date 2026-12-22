import { chromium } from 'playwright'

const browser = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
const page = await browser.newPage({ viewport: { width: 1440, height: 1250 } })
page.on('console', (m) => {
  if (m.type() === 'error' || m.type() === 'warning') console.log('console:', m.type(), m.text())
})
page.on('pageerror', (e) => console.log('pageerror:', e.message))
await page.goto('http://localhost:5173/?demo=1', { waitUntil: 'networkidle' })
await page.waitForTimeout(2500)
console.log('canvas count:', await page.locator('canvas').count())
console.log('3d host:', await page.locator('.board3d-host').count())
console.log('fallback:', await page.locator('.board3d-failed').count())
await page.screenshot({ path: '/tmp/cc-playwright.png' })
await browser.close()
