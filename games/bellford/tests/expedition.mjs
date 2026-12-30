import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'

if (!process.argv.includes('--built')) execFileSync(process.execPath, ['build.mjs', '--playtest'])
const out = resolve('../../out/bellford')
const browser = await chromium.launch({
  channel: process.argv.includes('--chromium') ? undefined : 'chrome',
  args: ['--enable-gpu', '--use-angle=metal'],
})
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, offline: true })
const errors = []
page.setDefaultTimeout(12000)
page.on('pageerror', (e) => {
  errors.push(e.message)
  console.error(e.message)
})
const click = (id) =>
  page
    .locator('[data-action="' + id + '"]:visible')
    .last()
    .click()
const key = (code) => page.keyboard.press(code)
const snap = async (name) => {
  await page.waitForTimeout(310)
  await page.screenshot({ path: resolve(out, name + '.jpg'), quality: 93 })
}
const state = () =>
  page.evaluate(() => {
    const g = playtest.game,
      p = g.p
    return {
      zone: g.zone,
      panel: playtest.panel,
      hp: p.hp,
      post: p.delivery,
      letters: p.letters,
      tally: p.tally,
      combat: g.combat,
      classic: playtest.view.classic,
    }
  })
async function hunt(zone, name) {
  await click('ride-' + zone)
  await page.waitForFunction((k) => !playtest.panel && playtest.game.zone === k, zone)
  await page.waitForTimeout(2210)
  await snap(name)
  await page.keyboard.down('Space')
  const start = Date.now()
  try {
    do {
      const a = await state()
      assert.ok(!a.panel && Date.now() - start < 28000, 'fight stopped ' + JSON.stringify(a))
      if (a.hp < 75) await key('r')
      const [ready, near] = await page.evaluate(() => {
        const g = playtest.game
        return [!g.cd.bloom, g.enemies.some((e) => !e.dead && Math.hypot(e.x - g.p.x, e.z - g.p.z) < 5.6)]
      })
      if (near && ready) await key('q')
      if (!a.combat && a.letters.includes(zone)) break
      await page.waitForTimeout(210)
    } while (true)
  } finally {
    await page.keyboard.up('Space')
  }
  console.log(name, await state())
}
try {
  await page.goto(pathToFileURL(resolve(out, 'test.html')).href)
  await click('new')
  await page.fill('#heroName', '秋岚')
  await click('start-1')
  await click('begin')
  assert.equal((await state()).classic, true)
  await key('v')
  assert.equal((await state()).classic, false)
  await key('v')
  await key('m')
  await snap('RouteMap')
  await hunt('vale', 'Vale')
  await key('n')
  await click('species-gecko')
  await snap('Bestiary')
  for (const k of [
    'slime',
    'boar',
    'fox',
    'vixen',
    'moth',
    'golem',
    'basalt',
    'wisp',
    'guardian',
    'butterfly',
    'hare',
    'crab',
  ]) {
    await click('species-' + k)
    await page.waitForFunction(() => document.querySelector('.codex img')?.naturalWidth > 0)
  }
  await hunt('shore', 'Shore')
  await key('j')
  await click('letters')
  await click('species-hare')
  await hunt('lake', 'Lake')
  await key('m')
  await click('ride-village')
  await key('j')
  await click('guide-post')
  await page.waitForFunction(() => playtest.panel === 'post')
  await snap('Letters')
  await click('deliver-boots')
  await key('Escape')
  await key('v')
  await page.reload()
  await click('continue')
  const a = await state()
  assert.equal(a.classic, false)
  assert.equal(a.post, 'boots')
  assert.deepEqual(a.letters, ['vale', 'shore', 'lake'])
  assert.ok(a.tally.gecko && a.tally.crab && a.tally.hare)
  await key('v')
  await key('j')
  await snap('Journal')
  await click('memories')
  await key('Escape')
  await key('j')
  await click('guide-market')
  await page.waitForFunction(() => playtest.panel === 'leisure')
  await key('Escape')
  // Import a separate endgame fixture based on the saved letter run. Only
  // the main quest flags change. The courier, gift and inventory stay intact.
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('bellford.adventure.v1')))
  Object.assign(saved.hero, {
    wind: 3,
    fox: true,
    rock: true,
    bell: true,
    cart: true,
    lamps: ['lamp0', 'lamp1'],
    victory: true,
    wins: 1,
  })
  await key('Escape')
  await page
    .locator('#file')
    .setInputFiles({
      name: 'Return.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(saved)),
    })
  await click('replace')
  await key('j')
  await click('guide')
  await click('elder')
  await page.waitForFunction(() => playtest.panel === 'finish')
  await click('guide-reed')
  await page.waitForFunction(() => playtest.panel === 'reed')
  await snap('Reunion')
  assert.match(await page.locator('.panel').innerText(), /鞋底/)
  await key('Escape')
  await page.reload()
  await click('continue')
  await key('j')
  await click('guide-reed')
  await page.waitForFunction(() => playtest.panel === 'reed')
  assert.deepEqual(errors, [])
  console.log('Expedition passed', a)
} catch (e) {
  console.error(await state().catch(() => null))
  await snap('ExpeditionError')
  throw e
} finally {
  await browser.close()
}
