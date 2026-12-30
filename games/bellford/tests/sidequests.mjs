// Exercise side quests by using the in-game buttons, pointer and keyboard.
// The QA hook is read-only here, including the coordinates of 3D objects.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { copyFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'

if (!process.argv.includes('--built')) execFileSync(process.execPath, ['build.mjs', '--playtest'])
await copyFile('../../out/bellford/test.html', '../../out/bellford/side.html')
const browser = await chromium.launch({
  channel: process.argv.includes('--chromium') ? undefined : 'chrome',
  args: ['--enable-gpu', '--use-angle=metal'],
})
const page = await browser.newPage({ viewport: { width: 1392, height: 840 } })
const errors = []
page.on('pageerror', (error) => errors.push(error.message))
page.setDefaultTimeout(18000)
const click = (action) => page.locator(`[data-action="${action}"]:visible`).first().click()
const key = (code) => page.keyboard.press(code)
const panel = (id, timeout = 18000) =>
  page.waitForFunction((id) => window.playtest.panel === id, id, { timeout })
const hero = () => page.evaluate(() => window.playtest.game.p)

// Read storage before pagehide can write an additional save on reload.
async function verifySaved(label, expected) {
  const active = await hero()
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('bellford.adventure.v1')).hero)
  for (const [field, value] of Object.entries(expected)) {
    assert.deepEqual(active[field], value, label + ': active ' + field)
    assert.deepEqual(saved[field], value, label + ': stored ' + field)
  }
  console.log(label, expected)
}

async function reload(expected) {
  await page.reload()
  await click('continue')
  await page.waitForFunction(() => window.playtest.game.p.name === '清泉')
  await verifySaved('继续旅程', expected)
}

async function selectWorldObject(id) {
  const marker = await page.waitForFunction((id) => {
    const { view, game } = window.playtest
    if (view.title) return
    for (const [n, x, y] of view.hits) {
      if (n.id !== id || !game.visible(n)) continue
      if (document.elementFromPoint(x, y)?.id === 'scene') return { x, y }
    }
  }, id)
  const { x, y } = await marker.jsonValue()
  await page.mouse.click(x, y)
}

async function gather(x, z) {
  const herb = await page.evaluate(
    ([x, z]) => window.playtest.game.points.find((n) => n.kind === 'herb' && Math.hypot(n.x - x, n.z - z) < 2),
    [x, z],
  )
  assert.ok(herb, '百露草位置 ' + x + ', ' + z)
  const before = await hero()
  await selectWorldObject(herb.id)
  await page.waitForFunction((id) => window.playtest.game.p.picked[id] > 0, herb.id)
  const after = await hero()
  assert.ok(after.picked[herb.id] > after.time)
  await verifySaved('采药', { herb: before.herb + 2, picked: after.picked })
}

async function fish(count) {
  for (let attempt = 0; attempt < 6 && (await hero()).fish < count; attempt++) {
    // Aim at the center of the highlighted band to allow for keyboard latency.
    await page.waitForFunction(() => {
      const zone = document.querySelector('#catchZone').getBoundingClientRect()
      const bob = document.querySelector('#float').getBoundingClientRect()
      return Math.abs(bob.x - zone.x - zone.width / 2) < zone.width * 0.19
    })
    await key('Space')
  }
  await verifySaved('垂钓', { fish: count })
  assert.match(await page.locator('#catchText').innerText(), /月鳞鱼/)
}

try {
  await page.goto(pathToFileURL(resolve('../../out/bellford/side.html')).href)
  await click('new')
  await page.fill('#heroName', '清泉')
  await click('begin')
  await selectWorldObject('river')
  await panel('river')
  await click('follow')
  await verifySaved('邀请采药人同行', { companion: 'river' })

  await gather(-19, 12)
  await key('j')
  await click('guide-fishing')
  await panel('fishing')
  await fish(2)
  await key('Escape')
  await gather(-15, 22)
  const inventory = await hero()
  await reload({ fish: 2, herb: 4, picked: inventory.picked, companion: 'river' })

  await key('j')
  await click('guide-doctor')
  await panel('doctor')
  await click('buy')
  await verifySaved('买药', { coin: inventory.coin - 8, potion: inventory.potion + 1 })
  await click('brew')
  await verifySaved('草药换药', { herb: 2, potion: inventory.potion + 2 })
  await click('sell')
  await verifySaved('卖鱼', { fish: 1, coin: inventory.coin + 7 })
  await click('soup')
  const trades = {
    coin: inventory.coin + 7,
    potion: inventory.potion + 2,
    fish: 0,
    herb: 0,
    tea: true,
    hp: inventory.hp + 22,
    companion: 'river',
  }
  assert.equal(await page.locator('[data-action="soup"]').count(), 0)
  await verifySaved('月鳞鱼汤', trades)
  await click('sell')
  await verifySaved('无鱼时不能重复出售', trades)
  await reload(trades)
  assert.equal(await page.locator('#hp').innerText(), trades.hp + ' / ' + trades.hp)

  await key('b')
  await click('guide-smith')
  await panel('smith')
  await click('guide-mine')
  await page.waitForFunction(() => window.playtest.game.zone === 'mine')
  await panel('dead', 60000)
  const fallen = await hero()
  assert.equal(fallen.hp, 0)
  assert.equal(fallen.deaths, 1)
  await key('Escape')
  await panel('dead')
  await click('revive')
  await page.waitForFunction(() => !window.playtest.panel && window.playtest.game.zone === 'village')
  const recovery = {
    deaths: 1,
    hp: trades.hp,
    tea: true,
    companion: 'river',
    coin: fallen.coin,
    potion: fallen.potion,
    x: -26,
    z: 16,
  }
  await verifySaved('战败回村', recovery)
  await reload(recovery)
  assert.deepEqual(errors, [])
} catch (error) {
  console.error(
    'Side quest check failed',
    errors,
    await page.evaluate(() => ({
      panel: window.playtest?.panel,
      player: window.playtest?.game.p,
      notice: document.querySelector('#notice')?.innerText,
    })),
  )
  throw error
} finally {
  await browser.close()
}
