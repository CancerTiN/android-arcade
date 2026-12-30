// Run from games/bellford. Timings measure browser-side render submission.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'

execFileSync(process.execPath, ['build.mjs', '--playtest', '--perf'])
const out = resolve('../../out/bellford/perf')
const bundled = process.argv.includes('--chromium') || existsSync(chromium.executablePath())
const browser = await chromium.launch({
  channel: bundled ? undefined : 'chrome',
  args: ['--enable-gpu', '--use-angle=metal'],
})
const page = await browser.newPage({
  viewport: { width: 844, height: 390 },
  isMobile: true, hasTouch: true, deviceScaleFactor: 3, offline: true,
})
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => {
  if (m.type() === 'error' || /INVALID_OPERATION|INVALID_VALUE|OUT_OF_MEMORY/.test(m.text())) errors.push(m.text())
})
const tap = (action) => page.locator('[data-action="' + action + '"]:visible').first().tap()
const snap = (name) => page.screenshot({ path: out + '/' + name + '.png', scale: 'css' })

async function checkViewport(width, height) {
  await page.setViewportSize({ width, height })
  await page.waitForFunction(([w, h]) => playtest.view.w === w && playtest.view.ht === h, [width, height])
  for (const classic of [true, false]) {
    const result = await page.evaluate((classic) => {
      const { view: v, game: g } = playtest
      v.classic = classic
      for (const zoom of [0.71, 1.27, 1]) {
        v.zoom = zoom
        v.title = true
        v.draw(1 / 60, false)
        const [x, y] = v.project(g.p)
        if (Math.abs(x / v.w - 0.5) > 0.01 || Math.abs(y / v.ht - 0.55) > 0.01) return '玩家偏离中心'
        for (const el of document.querySelectorAll('#hud button, #pad, #banner')) {
          const r = el.getBoundingClientRect()
          if (r.width && r.height && r.right > x - 22 && r.left < x + 22 &&
            r.top < y + 18 && r.bottom > y - 2 * v.unit) return '遮挡玩家 ' + (el.id || el.dataset.action)
        }
        for (const n of [g.p, ...g.npcs]) {
          const q = v.ground(...v.project(n))
          if (Math.hypot(q.x - n.x, q.z - n.z) > 1e-6) return '点击地面错位'
        }
        const npc = v.hits.find(([n, a, b]) => n.kind === 'villager' && a > 0 && a < v.w && b > 0 && b < v.ht)
        if (!npc || v.pick(npc[1], npc[2]) !== npc[0]) return '点选村民错位'
      }
      return v.unit
    }, classic)
    assert.ok(result >= 17, String(result))
    await snap(width + (classic ? '-classic' : '-near'))
  }
}

// Pause simulation. Move the same camera along the village road in each
// profile. Count both the shadow and colour passes (Three resets in between).
async function road() {
  const { game: g, view: v } = playtest
  const info = v.renderer.info
  const saved = { x: g.p.x, z: g.p.z, angle: g.p.angle, moving: g.p.moving }
  const calls = [], triangles = [], submit = []
  const mean = (series) => +(series.reduce((a, b) => a + b) / series.length).toFixed(2)
  v.classic = true
  v.title = true
  Object.assign(g.p, { x: -36, z: 16, angle: Math.PI / 2, moving: true })
  info.autoReset = false
  try {
    for (let i = -15; i < 240; i++) {
      await new Promise(requestAnimationFrame)
      if (i >= 0) g.p.x = -36 + i * 0.112
      info.reset()
      const start = performance.now()
      v.draw(1 / 60, false)
      if (i >= 0) {
        submit.push(performance.now() - start)
        calls.push(info.render.calls)
        triangles.push(info.render.triangles)
      }
    }
    return {
      quality: v.quality,
      dpr: v.renderer.getPixelRatio(),
      shadow: v.sun.shadow.map?.width ?? 0,
      meanCalls: mean(calls),
      meanTriangles: mean(triangles),
      meanSubmitMs: mean(submit),
      glError: v.renderer.getContext().getError(),
    }
  } finally {
    info.autoReset = true
    Object.assign(g.p, saved)
    v.title = true
    v.draw(0, false)
  }
}

async function restore(quality) {
  await tap('close')
  const extension = await page.evaluateHandle(() => {
    const { view: v } = playtest
    const ext = v.renderer.getContext().getExtension('WEBGL_lose_context')
    if (!ext) throw new Error('当前浏览器不支持模拟 WebGL 中断')
    return ext
  })
  await extension.evaluate((ext) => ext.loseContext())
  await page.waitForFunction(() => playtest.view.contextLost && playtest.panel === 'pause')
  await extension.evaluate((ext) => ext.restoreContext())
  await extension.dispose()
  await page.waitForFunction(() => !playtest.view.contextLost)
  const restored = await page.evaluate(() => {
    const { view: v, game: g } = playtest
    // Changing scenes after recovery must not delete buffers in the old context.
    v.attach(g)
    v.draw(1 / 60, false)
    return [v.quality, v.renderer.getContext().getError(), v.renderer.info.render.calls > 0, g.p.name]
  })
  assert.deepEqual(restored, [quality, 0, true, '归舟'])
}

try {
  await page.goto(pathToFileURL(out + '/view.html').href)
  await page.waitForFunction(() => window.playtest?.view.mobile)
  assert.equal(await page.evaluate(() => playtest.view.quality), 'medium')
  await tap('new')
  await page.fill('#heroName', '归舟')
  await tap('begin')
  await page.locator('#banner').waitFor({ state: 'hidden' })
  for (const [w, h] of [[640, 320], [1024, 768], [844, 390]]) await checkViewport(w, h)
  await tap('pause')
  const results = []
  for (const quality of ['low', 'medium', 'high']) {
    await tap('quality-' + quality)
    const result = await page.evaluate(road)
    assert.equal(result.quality, quality)
    assert.equal(result.glError, 0)
    results.push(result)
    await restore(quality)
  }
  const [low, medium, high] = results
  assert.ok(low.dpr < medium.dpr && medium.dpr < high.dpr)
  assert.ok(!low.shadow && medium.shadow > 0 && medium.shadow < high.shadow)
  assert.ok(medium.meanCalls < high.meanCalls && medium.meanTriangles < high.meanTriangles)
  await tap('close')
  await snap('restored')
  await page.reload()
  await page.waitForFunction(() => !!window.playtest)
  assert.equal(await page.evaluate(() => playtest.view.quality), 'high')
  assert.deepEqual(errors, [])
  console.table(results)
  await writeFile(out + '/metrics.json', JSON.stringify(results, null, 2) + '\n')
  console.log('视野、点选、三档画质、WebGL 恢复与画质记忆通过')
} finally {
  await browser.close()
}
