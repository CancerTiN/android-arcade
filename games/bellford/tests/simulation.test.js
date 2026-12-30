import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, fresh, maxHP, power, readSave, recipe, toSave } from '../src/game.js'
import { chapter, objective } from '../src/content.js'
import { dist, pt } from '../src/nav.js'

const restore = (p) => readSave(JSON.stringify(toSave(p)))
const elite = (game, kind) => game.enemies.find((e) => e.elite === kind)
const defeat = (game, enemy) => game.harm(enemy, enemy.hp)

function step(game, seconds, input) {
  for (let i = 0; i < seconds * 60; i++) game.step(1 / 60, input)
}

// Keep combat tests independent of where unrelated enemies happen to wander.
function isolate(game, enemy) {
  for (const other of game.enemies) {
    if (other !== enemy) Object.assign(other, { dead: true, respawn: Infinity })
  }
}

test('读档保留角色、伙伴和已取的宝物，清除战斗临时状态', () => {
  const game = new Game()
  game.start({ ...fresh('月舟', 1), companion: 'sun', x: 3.1, z: 21, hp: 94.5, time: 6.7 })
  const chest = game.points.find((n) => n.kind === 'chest' && !n.reward)
  const ore = game.points.find((n) => n.kind === 'ore')
  game.interact(chest)
  game.interact(ore)
  game.use('dash', 0)
  game.fire(game.p, 0, 1)
  const save = restore(game.p)
  assert.equal(save.name, '月舟')
  assert.equal(save.companion, 'sun')
  assert.equal(save.hp, 94.5)
  assert.equal(save.time, 6.7)
  assert.deepEqual(save.charms, [1, 0])
  assert.ok(!('angle' in save))
  game.start(save)
  assert.equal(game.shots.length, 0)
  assert.equal(game.cd.dash, 0)
  assert.equal(game.visible(chest), false)
  assert.equal(game.visible(ore), false)
  game.p.time = game.p.picked[ore.id] + 1
  assert.equal(game.visible(ore), true)
  assert.equal(game.visible(chest), false)
})

test('拒绝不兼容版本、损坏的数值与无效护符', () => {
  assert.throws(() => readSave('{"broken"'))
  assert.throws(() => readSave({ ...toSave(fresh()), version: -1 }))
  for (const patch of [
    { name: '  ' },
    { level: 0 },
    { coin: -1 },
    { hp: NaN },
    { x: Infinity },
    { charms: [9] },
    { charm: 3 },
    { coat: 5 },
    { picked: { point1: 'abc' } },
    { staff: 1.5 },
    { level: 2.5 },
    { hp: 1e7 },
    { picked: [] },
    { wind: 4 },
    { picked: { unknown: 12 } },
    { visited: [null] },
    { companion: 'missing' },
    { chests: [[]] },
  ]) {
    assert.throws(() => readSave(toSave({ ...fresh(), ...patch })), /存档/)
  }
})

for (const [name, z, bridge] of [
  ['南', 8, 16],
  ['北', -6, -14],
]) {
  test(name + '桥可自动寻路过河，绕开障碍且途中不踏入河道', () => {
    const game = new Game([{ x: -17, z: bridge, r: 1.5 }])
    const goal = pt(1, z)
    Object.assign(game.p, pt(-26, z))
    assert.equal(game.nav.clear(game.p, goal), false)
    game.go(goal)
    let crossed = false
    for (let i = 0; i < 800 && game.path.length; i++) {
      game.follow(game.p, game.path, 0.1)
      assert.ok(game.nav.open(game.p))
      if (Math.abs(game.p.x + 10) < 2.6) {
        crossed = true
        assert.ok(Math.abs(game.p.z - bridge) < 2.1)
      }
    }
    assert.ok(crossed)
    assert.ok(dist(game.p, goal) < 0.15)
  })
}

test('原地按住空格会自动瞄准、发射、获得经验并收取掉落', () => {
  const game = new Game()
  const enemy = game.enemies.find((e) => e.kind === 'slime')
  isolate(game, enemy)
  const position = pt(enemy.x - 4, enemy.z)
  Object.assign(game.p, position)
  const coins = game.p.coin
  step(game, 4, { attack: true })
  assert.ok(dist(game.p, position) < 0.01)
  assert.ok(enemy.dead)
  assert.equal(game.p.kills, 1)
  assert.equal(game.p.wind, 1)
  assert.equal(game.p.xp, enemy.xp)
  assert.ok(game.p.coin > coins)
  assert.equal(game.drops.length, 0)
})

test('强化先核对所有材料，消耗后提升属性，达到上限后停止收费', () => {
  const game = new Game()
  const p = game.p
  const upgrade = (slot) =>
    game.buy(recipe(p, slot), () => {
      p[slot]++
    })
  const original = restore(p)
  assert.equal(upgrade('staff'), false)
  assert.deepEqual(restore(p), original)
  Object.assign(p, { coin: 1000, shard: 100, ore: 100 })
  for (const [slot, stat] of [
    ['staff', power],
    ['coat', maxHP],
  ]) {
    for (let rank = 1; rank <= 4; rank++) {
      const cost = recipe(p, slot)
      const before = restore(p)
      assert.equal(upgrade(slot), true)
      assert.equal(p[slot], rank)
      assert.ok(stat(p) > stat(before))
      for (const [item, n] of Object.entries(cost)) assert.equal(p[item], before[item] - n)
    }
    const atLimit = restore(p)
    assert.equal(upgrade(slot), false)
    assert.deepEqual(restore(p), atLimit)
  }
})

test('战斗中禁止回村，死亡后保留进度且回村清除危险区域', () => {
  const events = []
  const game = new Game([], (name) => events.push(name))
  const e = elite(game, 'fox')
  Object.assign(game.p, e.home, { wind: 3, staff: 1, lamps: ['lamp0', 'lamp1'] })
  game.harm(e, 1)
  game.warn(e, game.p, 2, 1)
  game.fire(e, 0, 30, true)
  assert.equal(game.home(), false)
  game.hurt(game.p.hp + 50)
  assert.equal(game.p.hp, 0)
  assert.equal(game.p.deaths, 1)
  assert.equal(events.filter((name) => name === 'dead').length, 1)
  assert.ok(game.home(true))
  assert.equal(game.p.hp, maxHP(game.p))
  assert.equal(game.p.wind, 3)
  assert.equal(game.p.staff, 1)
  assert.ok(dist(game.p, fresh()) < 0.01)
  assert.equal(game.zones.length + game.shots.length, 0)
  assert.ok(!e.aggro && e.hp === e.max)
})

test('风铃重铸前守岭兽免战，精英进度可以读档，通关后可开启强化试炼', () => {
  const events = []
  const game = new Game([], (name) => events.push(name))
  const boss = game.boss
  Object.assign(game.p, boss.home)
  game.click(boss)
  game.use('bloom')
  step(game, 1, { attack: true })
  assert.equal(boss.hp, boss.max)
  assert.equal(game.bossActive, false)
  assert.equal(chapter(game.p), 0)
  for (const e of game.enemies.filter((e) => e.kind === 'slime').slice(0, 3)) defeat(game, e)
  assert.equal(chapter(game.p), 1)
  const fox = elite(game, 'fox')
  assert.equal(objective(game.p).id, 'lamp0')
  defeat(game, fox)
  assert.ok(!fox.dead)
  for (const id of ['lamp2', 'lamp0']) {
    const light = game.points.find((n) => n.id === id)
    Object.assign(game.p, pt(light.x, light.z))
    game.interact(light)
    game.interact(light)
  }
  assert.equal(game.p.lamps.length, 2)
  defeat(game, fox)
  game.start(restore(game.p))
  assert.ok(elite(game, 'fox').dead)
  assert.equal(chapter(game.p), 2)
  game.elder()
  assert.equal(game.p.bell, false)
  const rock = elite(game, 'rock')
  defeat(game, rock)
  assert.ok(!rock.dead)
  const cart = game.points.find((n) => n.id === 'cart')
  Object.assign(game.p, pt(cart.x, cart.z))
  game.interact(cart)
  for (const wave of [1, 2]) {
    assert.equal(game.wave, wave)
    for (const e of game.enemies.filter((n) => n.wave === wave)) defeat(game, e)
    game.step(1 / 60)
  }
  assert.ok(game.p.cart)
  defeat(game, rock)
  assert.equal(chapter(game.p), 3)
  game.home(true)
  game.elder()
  assert.equal(chapter(game.p), 4)
  assert.ok(game.p.bell)
  Object.assign(game.p, game.boss.home)
  step(game, 0.1)
  assert.ok(game.bossActive)
  Object.assign(game.p, game.boss.home)
  step(game, 0.1)
  for (const phase of [1, 2]) {
    defeat(game, game.boss)
    assert.equal(game.boss.seals, phase)
    assert.ok(game.seal)
    const protectedHP = game.boss.hp
    defeat(game, game.boss)
    assert.equal(game.boss.hp, protectedHP)
    Object.assign(game.p, pt(game.seal.x, game.seal.z))
    step(game, 0.42)
    assert.equal(game.seal, null)
  }
  defeat(game, game.boss)
  assert.equal(chapter(game.p), 5)
  assert.equal(game.p.wins, 1)
  game.home(true)
  game.start(restore(game.p))
  assert.ok(game.boss.dead)
  game.elder()
  assert.equal(chapter(game.p), 6)
  assert.ok(events.includes('finish'))
  game.elder()
  assert.equal(chapter(game.p), 4)
  assert.equal(game.p.trial, 1)
  assert.ok(!game.boss.dead && game.boss.hp > boss.max && game.boss.atk > boss.atk)
  const trialHP = game.boss.max
  game.start(restore(game.p))
  assert.equal(game.boss.hp, trialHP)
  assert.ok(!game.boss.dead)
  Object.assign(game.p, game.boss.home)
  step(game, 0.1)
  for (const phase of [1, 2]) {
    defeat(game, game.boss)
    assert.equal(game.boss.seals, phase)
    assert.ok(game.seal)
    const protectedHP = game.boss.hp
    defeat(game, game.boss)
    assert.equal(game.boss.hp, protectedHP)
    Object.assign(game.p, pt(game.seal.x, game.seal.z))
    step(game, 0.42)
    assert.equal(game.seal, null)
  }
  defeat(game, game.boss)
  assert.equal(game.p.wins, 2)
})

test('击败守岭兽后消除同帧仍在飞行的敌方灵弹', () => {
  const game = new Game()
  const boss = game.boss
  isolate(game, boss)
  boss.seals = 2
  Object.assign(game.p, { x: boss.x, z: boss.z + 4, bell: true })
  game.fire(boss, Math.PI, 10, true)
  game.fire(game.p, Math.PI, boss.hp)
  game.fire(boss, 0, 10, true)
  step(game, 0.25)
  assert.ok(boss.dead)
  assert.ok(!game.shots.some((s) => s.enemy))
  // Later foes keep the ability to fire even after the player wins.
  const hp = game.p.hp
  game.fire(boss, 0, 10, true)
  step(game, 0.3)
  assert.ok(game.p.hp < hp)
})

test('致命伤害与暖玉击杀同帧时，不会在死亡后回血', () => {
  const game = new Game()
  const enemy = game.enemies[0]
  isolate(game, enemy)
  Object.assign(game.p, { x: enemy.x, z: enemy.z + 1, hp: 1, charm: 1, charms: [1] })
  game.fire(enemy, 0, 10, true)
  game.fire(game.p, Math.PI, enemy.hp)
  game.step(1 / 30)
  assert.equal(game.p.deaths, 1)
  assert.equal(game.p.hp, 0)
})

test('摇杆按推距调速，轻推和推满不改变键盘的默认速度', () => {
  function walk(strength) {
    const game = new Game()
    const x = game.p.x
    step(game, 0.25, { dir: Math.PI / 2, strength })
    return game.p.x - x
  }
  const full = walk()
  assert.ok(full > 0)
  assert.equal(walk(1), full)
  assert.equal(walk(0), 0)
  assert.ok(Math.abs(walk(0.4) / full - 0.4) < 1e-6)
})

test('拒绝有重复地点或宝箱的异常存档', () => {
  const game = new Game()
  const id = game.points.find(n => n.kind === 'chest').id
  assert.throws(() => restore({ ...fresh(), chests: [id, id] }))
  assert.throws(() => restore({ ...fresh(), visited: ['village', 'village'] }))
})
