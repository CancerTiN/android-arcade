import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, fresh, readSave, toSave } from '../src/game.js'
import { zones, stops, zoneOf } from '../src/content.js'
import { letters, entries, species } from '../src/chronicle.js'
import { trainingGround } from '../src/training.js'

const find = (g, kind) => g.enemies.find((e) => e.kind === kind && !e.dead && !e.elite)
function hunt(g, k) {
  const e = find(g, k)
  g.harm(e, e.hp)
}
function deliver(g, choice) {
  for (const l of letters) hunt(g, l.animal)
  g.home(true)
  Object.assign(g.p, { x: -33, z: 16.5 })
  assert.equal(g.deliver(choice), true)
}
test('八个站点都进入对应地区，乘车会取消追击、弹道与延时技能，保留生命和冷却', () => {
  const g = new Game()
  assert.deepEqual(Object.keys(stops).sort(), Object.keys(zones).sort())
  assert.equal(g.ride('constructor'), false)
  g.p.hp = 64
  g.cd.potion = 3
  g.click(find(g, 'fox'))
  g.fire(g.p, 0, 14)
  g.pendingSkills.push({
    when: 1,
    run() {
      throw Error('延时技能')
    },
  })
  assert.ok(g.focus && g.shots.length)
  for (const k of Object.keys(stops)) {
    assert.ok(g.ride(k))
    assert.equal(zoneOf(g.p), k)
    assert.equal(g.zone, k)
  }
  assert.equal(g.p.visited.length, 8)
  assert.deepEqual(
    [g.pendingSkills.length, g.shots.length, g.path.length, g.focus, g.p.hp, g.cd.potion],
    [0, 0, 0, null, 64, 3],
  )
  g.step(1 / 60)
  assert.equal(g.combat, 0)
  g.harm(find(g, 'hare'), 1)
  assert.equal(g.ride('village'), false)
  assert.equal(g.arrival, 0)
  assert.equal(g.zone, 'lake')
})
test('图鉴与真实种类对应，精英分开，演武场不写图鉴也不乘车', () => {
  const g = new Game()
  assert.deepEqual(new Set(g.enemies.map(species)), new Set(Object.keys(entries)))
  const arena = trainingGround(g.nav, () => {}, g.p, 'baby')
  arena.harm(arena.enemies[0], 1e5)
  assert.equal(arena.ride('vale'), false)
  assert.deepEqual(arena.p.tally, {})
  assert.deepEqual(g.p.tally, {})
  hunt(g, 'fox')
  g.p.lamps = ['lamp0', 'lamp1']
  g.harm(
    g.enemies.find((e) => e.elite === 'fox'),
    10000,
  )
  assert.deepEqual(g.p.tally, { fox: 1, vixen: 1 })
})
test('花粉分成三路，蜥蜴跳扑，霜铃兔第二跳重新定位，苇甲蟹横移后重砸', () => {
  for (const k of ['butterfly', 'gecko', 'hare', 'crab']) {
    const g = new Game(),
      e = find(g, k)
    Object.assign(g.p, { x: 5, z: 15 })
    Object.assign(e, { x: 5, z: 13, home: { x: 5, z: 13 }, cd: 0 })
    if (k === 'crab') {
      e.cd = 0.6
      g.ai(e, 0.13)
      assert.notEqual(e.x, 5)
      e.cd = 0
    }
    g.ai(e, 1 / 60)
    if (k === 'butterfly') {
      assert.equal(new Set(g.shots.map((s) => s.angle)).size, 3)
      assert.ok(g.shots.every((s) => s.enemy))
    } else if (k === 'crab') {
      assert.equal(g.zones[0].type, 'slam')
      assert.ok(g.zones[0].r > 2.5)
    } else {
      assert.equal(g.zones[0].type, 'leap')
      assert.equal(g.zones[0].x, 5)
      if (k === 'hare') {
        g.p.x = 7
        for (let i = 0; i < 47; i++) g.step(1 / 60)
        assert.equal(g.zones.find((z) => z.owner === e).x, 7)
        assert.equal(e.chain, false)
      }
    }
  }
})
test('拾信顺序任意，同一种怪只给一封，第三封立即保存，交信只发一次奖励', () => {
  let saved
  const g = new Game([], (t) => {
    if (t === 'save') saved = readSave(JSON.stringify(toSave(g.p)))
  })
  for (const k of ['hare', 'hare', 'gecko']) hunt(g, k)
  assert.deepEqual(g.p.letters, ['lake', 'vale'])
  Object.assign(g.p, { x: -33, z: 16.5 })
  assert.equal(g.deliver('lamp'), false)
  hunt(g, 'crab')
  assert.deepEqual(saved.letters, ['lake', 'vale', 'shore'])
  assert.equal(saved.tally.hare, 2)
  g.start(saved)
  assert.equal(g.deliver('unknown'), false)
  const coins = g.p.coin
  assert.ok(g.deliver('lamp'))
  assert.equal(g.deliver('boots'), false)
  assert.equal(g.p.coin, coins + 80)
  assert.equal(saved.delivery, 'lamp')
  assert.equal(saved.community, 45)
})
test('轻靴和归舟灯分别影响移动和恢复，重读存档不叠加', () => {
  const run = (choice) => {
    const g = new Game()
    if (choice) deliver(g, choice)
    g.start(readSave(toSave(g.p)))
    g.p.hp = 50
    const x = g.p.x
    g.step(0.1, { dir: Math.PI / 2 })
    return [g.p.x - x, g.p.hp]
  }
  const [walk, hp] = run(),
    boots = run('boots'),
    lamp = run('lamp')
  assert.ok(Math.abs(boots[0] / walk - 1.12) < 0.005)
  assert.equal(boots[1], hp)
  assert.equal(lamp[0], walk)
  assert.equal(lamp[1], hp + 0.3)
})
test('先交信或先通关都能在钓台见阿苇，重开试炼后保留重逢', () => {
  for (const first of [true, false]) {
    const g = new Game()
    const child = g.npcs.find((n) => n.id === 'reed')
    assert.ok(!g.visible(child) && !g.interactions.includes(child))
    if (first) deliver(g, 'lamp')
    Object.assign(g.p, {
      wind: 3,
      fox: true,
      rock: true,
      bell: true,
      cart: true,
      lamps: ['lamp0', 'lamp1'],
      victory: true,
      wins: 1,
    })
    g.elder()
    if (!first) {
      assert.ok(!g.visible(child))
      deliver(g, 'boots')
    }
    assert.ok(g.visible(child) && g.interactions.includes(child))
    g.elder()
    assert.ok(g.visible(child))
  }
})
test('二版保留已获职业和精英记录，损坏的图鉴与驿信无法导入', () => {
  const p = {
    ...fresh(),
    name: '故人',
    level: 13,
    job: 'mage',
    wind: 3,
    lamps: ['lamp0', 'lamp1'],
    cart: true,
    fox: true,
    rock: true,
    bell: true,
    victory: true,
    wins: 2,
    kills: 48,
  }
  const { tally, delivery, letters: mail, ...old } = p
  const hero = readSave({ version: 2, hero: old })
  assert.deepEqual(hero, { ...p, tally: { vixen: 1, basalt: 1, guardian: 2 } })
  for (const bad of [
    { tally: { beast: 1 } },
    { tally: { crab: 45, hare: 9 } },
    { letters: ['lake'] },
    { delivery: 'lamp' },
    { letters: ['shore', 'shore'], tally: { crab: 2 } },
  ])
    assert.throws(() => readSave(toSave({ ...hero, ...bad })))
})

test('沿篱笆的合法落脚点取整后被挡住时，去程和回程都能接上寻路网格', () => {
  const g = new Game([-18.32, -16.88, -15.44].map((x) => ({ x, z: 21.17, r: 0.34 })))
  const a = { x: -23.15, z: 16.53 },
    b = g.nav.nearest({ x: -16.5, z: 21.4 })
  assert.equal(g.nav.clear(a, b), false)
  for (const [start, end] of [
    [a, b],
    [b, a],
  ]) {
    const path = g.nav.path(start, end)
    assert.ok(path.length > 0)
    const player = { ...start }
    for (let i = 0; i < 200 && path.length; i++) g.follow(player, path, 6.1 / 60)
    assert.ok(Math.hypot(player.x - end.x, player.z - end.z) < 0.2)
  }
})
