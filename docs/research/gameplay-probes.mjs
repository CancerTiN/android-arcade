// 在仓库根目录执行 node docs/research/gameplay-probes.mjs。仅使用内存中的新角色。
// 记录当次运行结果，以便版本变更后重测。文档里的 3.1.0 数字不作为长期平衡约束。
import assert from 'node:assert/strict'
import { Game, fresh } from '../../games/bellford/src/game.js'
import { trainingGround } from '../../games/bellford/src/training.js'
import night from '../../games/nightwatch/assets/game.js'

const village = new Game()
const frame = 1 / 60
const practice = (job, emit = () => {}) => trainingGround(village.nav, emit, fresh('旅者'), job)
function castOrder(first, second, delay) {
  let breaks = 0
  const g = practice('mage', (type, detail) => {
    if (type === 'float' && detail.text === '碎冰') breaks++
  })
  assert.equal(g.enemies.filter(e => !e.dead).length, 4)
  assert.ok(g.cast(first))
  for (let i = 0; i < delay; ++i) g.step(frame)
  if (second) assert.ok(g.cast(second))
  for (let i = 0; i < 120; ++i) g.step(frame)
  return { first, second, seconds: second ? delay / 60 : null, damage: g.training.damage, shatters: breaks }
}
console.log('法师 · 四只练习露团，关闭自动普攻')
console.table([
  castOrder('ice', null, 30), castOrder('spark', null, 30),
  castOrder('ice', 'spark', 30), castOrder('spark', 'ice', 30), castOrder('ice', 'spark', 270),
])

function pursuit(distance, tap) {
  const g = practice('warrior')
  const [target, ...others] = g.enemies
  for (const other of others) other.dead = true
  target.x = g.p.x
  const start = g.p.z
  target.z = start + distance
  if (tap) g.click(target)
  for (let i = 0; i < 60; ++i) g.step(frame, { attack: !tap })
  return { distance, input: tap ? '点怪' : '持续普攻', advance: +(g.p.z - start).toFixed(2),
    damage: g.training.damage, shots: g.p.shots }
}
console.log('武士 · 单目标，摇杆静止，一秒')
console.table([3.6, 4.2, 5.2].flatMap(d => [pursuit(d, false), pursuit(d, true)]))

function replay(move) {
  const s = night.create(20261229)
  const log = []
  for (let i = 1; i <= 720 && s.mode === 'play'; i++) {
    const old = s.nextId
    night.step(s, ...move(i), frame)
    const seconds = +(i / 60).toFixed(2)
    for (const e of s.enemies.filter(e => e.id >= old)) {
      log.push({ frame: i, seconds, event: e.kind, seed: s.seed })
    }
    if (s.mode === 'level') {
      log.push({ frame: i, seconds, event: s.choices.join(' / '), seed: s.seed })
      assert.ok(night.choose(s, 0))
    }
  }
  return log
}
for (const [name, move] of Object.entries({
  原地: () => [0, 0],
  绕圈: i => [Math.cos(i / 55), Math.sin(i / 55)],
})) {
  const result = replay(move)
  assert.deepEqual(result, replay(move))
  console.log('夜巡小队 · ' + name + '，同一输入复跑两遍一致')
  console.table(result)
}
