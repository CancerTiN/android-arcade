// Real mouse and keyboard play. The QA bridge and browser save are only read.
// A separate imported fixture supplies raw materials for the final recipe checks.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { copyFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import { fresh, toSave } from '../src/game.js'

const output = resolve('../../out/bellford')
if (!process.argv.includes('--built')) execFileSync(process.execPath, ['build.mjs', '--playtest'])
await copyFile(output + '/test.html', output + '/fair.html')
const browser = await chromium.launch({
  channel: process.argv.includes('--chromium') ? undefined : 'chrome',
  args: ['--enable-gpu', '--use-angle=metal'],
})
const page = await browser.newPage({ viewport: { width: 1392, height: 840 } })
const errors = []
page.setDefaultTimeout(16000)
page.on('pageerror', (e) => {
  errors.push(e.message)
  console.error(e.message)
})
const hero = () => page.evaluate(() => window.playtest.game.p)
const stored = () =>
  page.evaluate(() => JSON.parse(localStorage.getItem('bellford.adventure.v1')).hero)
const key = (code) => page.keyboard.press(code)
const click = (id) => page.locator(`[data-action="${id}"]:visible`).first().click()
const button = (id) => page.locator(`[data-fair="${id}"]`)
const play = (id) => button(id).click()
const shot = (name) =>
  page.screenshot({ path: output + '/fair-' + name + '.jpg', quality: 90, animations: 'disabled' })
const status = () => page.locator('.lf-room [role=status]').innerText()
async function canvasClick(x, y, width, height) {
  const canvas = page.locator('.lf-room canvas')
  const rect = await canvas.boundingBox()
  await canvas.click({ position: { x: (x * rect.width) / width, y: (y * rect.height) / height } })
}
async function career(job) {
  await key('k')
  await click('job-' + job)
  await click('transfer')
  await page.waitForFunction((job) => window.playtest.game.p.job === job, job)
  assert.equal((await stored()).job, job)
}
async function visit(kind) {
  await key('l')
  await play(kind)
}
async function pool() {
  await click('leisure')
  await shot('hall')
  await play('billiards')
  assert.equal(await button('aim').count(), 0)
  await shot('pool')
  // Aim for the upper middle, upper right, and lower right pockets.
  for (const [x, y] of [
    [230.66, 114.21],
    [422.15, 112.33],
    [500.26, 222.92],
  ]) {
    await canvasClick(x, y, 696, 352)
    await page.locator('.lf-pool[aria-busy="false"]').waitFor()
  }
  assert.match(await status(), /三球入袋/)
  assert.equal((await stored()).community, 25)
  await play('again')
  assert.match(await status(), /进球 0/)
  await play('hall')
  console.log('台球 · 三杆入袋，结算与重开通过')
}
async function chess() {
  await play('chess')
  // The opponent blocks the first row, then wins on the second.
  for (const i of [0, 1, 3, 4, 5, 6]) {
    await canvasClick(25 + 38 * i, 25, 430, 430)
    await page.waitForFunction(
      () => !document.querySelector('.lf-room [role=status]').textContent.includes('思考'),
    )
  }
  assert.match(await status(), /棋友胜/)
  assert.equal((await stored()).community, 35)
  await shot('chess')
  await play('hall')
  console.log('五子棋 · 棋友连成五子，结算通过')
}
async function cards() {
  await play('cards')
  await shot('cards')
  // Wins award 20, losses 10. Keep playing until community level 5.
  for (let i = 0; i < 60 && (await hero()).community < 80; i++) {
    if (await button('next').count()) await play('next')
    else if (i % 4 === 0) await play('draw')
    else await play('hold')
  }
  assert.ok((await stored()).community >= 80)
  await play('leave')
  console.log('山海牌 · 社区经验', (await hero()).community)
}
async function garden() {
  await career('gardener')
  await visit('gardener')
  await play('buds')
  await play('water')
  const garden = (await stored()).garden
  assert.ok(garden > 0)
  assert.ok(await button('water').isDisabled())
  await play('outside')
  await page.reload()
  await click('continue')
  assert.equal((await hero()).garden, garden)
  await page.waitForFunction(
    () => window.playtest.game.p.time >= Math.floor(window.playtest.game.p.garden / 8),
    null,
    { timeout: 60000 },
  )
  await visit('gardener')
  await shot('harvest')
  await play('harvest')
  const p = await stored()
  assert.equal(p.herb, 3)
  assert.equal(p.garden, 0)
  assert.equal(p.practice.flower, 1)
  await play('leave')
  console.log('果农 · 育苗、浇水、读档续种、采收通过')
}
async function craft(index, track, charm) {
  await play('recipe-' + index)
  if (charm != null) await play('talisman-' + charm)
  const old = (await hero()).practice[track]
  for (let i = 0; i < 8 && (await hero()).practice[track] === old; i++) {
    const rect = await button('work').boundingBox()
    assert.ok(await button('work').isEnabled(), await status())
    await page.waitForFunction(() => {
      const marker = document.querySelector('.lf-heat i').getBoundingClientRect()
      const band = document.querySelector('.lf-heat b').getBoundingClientRect()
      return Math.abs(marker.x - band.x - band.width / 2) < band.width * 0.15
    })
    await page.mouse.click(rect.x + rect.width / 2, rect.y + rect.height / 2)
  }
  assert.equal((await stored()).practice[track], old + 1)
}
async function artisan() {
  await career('artisan')
  await visit('artisan')
  await play('efficient')
  const potions = (await hero()).potion
  await craft(2, 'forge')
  const p = await stored()
  assert.equal(p.herb, 2)
  assert.equal(p.potion, potions + 1)
  await play('leave')
  console.log('工匠 · 节材合成回春露通过')

  const fixture = toSave({
    ...fresh('锻造小试'),
    job: 'artisan',
    community: 100,
    ore: 8,
    shard: 6,
    herb: 2,
    fish: 1,
    charms: [0, 1, 2],
  })
  await key('Escape')
  await page.locator('#file').setInputFiles({
    name: 'craft.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(fixture)),
  })
  await click('replace')
  await visit('artisan')
  await play('efficient')
  await craft(0, 'mining')
  await craft(1, 'forge')
  await craft(3, 'fusion')
  await play('recipe-4')
  await shot('fusion')
  await craft(4, 'fusion', 3)
  assert.ok(await button('work').isDisabled())
  assert.match(await status(), /集齐/)
  const done = await stored()
  assert.deepEqual(done.charms, [0, 1, 2, 3])
  assert.deepEqual(
    [done.ward, done.ore, done.shard, done.fish, done.herb, done.coin],
    [40, 6, 4, 0, 1, 5],
  )
  await play('leave')
  await key('b')
  await click('wear-3')
  await key('Escape')
  await page.reload()
  await click('continue')
  const resumed = await hero()
  assert.equal(resumed.charm, 3)
  assert.deepEqual(resumed.practice, done.practice)
  console.log('材料测试档 · 研炼、打造、修理、融合、佩戴和读档通过')
}
try {
  await page.goto(pathToFileURL(output + '/fair.html').href)
  await click('new')
  await click('begin')
  assert.equal((await hero()).job, 'baby')
  await pool()
  await chess()
  await cards()
  await garden()
  await artisan()
  for (const [job, ability] of [
    ['billiards', 'aim'],
    ['chess', 'hint'],
    ['cards', 'swap'],
  ]) {
    await career(job)
    await key('k')
    await click('visit-' + job)
    await play(ability)
    if (job === 'cards') assert.ok(await button('swap').isDisabled())
    if (job === 'billiards') assert.match(await button('aim').innerText(), /关/)
    await key('Escape')
  }
  assert.deepEqual(errors, [])
  console.log('职业页进入对应活动、照线、观势、换牌通过')
} catch (error) {
  await shot('failed')
  console.error('百戏坊验证中断', errors, await page.locator('#popup').innerText())
  throw error
} finally {
  await browser.close()
}
