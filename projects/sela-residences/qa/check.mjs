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
    const problems = await p.evaluate(() => {
      const issues = []
      if (document.documentElement.scrollWidth > window.innerWidth + 1) issues.push('page overflow')
      for (const btn of document.querySelectorAll('button,a,select')) {
        const r = btn.getBoundingClientRect()
        if (!r.width || !r.height) continue
        if (r.width < 43.9 || r.height < 43.9 || r.left < -0.6 || r.right > innerWidth + 0.6)
          issues.push([btn.id || btn.innerText, r.x, r.width, r.height])
      }
      return issues
    })
    assert.deepEqual(problems, [], name + ' ' + p.url() + ' ' + JSON.stringify(problems))
  }
  const checkMode = async (mode) => {
    await p.waitForFunction((v) => new URL(location.href).searchParams.get('view') === v, mode)
  }
  try {
    await p.goto(url)
    await el('h1').waitFor()
    await p.evaluate(() => document.querySelector('.daytime').decode())
    await snap('day')
    await fit()
    await click('.hero .light button:last-child')
    await p.evaluate(() => document.querySelector('.nighttime').decode())
    await snap('night')
    await click('.hero .light button:first-child')
    await click('.hero-copy a')
    await p.waitForSelector('.viewer[data-render="' + (fallback ? 'fallback' : 'webgl') + '"]')
    await wait(reduced ? 150 : 1100)
    await snap('exterior')
    await fit()
    assert.equal(await p.locator('.pin').count(), 3)
    for (const code of ['07A', '04B', '10A']) {
      const floor = code.slice(0, 2)
      await click('.floors [aria-label^="Floor ' + floor + '"]')
      await wait(reduced ? 180 : 850)
      assert.equal(query('unit'), code)
      assert.ok((await el('.panel-title h2').innerText()).includes(code))
      await fit()
      await snap(code + '-selected')
      await click('.actions button.primary')
      await checkMode('inside')
      await wait(550)
      await fit()
      await snap(code + '-living')
      await click('.cameras button:nth-child(2)')
      assert.equal(query('camera'), '1')
      await click('.stage .light button:last-child')
      assert.equal(query('light'), 'night')
      assert.equal(query('camera'), '1')
      await click('.cameras button:nth-child(3)')
      assert.equal(query('camera'), '2')
      await click('.cameras button:first-child')
      await wait(280)
      if (code === '07A') await snap('living-night')
      await click('.actions button.primary')
      await checkMode('plan')
      await fit()
      assert.equal(await p.locator('.room').count(), { '04B': 6, '07A': 7, '10A': 9 }[code])
      await snap(code + '-plan')
      await click('[aria-label="Zoom in"]')
      assert.ok(await el('.drawing').evaluate((el) => el.scrollWidth > el.clientWidth))
      await click('[aria-label="Zoom out"]')
      await click('.room[aria-label="Kitchen"]')
      await click('.switch button:last-child')
      assert.equal(query('room'), 'kitchen')
      assert.equal(query('cut'), '1')
      if (fallback) {
        await el('.cut-poster').waitFor()
        await wait(230)
        await snap(code + '-cut')
      }
      if (!fallback) {
        await el('.realtime canvas').waitFor()
        await wait(750)
        await snap(code + '-cut')
        const canvas = el('.realtime canvas')
        const box = await canvas.boundingBox()
        await canvas.click({ position: { x: box.width * 0.43, y: box.height * 0.56 } })
        await p.waitForFunction(() => new URL(location.href).searchParams.get('room') === 'living', null, {
          timeout: 5700,
        })
      } else await click('.room[aria-label="Living room"]')
      await click('.switch button:first-child')
      assert.equal(await el('.room[aria-label="Living room"]').getAttribute('aria-pressed'), 'true')
      await click('.panel .flat')
      await checkMode(null)
      assert.equal(query('unit'), code)
      assert.equal(query('light'), 'night')
      await wait(400)
      await click('.stage .light button:first-child')
      console.log('PASS', name, code)
    }
    await click('.end button')
    assert.equal(await el('dialog select').inputValue(), '10A')
    assert.match(await el('dialog p').innerText(), /Nothing is sent/)
    await snap('inquiry')
    await p.keyboard.press('Escape')
    await p.goto(url + '?unit=07A')
    await el('.compact').waitFor()
    assert.equal(await el('.floors [aria-pressed=true]').innerText(), 'Floor 07')
    await p.waitForSelector('.viewer[data-render="' + (fallback ? 'fallback' : 'webgl') + '"]')
    await wait(500)
    await click('#pin-04B')
    assert.equal(query('unit'), '04B')
    await p.evaluate(() => {
      for (const i of [2, 0, 2, 1]) document.querySelectorAll('.floors button')[i].click()
    })
    await wait(180)
    assert.equal(query('unit'), '07A')
    await p.evaluate(() => {
      document.querySelector('.actions button').click()
    })
    await wait(45)
    await p.evaluate(() => document.querySelector('.compact button:last-child')?.click())
    await wait(910)
    if (!reduced) {
      assert.equal(query('unit'), '10A')
      assert.equal(query('view'), null)
    }
    await p.goto(url + '?unit=07A&view=inside&light=night')
    await el('[aria-label="Switch residence"]').selectOption('04B')
    await checkMode('inside')
    assert.equal(query('unit'), '04B')
    assert.equal(query('light'), 'night')
    await click('[aria-label="Plan view"]')
    await checkMode('plan')
    await el('[aria-label="Switch residence"]').selectOption('10A')
    assert.equal(query('unit'), '10A')
    assert.equal(query('view'), 'plan')
    assert.equal(await p.locator('.room').count(), 9)
    await click('[aria-label="Interior view"]')
    await checkMode('inside')
    await click('[aria-label="Building view"]')
    await checkMode(null)
    assert.equal(query('unit'), '10A')
    await click('.enter-scene')
    await checkMode('inside')
    await fit()
    await p.goto(url + '?unit=BAD')
    await el('.floors:not(.compact)').waitFor()
    assert.equal(query('unit'), null)
    if (reduced)
      assert.equal(
        await p.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior),
        'auto',
      )
    console.log('PASS', name, 'inquiry, deep links, rapid inputs')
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
