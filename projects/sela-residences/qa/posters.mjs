import { build } from 'vite'
import { chromium } from 'playwright'
import { writeFile } from 'node:fs/promises'
const result = await build({
  configFile: false,
  build: { write: false, lib: { entry: 'qa/render.ts', formats: ['es'] } },
})
const app = (Array.isArray(result) ? result[0] : result).output.find((f) => f.type === 'chunk')
const browser = await chromium.launch({
  executablePath: process.env.CHROME_BIN || undefined,
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--disable-accelerated-2d-canvas'],
})
try {
  const p = await browser.newPage()
  await p.addScriptTag({ content: app.code, type: 'module' })
  await p.waitForFunction(() => !!window.renderCut)
  for (const code of ['07A', '04B', '10A', 'exterior']) {
    for (const night of [false, true])
      for (const i of code === 'exterior' ? [0] : [-1, 0, 1, 2]) {
        const prefix = (i === -1 ? 'cut-' : '') + code + (i === -1 || code === 'exterior' ? '' : '-' + i)
        const file = 'public/images/' + prefix + '-' + (night ? 'night' : 'day') + '.webp'
        if (process.argv[2] && !prefix.startsWith(process.argv[2])) continue
        const data = await p.evaluate(
          ([code, night, i]) =>
            i === -1 ? window.renderCut(code, night) : window.renderView(code, night, i),
          [code, night, i],
        )
        await writeFile(file, Buffer.from(data, 'base64'))
        console.log(file)
      }
  }
} finally {
  await browser.close()
}
