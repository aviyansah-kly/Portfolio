import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
const url = process.env.BASE_URL || 'http://127.0.0.1:5182/'
const out = process.env.OUTPUT || 'qa-output'
await fs.mkdir(out, { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || undefined,
  args: ['--no-sandbox', '--disable-gpu'],
})
const errors = []
try {
  for (const [width, height] of [
    [1900, 954],
    [1440, 900],
    [768, 1024],
    [390, 844],
    [320, 740],
    [320, 568],
    [844, 390],
    [1024, 768],
    [1280, 720],
    [1366, 768],
    [667, 375],
    [1024, 1366],
    [810, 1080],
    [900, 600],
    [568, 320],
  ]) {
    const p = await browser.newPage({
      viewport: { width, height },
      hasTouch: width <= 768,
      reducedMotion: 'reduce',
      isMobile: width <= 768,
    })
    p.on('pageerror', (e) => errors.push([width, e.message]))
    p.setDefaultTimeout(18000)
    await p.addInitScript(() => {
      const orig = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (k, ...a) {
        return k.startsWith('webgl') ? null : orig.call(this, k, ...a)
      }
    })
    const el = (s) => p.locator(s).first()
    const press = async (s) => (width <= 768 ? el(s).tap() : el(s).click())
    const shot = async (tag) => {
      await p.evaluate(async () => {
        await document.fonts.ready
        await Promise.allSettled([...document.images].map((i) => i.decode()))
      })
      await p.screenshot({
        path: out + '/' + width + 'x' + height + '-' + tag + '.jpg',
        quality: 93,
        animations: 'disabled',
      })
    }
    try {
      await p.goto(url + '?unit=04B&view=building')
      await el('#pin-04B').waitFor()
      await shot('building')
      assert.equal(await el('.target.highlighted').locator('polygon').count(), 2)
      assert.equal(await p.locator('.credit').count(), 0)
      const ui = await p.evaluate(() => {
        const rect = (s) => document.querySelector(s).getBoundingClientRect()
        const block = rect('.intro')
        const hit = []
        for (const b of document.querySelectorAll('.pin')) {
          const r = b.getBoundingClientRect(),
            x = r.x + r.width / 2,
            y = r.y + r.height / 2
          if (document.elementFromPoint(x, y)?.closest('button') !== b) hit.push(b.id)
          const polygons = b.parentNode.querySelectorAll('polygon')
          if (
            ![...polygons].some((poly) =>
              poly.isPointInFill(new DOMPoint(x, y).matrixTransform(poly.getScreenCTM().inverse())),
            )
          )
            hit.push(b.id + ' outside')
        }
        return { hit, bottom: block.bottom, center: Math.round(block.top + block.height / 2) }
      })
      console.log(width, height, ui)
      assert.deepEqual(ui.hit, [])
      if (width > 900 && width > height) assert.ok(Math.abs(ui.center - height / 2) < 4)
      if (width === 1900 || width === 390) {
        for (const id of ['07A', '10A', '04B']) {
          await el('#pin-' + id).focus()
          if (width > 900) await el('#pin-' + id).hover()
          await shot(id)
        }
        await press('.light button:last-child')
        await shot('night')
      }
      await press('.design-link')
      await shot('design')
      await press('button[aria-label="Next image"]')
      assert.equal(await el('.samples [aria-pressed=true]').getAttribute('aria-label'), 'Living room')
      await p.keyboard.press('ArrowRight')
      assert.equal(await el('.samples [aria-pressed=true]').getAttribute('aria-label'), 'Bedroom')
      if (width === 1440 || width === 390) await shot('bedroom')
      await press('.study-actions .primary')
      await el('.hero.inside').waitFor()
      await p.waitForFunction(() => location.search.includes('camera=2'))
      await press('.design-link')
      assert.equal(await el('.samples [aria-pressed=true]').getAttribute('aria-label'), 'Bedroom')
      await press('.project-link')
      await shot('form')
      assert.equal(await el('dialog select').inputValue(), '04B')
      const metrics = await p.evaluate(() => {
        const dialog = document.querySelector('dialog'),
          select = dialog.querySelector('select')
        const btn = dialog.querySelector('[type=submit]')
        const s = select.getBoundingClientRect()
        const a = dialog.querySelector('.select-wrap svg').getBoundingClientRect()
        return {
          horizontal: dialog.scrollWidth - dialog.clientWidth,
          inset: s.right - a.right,
          delta: (s.top + s.bottom - a.top - a.bottom) / 2,
          visible: btn.getBoundingClientRect().bottom <= innerHeight,
        }
      })
      console.log(width, 'form', metrics)
      assert.ok(
        metrics.visible && metrics.horizontal < 1 && metrics.inset >= 14 && Math.abs(metrics.delta) < 1,
      )
      assert.ok(!(await el('form').evaluate((f) => f.checkValidity())))
      await el('[name=name]').fill('Example Guest')
      await el('[type=email]').fill('guest@example.com')
      await el('textarea').fill('Courtyard & terraces + homes?')
      await el('dialog select').selectOption('07A')
      assert.ok(await el('form').evaluate((f) => f.checkValidity()))
      if (width === 1440 || width === 390) {
        // Capture the OS handoff in headless Chromium. No email client or SMTP connection.
        const cdp = await p.context().newCDPSession(p)
        await cdp.send('Page.enable')
        let draft
        cdp.on('Page.frameRequestedNavigation', (e) => {
          if (e.url.startsWith('mailto:')) draft = new URL(e.url)
        })
        await press('dialog [type=submit]')
        await p.waitForTimeout(160)
        assert.equal(draft?.pathname, 'aviyansah@gmail.com')
        const body = draft.searchParams.get('body')
        assert.ok(draft.searchParams.get('subject').includes('07A'))
        for (const t of ['Floor 07', 'Example Guest', 'guest@example.com', 'Courtyard & terraces + homes?'])
          assert.ok(body.includes(t))
      }
      await p.keyboard.press('Escape')
      await p.locator('dialog').waitFor({ state: 'detached' })
      console.log('PASS', width, height, 'markers, gallery, direct visit, and project enquiry')
    } catch (e) {
      console.log('FAIL', width, String(e).slice(0, 490))
      errors.push([width, String(e).slice(0, 260)])
    } finally {
      await p.close()
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
