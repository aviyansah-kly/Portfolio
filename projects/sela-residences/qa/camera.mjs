import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
const base = process.env.BASE_URL || 'http://127.0.0.1:5182/'
const output = process.env.OUTPUT || 'qa-output'
await mkdir(output, { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || undefined,
  args: [
    '--no-sandbox',
    '--enable-unsafe-swiftshader',
    '--use-angle=swiftshader',
    '--disable-accelerated-2d-canvas',
  ],
})
const widths = (process.env.WIDTHS || '1440,768,390,320').split(',').map(Number)
try {
  for (const [width, height] of [
    [1440, 900],
    [768, 1024],
    [390, 844],
    [320, 740],
    [844, 390],
  ]) {
    if (!widths.includes(width)) continue
    const phone = width < 1000
    const p = await browser.newPage({
      viewport: { width, height },
      isMobile: phone,
      hasTouch: phone,
      reducedMotion: 'reduce',
    })
    p.setDefaultTimeout(40000)
    const client = await p.context().newCDPSession(p)
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 160))
    })
    const scene = async (key) =>
      p.waitForFunction((key) => document.querySelector('.viewer')?.dataset.scene === key, key)
    const click = async (sel) => (phone ? p.locator(sel).first().tap() : p.locator(sel).first().click())
    const snap = async (name) => {
      if (![1440, 390].includes(width)) return
      await p.mouse.move(4, 148)
      await p.screenshot({
        path: output + '/' + width + '-' + name + '.jpg',
        quality: 94,
        animations: 'disabled',
      })
    }
    async function fit() {
      const issues = await p.evaluate(() => {
        const rect = (s) => document.querySelector(s).getBoundingClientRect()
        const panel = rect('.panel'),
          control = rect('.perspective'),
          dock = rect('.dock')
        const overlaps = (a, b) =>
          a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
        const bad = []
        if (overlaps(panel, control) || overlaps(dock, control)) bad.push('occluded camera')
        for (const el of document.querySelectorAll(
          '.perspective button,.modes button,.dock button,.cameras button',
        )) {
          const r = el.getBoundingClientRect()
          if (
            r.width < 43.95 ||
            r.height < 43.95 ||
            r.x < 0 ||
            r.right > innerWidth ||
            r.bottom > innerHeight
          )
            bad.push([el.innerText, r.width, r.height, r.x, r.y])
        }
        for (const el of document.querySelectorAll('.modes,.floors,.light,.cameras')) {
          const active = el.querySelector('[aria-pressed=true]')
          const slider = getComputedStyle(el, '::after')
          if (
            !active ||
            Math.abs(parseFloat(slider.width) - active.offsetWidth) > 1 ||
            slider.opacity !== '1'
          )
            bad.push('selector ' + el.className)
        }
        return bad
      })
      assert.deepEqual(issues, [], width + ' ' + JSON.stringify(issues))
    }
    async function drag() {
      const x = width * 0.55,
        y = height * 0.39
      if (!phone) {
        await p.mouse.move(x, y)
        await p.mouse.down()
        await p.mouse.move(x + width * 0.19, y - 15, { steps: 4 })
        await p.mouse.up()
      } else {
        const send = (type, px) =>
          client.send('Input.dispatchTouchEvent', { type, touchPoints: px ? [{ x: px, y }] : [] })
        await send('touchStart', x)
        for (let i = 1; i < 5; i++) await send('touchMove', x + width * 0.055 * i)
        await send('touchEnd')
      }
      await p.waitForTimeout(260)
    }
    try {
      await p.goto(base + '?unit=07A')
      await scene('07A/cut/Living room/day')
      await p.evaluate(() => document.fonts.ready)
      await fit()
      const living = p.locator('.region[aria-label="Living room"]')
      const before = await living.boundingBox()
      await drag()
      const after = await living.boundingBox()
      assert.ok(Math.abs(before.x - after.x) + Math.abs(before.y - after.y) > 4, 'Cutaway rotates')
      await click('.region[aria-label="Kitchen"]')
      assert.equal(await p.locator('.region[aria-label="Kitchen"]').getAttribute('aria-pressed'), 'true')
      await click('[aria-label="Show top view"]')
      await p.locator('[aria-label="Show angled view"]').waitFor()
      await click('[aria-label="Show angled view"]')
      await p.locator('[aria-label="Show top view"]').waitFor()
      await click('.actions .action')
      await scene('07A/inside/Living room/day')
      await fit()
      await snap('lounge')
      await drag()
      await p.locator('[aria-label="Reset camera"]').waitFor()
      await click('[aria-label="Night"]')
      await scene('07A/inside/Living room/night')
      assert.ok(await p.locator('[aria-label="Reset camera"]').count())
      await click('[aria-label="Reset camera"]')
      await p.keyboard.press('ArrowRight')
      await p.locator('[aria-label="Reset camera"]').waitFor()
      await click('.cameras button:nth-child(2)')
      await scene('07A/inside/Balcony/night')
      await p.locator('button[aria-label="Look around"]').waitFor()
      await snap('balcony-night')
      await click('[aria-label="Day"]')
      await scene('07A/inside/Balcony/day')
      await snap('balcony')
      await click('.cameras button:last-child')
      await scene('07A/inside/Bedroom/day')
      await snap('bedroom')
      await click('.modes button:nth-child(2)')
      await scene('07A/cut/Bedroom/day')
      await p.evaluate(async () => {
        document.querySelector('.actions .action').click()
        await Promise.resolve()
        if (!document.querySelector('.hero.entering')) throw Error('Missing approach')
        for (const i of [0, 1, 0, 2]) document.querySelectorAll('.floors button')[i].click()
      })
      await scene('10A/cut/Living room/day')
      await p.waitForTimeout(960)
      assert.equal(new URL(p.url()).searchParams.get('view'), null)
      assert.equal(new URL(p.url()).searchParams.get('unit'), '10A')
      await fit()
      assert.deepEqual(errors, [])
      console.log(
        'PASS',
        width,
        'drag, projection, selection, angles, camera reset, glass navigation and interrupted approach',
      )
    } catch (e) {
      await snap('camera-failure').catch(() => {})
      console.log('FAIL', width, String(e).slice(0, 700), errors)
      process.exitCode = 1
    } finally {
      await p.close()
    }
  }
} finally {
  await browser.close()
}
