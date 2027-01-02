import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || undefined,
  args: [
    '--no-sandbox',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--disable-accelerated-2d-canvas',
  ],
})
const base = process.env.BASE_URL || 'http://127.0.0.1:5182/'
try {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
    [768, 1024],
    [320, 650],
    [844, 390],
  ]) {
    const mobile = width !== 1440
    const p = await browser.newPage({
      viewport: { width, height },
      isMobile: mobile,
      hasTouch: mobile,
      reducedMotion: 'reduce',
    })
    p.setDefaultTimeout(6600)
    await p.addInitScript(() => {
      const f = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (k, ...a) {
        return k.startsWith('webgl') ? null : f.call(this, k, ...a)
      }
    })
    const errors = []
    p.on('pageerror', (e) => errors.push(String(e)))
    const client = mobile ? await p.context().newCDPSession(p) : null
    try {
      await p.goto(base)
      await p.waitForSelector('.hero.street')
      const fit = async () => {
        const info = await p.evaluate(() => {
          const port = document.querySelector('main')
          return [
            scrollY,
            document.documentElement.scrollHeight,
            document.documentElement.scrollWidth,
            port.clientHeight,
            port.scrollHeight,
            port.scrollTop,
            document.querySelector('.hero').getBoundingClientRect().y,
          ]
        })
        assert.deepEqual(info.slice(0, 5), [0, height, width, height, height])
        assert.equal(info[6], 0)
      }
      const step = async (cls) => {
        await p.locator('.hero.' + cls).waitFor()
        await p.waitForTimeout(450)
        await fit()
      }
      async function direction(dir) {
        const x = Math.round(width * 0.54),
          y = Math.round(height * 0.48)
        if (!mobile) {
          await p.mouse.move(x, y)
          await p.mouse.wheel(0, dir * 620)
          return
        }
        await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
        for (const n of [1, 2, 3])
          await client.send('Input.dispatchTouchEvent', {
            type: 'touchMove',
            touchPoints: [{ x, y: y - dir * n * 54 }],
          })
        await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      }
      await fit()
      for (const c of ['cut', 'inside', 'blueprint']) {
        await direction(1)
        await step(c)
      }
      await direction(-1)
      await step('inside')
      await p.locator('main').focus()
      await p.keyboard.press('PageUp')
      await step('cut')
      await p.keyboard.press('PageUp')
      await step('street')
      await p.locator('#pin-10A').click()
      await step('cut')
      await p.locator('.inquire').click()
      assert.equal(await p.locator('dialog select').inputValue(), '10A')
      await p.keyboard.press('Escape')
      await p.locator('.design-link').click()
      await p.locator('.design-dialog .project-link').click()
      assert.equal(await p.locator('dialog select').inputValue(), '10A')
      await p.keyboard.press('Escape')
      assert.deepEqual(errors, [])
      console.log('PASS', width, height, 'scroll / swipe, keyboard, design and inquiry')
    } catch (e) {
      console.error(
        'FAIL',
        width,
        String(e).slice(0, 460),
        await p.evaluate(() => [
          document.querySelector('.hero')?.className,
          document.querySelector('main')?.scrollTop,
        ]),
      )
      process.exitCode = 1
    } finally {
      await p.close()
    }
  }
} finally {
  await browser.close()
}
