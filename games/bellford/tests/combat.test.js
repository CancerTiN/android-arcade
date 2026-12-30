import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, fresh, toSave } from '../src/game.js'
import { trainingGround } from '../src/training.js'
import { dist, pt } from '../src/nav.js'

const advance = (game, frames, input) => {
  for (let i = 0; i < frames; i++) game.step(1 / 60, input)
}

function practice(distance) {
  const tips = []
  const g = trainingGround({ obstacles: [] }, (type, text) => {
    if (type === 'toast') tips.push(text)
  }, fresh(), 'warrior')
  const [e, ...others] = g.enemies
  for (const other of others) other.dead = true
  Object.assign(e, pt(g.p.x + distance, g.p.z))
  return { g, e, tips }
}

test('武士静止普攻够不到时，手动攻击只提示一次，自动攻击不打扰也不追击', () => {
  const { g, tips } = practice(4.2)
  const start = pt(g.p.x, g.p.z)
  advance(g, 60, { attack: true, autoAttack: true })
  assert.deepEqual(tips, [])
  advance(g, 180, { attack: true })
  assert.deepEqual(tips, ['普攻够不到，点怪追击'])
  assert.equal(g.training.damage, 0)
  assert.equal(dist(g.p, start), 0)
  assert.equal(g.path.length, 0)
  assert.equal(g.focus, null)
  assert.ok(!('chaseExplained' in toSave(g.p).hero))
})

test('近身命中、远处无人、休眠和已倒下的敌人均不触发追击提示', () => {
  const { g, e, tips } = practice(3.6)
  g.attack({})
  assert.ok(g.training.damage > 0)
  e.x = g.p.x + 9
  advance(g, 60, { attack: true })
  Object.assign(e, { x: g.p.x + 5, elite: 'fox' })
  g.attack({})
  Object.assign(e, { dead: true, elite: false })
  g.attack({})
  assert.deepEqual(tips, [])
})

test('武士自动选敌和手动点怪在近战边界使用相同距离', () => {
  for (const tap of [true, false]) {
    const { g, e, tips } = practice(3.8)
    g.p.x = 0
    e.x = 3.8
    if (tap) g.click(e)
    g.attack({})
    assert.ok(g.training.damage > 0)
    assert.deepEqual(tips, [])
  }
})

test('点敌追击后松开摇杆不会恢复旧路径，重新点敌才继续靠近并出手', () => {
  const { g, e } = practice(6)
  g.click(e)
  advance(g, 6)
  assert.equal(g.focus, e)
  assert.ok(dist(g.p, e) < 6)
  advance(g, 12, { dir: -Math.PI / 2 })
  const distance = dist(g.p, e)
  assert.ok(distance > 6)
  assert.equal(g.focus, null)
  assert.equal(g.path.length, 0)
  advance(g, 60)
  assert.equal(dist(g.p, e), distance)
  assert.equal(g.training.damage, 0)
  g.click(e)
  advance(g, 60)
  assert.ok(g.training.damage > 0)
})

test('手动闪避沿输入方向离开追击路线，闪避后不会自动折返', () => {
  const { g, e } = practice(6)
  const start = pt(g.p.x, g.p.z)
  g.click(e)
  g.use('dash', 0)
  assert.equal(g.focus, null)
  advance(g, 60)
  assert.equal(g.p.x, start.x)
  assert.ok(g.p.z > start.z + 4)
  assert.equal(g.training.damage, 0)
})

test('守岭兽结盾即解除锁定，误点护盾不会中断已选的入阵路线', () => {
  const g = new Game()
  const b = g.boss
  Object.assign(g.p, { x: b.x - 4, z: b.z, bell: true, job: 'warrior' })
  g.bossActive = true
  g.click(b)
  assert.equal(g.focus, b)
  g.harm(b, b.max)
  assert.ok(g.seal)
  assert.equal(g.focus, null)
  assert.equal(g.target, null)
  assert.equal(g.path.length, 0)
  g.go(g.seal)
  const path = g.path
  assert.ok(path.length)
  g.click(b)
  assert.equal(g.path, path)
  assert.equal(g.focus, null)
  advance(g, 90)
  assert.equal(g.seal, null)
})

test('追击目标回到出生点时停止追击，另一个敌人重置不影响新目标', () => {
  const { g, e } = practice(6)
  g.click(e)
  g.reset(g.enemies[1])
  assert.equal(g.focus, e)
  g.reset(e)
  assert.equal(g.focus, null)
  assert.equal(g.path.length, 0)
})
