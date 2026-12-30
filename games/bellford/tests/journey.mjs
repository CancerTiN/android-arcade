// Use the same adventure route with desktop or touch input. Read QA state only for assertions and navigation.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'

execFileSync(process.execPath, ['build.mjs', '--playtest'])
const touch = process.argv.includes('--touch')
const out = resolve('../../out/bellford', touch ? 'touch' : '.')
await mkdir(out, { recursive: true })
const browser = await chromium.launch({
  channel: process.argv.includes('--chromium') || (touch && existsSync(chromium.executablePath())) ? undefined : 'chrome',
  args: ['--enable-gpu', '--use-angle=metal'],
})
const page = await browser.newPage(touch
  ? { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, offline: true }
  : { viewport: { width: 1392, height: 840 } })
const cdp = touch && await page.context().newCDPSession(page)
page.setDefaultTimeout(10000)
const errors = []
page.on('pageerror', (err) => {
  console.error(err)
  errors.push(err.message)
})
const snap = async (name) => page.screenshot({ path: out + '/' + name + '.jpg', quality: 92 })
const click = (id) => {
  const button = page.locator('[data-action="' + id + '"]:visible').first()
  return touch ? button.tap() : button.click()
}
const key = async (id) => {
  if (!touch) return page.keyboard.press(id)
  const dialog = await page.locator('#popup').isVisible()
  if (dialog && (id === 'Escape' || id === 'b')) return click('close')
  return click({
    Escape: 'pause', j: 'journal', m: 'map', b: 'bag', k: 'book',
    r: 'potion', q: 'bloom', e: 'interact', 1: 'cast-0', 3: 'cast-2',
  }[id])
}
const point = (x,y) => touch ? page.touchscreen.tap(x,y) : page.mouse.click(x,y)
const attack = async (on) => {
  if (!touch) return on ? page.keyboard.down('Space') : page.keyboard.up('Space')
  const assist = page.locator('#assist')
  if (await assist.getAttribute('aria-pressed') !== String(on)) await assist.tap()
}
async function walkSouth() {
  if (touch) {
    const rect = await page.locator('#pad').boundingBox()
    const x = rect.x + rect.width / 2, y = rect.y + rect.height / 2
    for (const [type, dy] of [['touchStart', 0], ['touchMove', 50]]) {
      await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [{ x, y:y+dy, id:1 }] })
    }
  } else await page.keyboard.down('s')
  await wait(() => playtest.game.p.z > 20)
  if (touch) await cdp.send('Input.dispatchTouchEvent', { type:'touchEnd', touchPoints: [] })
  else await page.keyboard.up('s')
}
const wait = (fn, timeout = 28000) => page.waitForFunction(fn, null, { timeout })
const summary = async (label) =>
  console.log(
    label,
    await page.evaluate(() => {
      const { game: g, panel } = window.playtest,
        p = g.p
      return [
        Math.floor(p.time),
        panel,
        p.x.toFixed(1),
        p.z.toFixed(1),
        'HP ' + Math.round(p.hp),
        'Lv ' + p.level,
        'Kills ' + p.kills,
        'ore ' + p.ore,
        'wind ' + p.wind,
        'fox ' + p.fox,
        'rock ' + p.rock,
        'bell ' + p.bell,
        'victory ' + p.victory,
        'clear ' + p.clear,
      ].join(' ')
    }),
  )
async function guide() {
  await key('j')
  await click('guide')
}
async function fightUntil(condition) {
  await attack(true)
  const start = Date.now()
  try {
    while (!(await page.evaluate(condition))) {
      const state = await page.evaluate(() => [playtest.panel, playtest.game.p.hp, playtest.game.cd.bloom])
      if (state[0] || Date.now() - start > 50000) throw Error('Fight stopped: ' + state)
      if (state[1] < 108) await key('r')
      if (!state[2]) await key('q')
      const rune = await page.evaluate(() => {
        const { view, game } = playtest
        return game.seal &&
          !game.path.length &&
          Math.hypot(game.seal.x - game.p.x, game.seal.z - game.p.z) > 1.6
          ? view.project(game.seal)
          : null
      })
      if (rune) {
        await snap('resonance')
        if (touch) await click('resonate')
        else await point(...rune)
      }
      await page.waitForTimeout(300)
    }
  } finally {
    await attack(false)
  }
}
const atRest = () => !playtest.game.path.length
const nearElder = () => playtest.panel === 'elder'
try {
  await page.goto(pathToFileURL(resolve('../../out/bellford/test.html')).href)
  await wait(() => !!window.playtest)
  await snap('title')
  await click('new')
  await page.fill('#heroName', '山岚')
  await click('start-1')
  await click('begin')
  await page.waitForTimeout(2600)
  await snap('village')
  await key('m')
  await snap('atlas')
  const rect = await page.locator('#atlas').boundingBox()
  await point(rect.x + (rect.width * 55) / 104, rect.y + (rect.height * 56) / 80)
  await wait(() => playtest.game.p.x > -4)
  await snap('field')
  await fightUntil(() => playtest.game.p.wind === 3)
  await summary('meadow')
  await wait(atRest)
  await walkSouth()
  await key('e')
  await wait(() => playtest.game.p.chests.length === 1)
  await key('b')
  await click('wear-0')
  await key('b')
  await guide()
  await wait(() => playtest.game.p.z < 0)
  await attack(true)
  await page.waitForTimeout(1200)
  await snap('woods')
  await attack(false)
  await fightUntil(() => playtest.game.p.lamps.length >= 1)
  await snap('lamp')
  await guide()
  await fightUntil(() => playtest.game.p.lamps.length === 2)
  await guide()
  await fightUntil(() => playtest.game.p.fox)
  await summary('woods')
  await guide()
  await wait(() => playtest.game.p.x < -17)
  await snap('mine')
  await fightUntil(() => playtest.game.wave === 1)
  await snap('cart')
  await fightUntil(() => playtest.game.p.cart)
  await guide()
  await fightUntil(() => playtest.game.p.rock)
  await summary('mine')
  await guide()
  await wait(nearElder)
  await click('elder')
  await wait(() => playtest.game.p.bell)
  await key('b')
  await click('guide-smith')
  await wait(() => playtest.panel === 'smith')
  await click('forge-staff')
  await click('forge-coat')
  await snap('forge')
  await key('Escape')
  await summary('forge')
  await wait(() => !playtest.game.combat && playtest.game.p.level >= 10)
  await key('k')
  await click('job-mage')
  await snap('mage-book')
  await click('passives')
  await click('more-2')
  await click('more-3')
  await snap('passives')
  await click('apply-points')
  await wait(() => playtest.game.p.talents[2] === 1)
  await click('dec-4')
  await click('inc-3')
  await click('transfer')
  await wait(() => !playtest.panel && playtest.game.p.job === 'mage')
  await key('j')
  await click('guide-home')
  await wait(() => playtest.panel === 'home')
  await click('repair')
  await click('rest')
  await key('Escape')
  await wait(() => playtest.game.p.house)
  await page.waitForTimeout(600)
  await snap('home')
  await key('Escape')
  await click('save')
  const [dl] = await Promise.all([page.waitForEvent('download'), click('export')])
  await dl.saveAs(out + '/test-save.json')
  await page.reload()
  await click('continue')
  await wait(
    () =>
      playtest.game.p.name === '山岚' &&
      playtest.game.p.job === 'mage' &&
      playtest.game.p.builds.mage[3] === 12 &&
      playtest.game.p.talents[3] === 1 &&
      playtest.game.p.house &&
      playtest.game.p.bell &&
      playtest.game.p.staff === 1 &&
      playtest.game.p.coat === 1,
  )
  await summary('reload')
  await guide()
  await attack(true)
  await wait(() => playtest.game.p.x > 23)
  await attack(false)
  await wait(() => playtest.game.bossActive)
  await snap('guardian')
  await key('1')
  await wait(() => playtest.game.p.mastery.ice >= 1)
  await page.waitForTimeout(370)
  await key('3')
  await wait(() => playtest.game.p.mastery.spark >= 1)
  await snap('frost-storm')
  await fightUntil(() => playtest.game.p.victory)
  await summary('guardian')
  await guide()
  await wait(nearElder)
  await click('elder')
  await wait(() => playtest.panel === 'finish' && playtest.game.p.clear)
  await snap('finish')
  await summary('finish')
  await key('Escape')
  await page.reload()
  await click('continue')
  await wait(() => playtest.game.p.clear)
  await guide()
  await wait(nearElder)
  await click('elder')
  await wait(() => playtest.game.p.trial === 1 && !playtest.game.boss.dead)
  await summary('rechallenge')
  await key('Escape')
  await page.locator('#file').setInputFiles(out + '/test-save.json')
  await click('replace')
  await wait(() => playtest.game.p.bell && !playtest.game.p.clear)
  await summary('import')
  assert.deepEqual(errors, [])
} catch (error) {
  await summary('failed')
  await snap('failed')
  throw error
} finally {
  await browser.close()
}
