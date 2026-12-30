import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
const out = resolve('../../out/bellford')
const release = pathToFileURL(resolve('dist/Bellford.html')).href
const slot = 'bellford.adventure.v1'
const readSlot = (page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), slot)
await mkdir(out, { recursive: true })
const browser = await chromium.launch({
  channel: process.argv.includes('--chromium') ? undefined : 'chrome',
  args: ['--enable-gpu', '--use-angle=metal'],
})
const errors = [],
  network = []

async function offlineContext() {
  const context = await browser.newContext({ offline: true, viewport: { width: 1440, height: 900 } })
  context.on('page', (page) => page.on('pageerror', (e) => errors.push(e.message)))
  context.on('request', (r) => {
    if (/^https?:/.test(r.url())) network.push(r.url())
  })
  return context
}

// The archived build lives outside Git. A clean checkout can replay the v1
// schema at the original filename without importing the current save writer.
const legacyFixture = {
  version: 1,
  saved: 1797085216886,
  hero: {
    x: -26,
    z: 16,
    name: '归舟',
    level: 3,
    xp: 7,
    hp: 110,
    coin: 81,
    potion: 5,
    herb: 2,
    ore: 3,
    shard: 1,
    fish: 0,
    staff: 1,
    coat: 0,
    charm: 1,
    charms: [1],
    wind: 3,
    fox: false,
    rock: false,
    bell: false,
    victory: false,
    clear: false,
    lamps: ['lamp0'],
    cart: false,
    house: false,
    tea: false,
    chests: [],
    picked: {},
    visited: ['village', 'field', 'woods'],
    kills: 6,
    time: 91,
    trial: 0,
    wins: 0,
    shots: 23,
    companion: '',
    deaths: 0,
  },
}

async function checkLegacyMigration() {
  const context = await offlineContext()
  const dir = await mkdtemp(resolve(tmpdir(), 'bellford-v1-'))
  try {
    const path = resolve(dir, '铃渡.html')
    let archived = true
    try {
      await copyFile(resolve(out, 'Bellford-v1.html'), path)
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
      archived = false
      await writeFile(path, '<!doctype html><title>Bellford v1 save fixture</title>')
    }
    const old = await context.newPage()
    await old.goto(pathToFileURL(path).href)
    if (archived) {
      await old.locator('[data-action=new]').click()
      await old.fill('#heroName', '归舟')
      await old.locator('[data-action=start-1]').click()
      await old.locator('[data-action=begin]').click()
      await old.keyboard.press('Escape')
      await old.locator('[data-action=save]').click()
    } else {
      await old.evaluate(
        ([key, save]) => localStorage.setItem(key, JSON.stringify(save)),
        [slot, legacyFixture],
      )
    }
    const before = await readSlot(old)
    assert.equal(before.version, 1)
    assert.equal(before.hero.job, undefined)
    assert.equal(before.hero.name, '归舟')
    assert.equal(before.hero.charm, 1)
    await old.close()

    const next = await context.newPage()
    await next.goto(release)
    await next.locator('[data-action=continue]').click()
    assert.equal(await next.locator('#name').textContent(), '归舟')
    await next.keyboard.press('Escape')
    await next.locator('[data-action=save]').click()
    const after = await readSlot(next)
    assert.equal(after.version, 3)
    assert.equal(after.hero.job, 'baby')
    for (const key of ['name', 'level', 'xp', 'coin', 'charm', 'charms', 'wind', 'lamps', 'kills', 'staff']) {
      assert.deepEqual(after.hero[key], before.hero[key], 'v1 migration changed ' + key)
    }
    console.log('Cross-path v1 migration passed using', archived ? 'archived build' : 'v1 fixture')
  } finally {
    await context.close()
    await rm(dir, { recursive: true, force: true })
  }
}

async function checkCareerMigration() {
  const context = await offlineContext()
  try {
    const page = await context.newPage()
    const path = resolve(out, 'Bellford-v2.html')
    try {
      await readFile(path)
    } catch (e) {
      if (e.code === 'ENOENT') return
      throw e
    }
    await page.goto(pathToFileURL(path).href)
    await page.click('[data-action=new]')
    await page.fill('#heroName', '晓风')
    await page.click('[data-action=begin]')
    await page.keyboard.press('Escape')
    const save = await readSlot(page)
    assert.equal(save.version, 2)
    assert.equal(save.hero.tally, undefined)
    await page.goto(release)
    await page.click('[data-action=continue]')
    await page.keyboard.press('Escape')
    const migrated = await readSlot(page)
    assert.equal(migrated.version, 3)
    assert.deepEqual(migrated.hero.tally, {})
    assert.deepEqual(migrated.hero.letters, [])
    for (const key of Object.keys(save.hero).filter((k) => k !== 'time'))
      assert.deepEqual(migrated.hero[key], save.hero[key], key)
    console.log('Archived v2 migration passed')
  } finally {
    await context.close()
  }
}
try {
  await checkLegacyMigration()
  await checkCareerMigration()
  const context = await offlineContext()
  const page = await context.newPage()
  const click = (action) =>
    page
      .locator('[data-action="' + action + '"]:visible')
      .first()
      .click()
  const snap = (name) => page.screenshot({ path: out + '/' + name + '.jpg', quality: 93 })
  await page.goto(release)
  assert.equal(await page.evaluate(() => typeof window.playtest), 'undefined')
  await page.locator('#boot').waitFor({ state: 'hidden' })
  await snap('offline-title')
  await click('new')
  await page.fill('#heroName', '青禾')
  await click('begin')
  await page.waitForTimeout(2600)
  await snap('offline-village')
  await page.keyboard.down('d')
  await page.waitForTimeout(400)
  await page.keyboard.press('Shift')
  await page.waitForTimeout(300)
  await page.keyboard.up('d')
  await page.keyboard.press('Escape')
  await click('save')
  const { hero: p } = await readSlot(page)
  assert.ok(p.x > -21)
  const [download] = await Promise.all([page.waitForEvent('download'), click('export')])
  assert.match(download.suggestedFilename(), /^bellford-save-\d{13}\.json$/)
  const exported = JSON.parse(await readFile(await download.path(), 'utf8'))
  assert.equal(exported.hero.name, '青禾')
  assert.equal(exported.hero.job, 'baby')
  assert.equal(exported.hero.x, p.x)
  await page.close()
  const second = await context.newPage()
  await second.goto(release)
  await second.locator('[data-action=continue]').click()
  assert.equal(await second.locator('#name').textContent(), '青禾')
  await second.setViewportSize({ width: 1024, height: 680 })
  await second.keyboard.press('m')
  await second.waitForTimeout(420)
  await second.screenshot({ path: out + '/offline-map.jpg', quality: 92 })
  await second.keyboard.press('Escape')
  await second.keyboard.press('j')
  await second.locator('[data-action=guide]').click()
  await second.keyboard.down('Space')
  await second.waitForFunction(() => document.getElementById('chapter').textContent.includes('林间'))
  await second.keyboard.up('Space')
  await second.keyboard.press('Escape')
  await second.locator('[data-action=title]').click()
  await second.locator('[data-action=continue]').waitFor()
  assert.deepEqual(errors, [])
  assert.deepEqual(network, [])
  console.log(
    'Offline Chrome passed: no remote requests, keyboard dash, JSON download, restore, map, combat and first quest',
  )
} finally {
  await browser.close()
}
