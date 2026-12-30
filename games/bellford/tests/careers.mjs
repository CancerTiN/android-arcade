// The QA hook only observes state. Every action goes through the real HUD.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { books, jobs } from '../src/professions.js'

const out = resolve('../../out/bellford')
execFileSync(process.execPath, ['build.mjs', '--playtest'])
const browser = await chromium.launch({
  channel: process.argv.includes('--chromium') ? undefined : 'chrome',
  args: ['--enable-gpu', '--use-angle=metal'],
})
const page = await browser.newPage({ viewport: { width: 1366, height: 810 } })
const errors = []
page.on('pageerror', (e) => {
  errors.push(e.message)
  console.error(e.message)
})
page.setDefaultTimeout(8000)
const click = (id) =>
  page
    .locator('[data-action="' + id + '"]:visible')
    .first()
    .click()
const key = (k) => page.keyboard.press(k)
const snap = (name) => page.screenshot({ path: out + '/' + name + '.jpg', quality: 93 })
const saved = () => page.evaluate(() => localStorage.getItem('bellford.adventure.v1'))
try {
  await page.goto(pathToFileURL(out + '/test.html').href)
  await click('new')
  await click('begin')
  await key('k')
  await click('job-mage')
  await snap('academy')
  assert.ok(await page.locator('[data-action=transfer]').isDisabled())
  await page.setViewportSize({ width: 1024, height: 680 })
  await snap('academy-small')
  await click('dec-4')
  assert.ok(await page.locator('[data-action=train]').isDisabled())
  await click('inc-3')
  await click('pick-blizzard')
  await click('bind-2')
  await click('job-hunter')
  await snap('hunter-small')
  await page.setViewportSize({ width: 1366, height: 810 })
  let count = 0
  const before = await saved()
  for (const id of ['mage', ...Object.keys(jobs).filter((j) => j !== 'mage')]) {
    await click('job-' + id)
    if (id === 'gardener') await snap('gardener-book')
    await click('train')
    await page.waitForFunction((job) => playtest.game.training && playtest.game.p.job === job, id)
    await page.waitForTimeout(300)
    const pages = Math.ceil(books[id].length / 4)
    for (let n = 0; n < pages; n++) {
      const bar = await page.evaluate(() => playtest.game.bar)
      if (!n && id === 'mage') assert.equal(bar[2], 'blizzard')
      for (const [i, skill] of bar.entries()) {
        await page.waitForFunction(() => !playtest.game.castDelay)
        await key(String(i + 1))
        await page.waitForFunction((skill) => playtest.game.p.mastery[skill] > 0, skill)
        if (['spark', 'shower', 'whirl', 'net', 'tempest'].includes(skill)) {
          await page.waitForTimeout(145)
          await snap('practice-' + skill)
        }
        count++
      }
      if (n + 1 < pages) await key('x')
    }
    assert.ok(await page.evaluate(() => playtest.game.training.damage > 0), id + ' damage')
    assert.equal(await saved(), before)
    await key('Escape')
    assert.equal(await page.evaluate(() => playtest.game.p.job), 'baby')
    assert.equal(await page.locator('.job.current').getAttribute('data-action'), 'job-' + id)
    assert.equal(await saved(), before)
    console.log(id, books[id].length, 'casts, save untouched')
  }
  await key('Escape')
  await page.reload()
  await click('continue')
  assert.equal(await page.evaluate(() => playtest.game.p.bars.mage[2]), 'blizzard')
  assert.deepEqual(errors, [])
  console.log('Training passed with', count, 'skills.')
} catch (e) {
  console.error(
    await page.evaluate(() => [
      playtest.panel,
      playtest.game.p.job,
      playtest.game.bar,
      playtest.game.p.mastery,
    ]),
  )
  await snap('careers-failed')
  throw e
} finally {
  await browser.close()
}
