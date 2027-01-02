import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
const url = process.env.BASE_URL || 'http://127.0.0.1:5182/'
const output = process.env.OUTPUT || 'qa-output'
await fs.mkdir(output, { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || undefined,
  args: [
    '--no-sandbox',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--disable-accelerated-2d-canvas',
  ],
})
console.log('Chromium', browser.version())
const sizes = [
  [1440, 900],
  [768, 1024],
  [390, 844],
  [320, 740],
]
const errors = []
async function test([width, height], fallback, reduced) {
  const name = width + (fallback ? '-fallback' : '') + (reduced ? '-reduced' : '')
  const p = await browser.newPage({
    viewport: { width, height },
    hasTouch: width <= 768,
    isMobile: width <= 768,
    deviceScaleFactor: 1,
    reducedMotion: reduced ? 'reduce' : 'no-preference',
  })
  p.setDefaultTimeout(45000)
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(0, 280))
  })
  if (fallback)
    await p.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (k, ...args) {
        return k.startsWith('webgl') ? null : original.call(this, k, ...args)
      }
    })
  const el = (selector) => p.locator(selector).first()
  const click = async (selector) => {
    const t = el(selector)
    await (width <= 768 ? t.tap() : t.click())
  }
  const query = (k) => new URL(p.url()).searchParams.get(k)
  const wait = async (n) => p.waitForTimeout(n)
  const snap = async (tag) => {
    await p.evaluate(() => document.fonts.ready)
    await p.screenshot({
      path: path.join(output, name + '-' + tag + '.jpg'),
      quality: 88,
      animations: 'disabled',
    })
  }
  const fit = async () => {
    const issues = await p.evaluate(() => {
      const failures = []
      if (
        document.documentElement.scrollWidth > innerWidth ||
        document.documentElement.scrollHeight > innerHeight
      )
        failures.push('document overflow')
      const h = document.querySelector('.hero').getBoundingClientRect()
      if (h.y !== 0 || h.height !== innerHeight) failures.push(['stage', h.y, h.height])
      for (const b of document.querySelectorAll('button,a,select')) {
        const r = b.getBoundingClientRect()
        if (
          !r.width ||
          !r.height ||
          getComputedStyle(b).visibility === 'hidden' ||
          b.closest('dialog,.spaces')
        )
          continue
        if (
          r.width < 43.9 ||
          r.height < 43.9 ||
          r.x < -0.6 ||
          r.right > innerWidth + 0.6 ||
          r.top < -0.6 ||
          r.bottom > innerHeight + 0.6
        )
          failures.push([b.className, b.innerText, r.width, r.height, r.x, r.y])
      }
      const plate = document.querySelector('.plate').getBoundingClientRect()
      const panel = document.querySelector('.panel')?.getBoundingClientRect()
      const dock = document.querySelector('.dock').getBoundingClientRect()
      if (panel && panel.bottom > dock.top && panel.right > dock.left) failures.push('obstructed dock')
      if (
        panel &&
        document.querySelector('.labels,.paper') &&
        panel.top < plate.bottom &&
        panel.right > plate.left
      )
        failures.push(['obstructed plan', panel.top, plate.bottom])
      return failures
    })
    assert.deepEqual(issues, [], name + ' ' + p.url() + ' ' + JSON.stringify(issues))
  }
  const idle = async (cls) => {
    await el('.hero.' + cls).waitFor()
    await p.waitForFunction((cls) => {
      const viewer = document.querySelector('.viewer')
      if (viewer?.dataset.render === 'fallback') return true
      if (viewer?.dataset.flight !== 'idle') return false
      const query = new URLSearchParams(location.search)
      const view = cls === 'blueprint' ? 'paper' : cls
      const position = ['Living room', 'Balcony', 'Bedroom'][Number(query.get('camera') || 0)]
      return (
        viewer.dataset.scene === [query.get('unit'), view, position, query.get('light') || 'day'].join('/')
      )
    }, cls)
    await p.evaluate(async () => {
      await Promise.allSettled(
        [...document.querySelectorAll('.panel,.intro')]
          .flatMap((el) => el.getAnimations())
          .map((a) => a.finished),
      )
    })
    await wait(80)
  }
  try {
    await p.goto(url)
    await p.waitForSelector('.viewer[data-render="' + (fallback ? 'fallback' : 'webgl') + '"]')
    await p.evaluate(() => document.querySelector('.daytime').decode())
    await fit()
    await snap('day')
    await click('.light button:last-child')
    await p.evaluate(() => document.querySelector('.nighttime').decode())
    await snap('night')
    await click('.light button:first-child')
    assert.equal(await p.locator('.pin').count(), 3)
    for (const code of ['07A', '04B', '10A']) {
      const floor = code.slice(0, 2)
      await click('.floors [aria-label^="Floor ' + floor + '"]')
      await idle('cut')
      assert.equal(query('unit'), code)
      assert.match(await el('.panel h2').innerText(), new RegExp(code))
      assert.equal(await p.locator('.region').count(), { '04B': 6, '07A': 7, '10A': 9 }[code])
      await fit()
      if (width > 768) await p.mouse.move(4, 160)
      if (code === '07A') await snap(code + '-cut')
      await click('.actions .action')
      await idle('inside')
      await fit()
      await click('.cameras button:nth-child(2)')
      assert.equal(query('camera'), '1')
      await idle('inside')
      await click('.light button:last-child')
      assert.equal(query('camera'), '1')
      assert.equal(query('light'), 'night')
      await click('.cameras button:nth-child(3)')
      assert.equal(query('camera'), '2')
      await idle('inside')
      await click('.cameras button:first-child')
      await idle('inside')
      if (code === '07A') await snap('living-night')
      await click('.actions .action')
      await idle('blueprint')
      await fit()
      if (code === '07A') await snap(code + '-plan')
      await click('[aria-label="Zoom in"]')
      assert.ok(await el('.drawing').evaluate((el) => el.scrollWidth > el.clientWidth))
      await click('[aria-label="Zoom out"]')
      await click('.room[aria-label="Kitchen"]')
      await click('.actions .secondary')
      await idle('cut')
      assert.equal(query('room'), 'kitchen')
      assert.equal(await el('.region[aria-label="Kitchen"]').getAttribute('aria-pressed'), 'true')
      await click('.region[aria-label="Living room"]')
      assert.equal(query('room'), 'living')
      if (code === '07A') await snap(code + '-night')
      await click('.actions .secondary')
      await idle('blueprint')
      assert.equal(await el('.room[aria-label="Living room"]').getAttribute('aria-pressed'), 'true')
      await click('.modes button:first-child')
      await idle('street')
      assert.equal(query('unit'), code)
      assert.equal(query('view'), 'building')
      assert.equal(query('light'), 'night')
      await click('.light button:first-child')
      console.log('PASS', name, code, 'cutaway, 3 cameras, light, zoom, room sync and return')
    }
    await click('.inquire')
    assert.equal(await el('dialog select').inputValue(), '10A')
    assert.match(await el('dialog .delivery').innerText(), /your email app/)
    assert.equal(await el('dialog form').evaluate((form) => form.checkValidity()), false)
    assert.match(await el('dialog button[type=submit]').innerText(), /Contact Avi Yansah/)
    await p.keyboard.press('Escape')
    await p.goto(url + '?unit=07A')
    await idle('cut')
    assert.equal(query('unit'), '07A')
    await click('.round')
    await idle('street')
    await click('#pin-04B')
    await p.waitForFunction(() => location.href.includes('unit=04B'))
    await p.evaluate(() => {
      for (const i of [2, 0, 2, 1]) document.querySelectorAll('.floors button')[i].click()
    })
    await idle('cut')
    assert.equal(query('unit'), '07A')
    // Dispatch both actions inside the approach window. A second Playwright
    // round trip on a busy GPU can land after the entire 860 ms transition.
    await p.evaluate(async () => {
      document.querySelector('.actions .action').click()
      await Promise.resolve()
      if (!document.querySelector('.hero.entering')) throw Error('Approach did not start')
      document.querySelector('.floors button:last-child').click()
    })
    await wait(940)
    await idle('cut')
    assert.equal(query('unit'), '10A')
    assert.equal(query('view'), null)
    if (reduced)
      assert.equal(
        await p.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior),
        'auto',
      )
    if (!fallback) {
      await el('canvas').evaluate((c) =>
        c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext(),
      )
      await p.waitForSelector('.viewer[data-render="fallback"]')
      await click('.modes button:nth-child(2)')
      await el('.cut-poster').waitFor()
    }
    await p.goto(url + '?unit=BAD')
    await el('.hero.street').waitFor()
    await p.waitForFunction(() => !location.search.includes('BAD'))
    console.log('PASS', name, 'inquiry, deep links, hotspots and rapid switching')
  } catch (e) {
    console.log('FAIL', name, p.url(), String(e).slice(0, 980))
    await snap('failure').catch(() => {})
    errors.push(name + ' ' + String(e).slice(0, 580))
  } finally {
    await p.close()
  }
}
try {
  const widths = (process.env.WIDTHS || '1440,768,390,320').split(',').map(Number)
  for (const size of sizes)
    if (widths.includes(size[0])) await test(size, !!process.env.NO_GL, !!process.env.REDUCE)
  if (errors.length) {
    console.error(errors)
    process.exitCode = 1
  }
} finally {
  await browser.close()
}
