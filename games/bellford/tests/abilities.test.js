import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, fresh, readSave, toSave } from '../src/game.js'
import { currentBar, maxHP, power, maxMana } from '../src/abilities.js'
import {
  available,
  barFor,
  bindSkill,
  books,
  careerDefaults,
  communityLevel,
  jobs,
  presets,
  skills,
  skillTier,
  statsFor,
  validStats,
} from '../src/professions.js'
import { dist } from '../src/nav.js'

function advance(g, seconds) {
  for (let i = 0; i < Math.round(seconds * 60); i++) g.step(1 / 60)
}

// Three high-HP test creatures, two in front and one behind. Keep their AI
// and the game's real clocks running without letting them retaliate or roam.
function encounter(
  job,
  offsets = [
    [2, 0],
    [3, 0],
    [-2.5, 0],
  ],
) {
  const g = new Game()
  const p = { ...fresh(), level: 10, community: 80, x: 6, z: 16, job }
  g.start({ ...p, hp: maxHP(p) })
  for (const [i, e] of g.enemies.entries()) {
    if (!offsets[i]) {
      Object.assign(e, { dead: true, respawn: Infinity })
      continue
    }
    const [dx, dz] = offsets[i]
    const home = { x: p.x + dx, z: p.z + dz }
    Object.assign(e, { ...home, home, hp: 2000, max: 2000, cd: 120, speed: 0, roam: 120 })
  }
  return g
}

const ward = { bubble: 24, iron: 60, oracle: 30, castle: 38 }

// A successful return value alone is insufficient. Exercise every registered
// skill against a fresh world and verify a gameplay effect for each one.
for (const [job, ids] of Object.entries(books)) {
  for (const id of ids) {
    const s = skills[id]
    test(jobs[job][0] + ' · ' + s.name + ' 生效并消耗灵息、进入冷却', () => {
      const g = encounter(job)
      const [enemy] = g.enemies
      g.p.hp = 50
      const mana = g.mana
      assert.equal(g.cast(id), true)
      assert.equal(g.mana, mana - s.cost)
      assert.equal(g.skillCD[id], s.cd)
      assert.equal(g.p.mastery[id], 1)
      if (id in ward) {
        assert.equal(g.p.ward, ward[id])
      } else if (id === 'rage') {
        assert.ok(g.rage > 0)
        g.attack({})
        assert.ok(g.p.hp > 50 && enemy.hp < enemy.max)
      } else if (id === 'survey') {
        const ores = g.points.filter((n) => n.kind === 'ore')
        const nearest = ores.sort((a, b) => dist(g.p, a) - dist(g.p, b))[0]
        assert.equal(g.approach, nearest)
        advance(g, 3)
        assert.ok(g.p.ore > 0 && !g.visible(nearest))
      } else if (id === 'petal' || id === 'mend' || id === 'revive') {
        assert.ok(g.p.hp > 50)
      } else {
        if (id === 'meteor') {
          assert.equal(enemy.hp, enemy.max)
          advance(g, 0.7)
        }
        assert.ok(enemy.hp < enemy.max)
      }
    })
  }
}

test('战斗等级与社区等级独立解锁职业，宝宝始终可选', () => {
  const g = new Game()
  g.p.level = 9
  g.awardCommunity(79)
  assert.equal(communityLevel(g.p), 4)
  assert.equal(available(g.p, 'baby'), true)
  for (const job of [...Object.keys(presets), 'gardener', 'artisan', 'chess', 'billiards', 'cards']) {
    assert.equal(g.transfer(job), false)
    assert.equal(g.p.job, 'baby')
  }
  g.awardCommunity(1)
  assert.equal(communityLevel(g.p), 5)
  for (const job of ['gardener', 'artisan', 'chess', 'billiards', 'cards']) {
    assert.ok(g.transfer(job))
    assert.equal(g.p.job, job)
  }
  assert.equal(g.transfer('mage'), false)
  g.p.community = 0
  g.p.level = 10
  for (const job of Object.keys(presets)) {
    assert.ok(g.transfer(job))
    assert.equal(g.p.job, job)
  }
  assert.ok(g.transfer('baby'))
  assert.equal(g.transfer('unknown'), false)
})

test('配点执行总额、职业主属性和单项限制，转职保留生命比例与冷却', () => {
  const g = encounter('baby', [])
  g.p.hp /= 2
  assert.ok(g.cast('bubble'))
  const mana = g.mana
  for (const invalid of [
    [6, 7, 7, 7, 7],
    [7, 6, 6, 6, 6],
    [15, 5, 4, 5, 5],
    [10, 6.5, 6.5, 5, 6],
    [11, 7, 6, 5],
  ]) {
    assert.equal(validStats('warrior', invalid), false)
    assert.equal(g.transfer('warrior', invalid), false)
    assert.equal(g.p.job, 'baby')
  }
  const build = [12, 7, 5, 4, 6]
  const previous = maxHP(g.p)
  assert.ok(g.transfer('warrior', build))
  assert.deepEqual(statsFor(g.p), build)
  assert.ok(maxHP(g.p) > previous)
  assert.equal(g.p.hp, maxHP(g.p) / 2)
  assert.ok(g.mana <= mana && g.mana <= maxMana(g.p))
  assert.ok(g.transfer('baby'))
  assert.equal(g.cast('bubble'), false)
  assert.ok(g.transfer('warrior'))
  assert.deepEqual(statsFor(g.p), build)
})

test('交战、矿车事件、守岭兽战斗、倒地期间禁止转职', () => {
  const g = encounter('hunter')
  g.hurt(9)
  assert.ok(g.combat)
  assert.equal(g.transfer('mage'), false)
  g.combat = 0
  g.wave = 1
  assert.equal(g.transfer('mage'), false)
  g.wave = 0
  g.bossActive = true
  assert.equal(g.transfer('mage'), false)
  g.bossActive = false
  g.p.hp = 0
  assert.equal(g.transfer('mage'), false)
  assert.equal(g.p.job, 'hunter')
})

test('目标缺失、灵息不足、跨职业、技能冷却时均不多收费用和熟练度', () => {
  const g = encounter('mage', [])
  const mana = g.mana
  assert.equal(g.cast('ice'), false)
  assert.equal(g.cast('bubble'), false)
  assert.equal(g.mana, mana)
  g.mana = 0
  assert.equal(g.cast('mend'), false)
  assert.deepEqual(g.p.mastery, {})
  assert.deepEqual(g.skillCD, {})
  advance(g, 3)
  assert.ok(g.cast('mend'))
  assert.equal(g.p.ward, 32)
  advance(g, 0.5)
  const remaining = g.mana
  assert.equal(g.cast('mend'), false)
  assert.equal(g.mana, remaining)
  assert.equal(g.p.mastery.mend, 1)
})

test('雪棱减速后引雷碎冰，额外伤害只作用于结冰目标', () => {
  const g = encounter('mage')
  const [frozen, plain] = g.enemies
  g.cast('ice')
  assert.ok(frozen.ice > g.p.time && frozen.slow > g.p.time)
  advance(g, 0.3)
  const hp = frozen.hp
  assert.ok(g.cast('spark'))
  assert.equal(frozen.ice, 0)
  assert.equal(frozen.slow, 0)
  advance(g, 0.19)
  assert.ok(plain.hp < plain.max)
  assert.ok(hp - frozen.hp > plain.max - plain.hp)
})

test('火萤即时命中后灼烧三次，旧的灼烧不会跟到重生的怪物', () => {
  const g = encounter('mage')
  const [e] = g.enemies
  g.cast('ember')
  let remaining = e.hp
  for (let i = 0; i < 3; i++) {
    advance(g, 0.85)
    assert.ok(e.hp < remaining)
    remaining = e.hp
  }
  advance(g, 0.85)
  assert.equal(e.hp, remaining)
  g.cast('flare')
  g.reset(e)
  advance(g, 2.5)
  assert.equal(e.hp, e.max)
})

test('守岭兽结盾后免疫已排队的灼烧与新的定向法术，破盾后可再次命中', () => {
  const g = encounter('mage', [])
  const b = g.boss
  g.p.bell = true
  Object.assign(g.p, { x: b.x - 4, z: b.z })
  Object.assign(b, { dead: false, cd: 90, speed: 0 })
  g.bossActive = true
  assert.ok(g.cast('ember'))
  g.harm(b, b.max)
  assert.ok(g.seal)
  const hp = b.hp
  advance(g, 1)
  assert.equal(g.cast('ice'), false)
  assert.equal(b.hp, hp)
  Object.assign(g.p, { x: g.seal.x, z: g.seal.z })
  advance(g, 0.42)
  assert.equal(g.seal, null)
  assert.ok(g.cast('ice'))
  assert.ok(b.hp < hp)
})

test('近身挥击只打前方，猎人日轮补两道光羽，枪手普攻双响', () => {
  const g = encounter('warrior')
  const [a, b, behind] = g.enemies
  g.attack({})
  assert.ok(a.hp < a.max && b.hp < b.max)
  assert.equal(behind.hp, behind.max)
  assert.equal(g.shots.length, 0)
  const hunter = encounter('hunter')
  assert.ok(hunter.cast('oracle'))
  hunter.attack({})
  assert.equal(hunter.shots.length, 3)
  const gunner = encounter('gunner')
  gunner.attack({})
  assert.equal(gunner.shots.length, 2)
})

test('震波核清除附近敌弹，保留己方与远处灵弹', () => {
  const g = encounter('gunner')
  g.fire(g.p, 0, 5, false)
  g.fire(g.p, 0, 5, true)
  g.fire({ x: g.p.x + 8, z: g.p.z }, 0, 5, true)
  const [friend, , far] = g.shots
  assert.ok(g.cast('sonic'))
  assert.deepEqual(g.shots, [friend, far])
  assert.ok(g.enemies[0].slow > g.p.time)
})

test('旋击三轮跟随玩家，后来进入范围的目标只吃到后两轮伤害', () => {
  const g = encounter('warrior', [
    [2, 0],
    [6, 0],
  ])
  const [first, second] = g.enemies
  g.cast('whirl')
  const hit = first.max - first.hp
  assert.equal(second.hp, second.max)
  g.p.x += 2
  advance(g, 0.8)
  assert.equal(first.max - first.hp, 3 * hit)
  assert.equal(second.max - second.hp, 2 * hit)
})

test('熟练度在 5 次和 15 次进阶，提升伤害，15 次封顶', () => {
  const g = encounter('gunner', [[2, 0]])
  const [target] = g.enemies
  // Keep all sixteen casts on a single target without luck-based criticals.
  assert.ok(g.transfer('gunner', [6, 10, 9, 6, 3]))
  target.hp = target.max = 5000
  const damage = []
  for (let i = 1; i <= 16; i++) {
    const hp = target.hp
    assert.ok(g.cast('focus'))
    damage.push(hp - target.hp)
    assert.equal(skillTier(g.p, 'focus'), i < 5 ? 1 : i < 15 ? 2 : 3)
    advance(g, 3.1)
  }
  assert.equal(g.p.mastery.focus, 15)
  assert.ok(damage[5] > damage[0] && damage[15] > damage[5])
})

test('护盾优先吸收伤害，上限 100，溢出的伤害扣除生命', () => {
  const g = encounter('baby', [])
  g.restoreWard(93)
  assert.ok(g.cast('bubble'))
  assert.equal(g.p.ward, 100)
  const hp = g.p.hp
  g.hurt(40)
  assert.equal(g.p.ward, 60)
  assert.equal(g.p.hp, hp)
  advance(g, 0.5)
  g.hurt(70)
  assert.equal(g.p.ward, 0)
  assert.equal(g.p.hp, hp - 10)
})

test('果农采药和工匠采矿各多收两份，社区经验只记成功采集', () => {
  for (const [job, kind] of [
    ['artisan', 'ore'],
    ['gardener', 'herb'],
  ]) {
    for (const actual of [job, 'baby']) {
      const g = encounter(actual, [])
      const item = g.points.find((n) => n.kind === kind)
      const before = g.p.community
      g.interact(item)
      const awarded = g.p.community
      g.interact(item)
      assert.equal(g.p[kind], actual === job ? 4 : 2)
      assert.ok(awarded > before)
      assert.equal(g.p.community, awarded)
      if (kind === 'ore') assert.equal(g.p.practice.mining, 1)
    }
  }
})

test('缠根定身后解除，目标恢复追击', () => {
  const g = encounter('gardener', [[4, 0]])
  const [e] = g.enemies
  e.speed = 1
  const x = e.x
  g.cast('root')
  advance(g, 2)
  assert.equal(e.x, x)
  advance(g, 1)
  assert.ok(e.x < x)
})

test('千里眼七秒内给后续伤害加成，超时后清除', () => {
  const g = encounter('hunter')
  const [e] = g.enemies
  g.cast('sight')
  const hp = e.hp
  g.harm(e, 100)
  assert.equal(hp - e.hp, 130)
  advance(g, 7.1)
  g.harm(e, 100)
  assert.equal(hp - e.hp, 230)
})

test('折光在两只山怪间弹跳五次，跳跳星不会重复伤害目标', () => {
  for (const [job, id, n, m] of [
    ['billiards', 'bank', 3, 2],
    ['baby', 'skip', 1, 1],
  ]) {
    const g = encounter(job, [
      [2, 0],
      [3, 0],
    ])
    const [a, b] = g.enemies
    g.cast(id)
    const hit = a.max - a.hp
    advance(g, 0.9)
    assert.equal(a.max - a.hp, n * hit)
    assert.equal(b.max - b.hp, m * hit)
  }
})

test('牌客出牌依次触发回血、重击与减速，第四次回到第一种花色', () => {
  const g = encounter('cards', [[3, 0]])
  const [e] = g.enemies
  g.p.hp = 50
  assert.ok(g.cast('deal'))
  const normal = e.max - e.hp
  assert.equal(g.p.hp, 68)
  advance(g, 2.1)
  const hp = e.hp
  assert.ok(g.cast('deal'))
  assert.ok(hp - e.hp > normal)
  assert.equal(g.p.hp, 68)
  advance(g, 2.1)
  assert.ok(g.cast('deal'))
  assert.ok(e.slow > g.p.time)
  advance(g, 2.1)
  assert.ok(g.cast('deal'))
  assert.equal(g.p.hp, 86)
})

test('猎人标记后优先追击被标记者，目标倒下后再追别的山怪', () => {
  const g = encounter('hunter')
  const [near, marked] = g.enemies
  g.target = marked
  assert.ok(g.cast('sight'))
  advance(g, 0.3)
  g.target = near
  marked.hp = 1
  assert.ok(g.cast('frenzy'))
  assert.ok(marked.dead)
  assert.equal(near.hp, near.max)
  advance(g, 0.24)
  assert.ok(near.hp < near.max)
})

test('远处点选目标后武士近身，猎人在攻击距离内可原地出手', () => {
  const g = encounter('warrior', [[7, 0]])
  const [e] = g.enemies
  g.click(e)
  advance(g, 0.2)
  assert.equal(e.hp, e.max)
  advance(g, 1.1)
  assert.ok(dist(e, g.p) <= 3.8 && e.hp < e.max)
  const hunter = encounter('hunter', [[11, 0]])
  const ordinary = encounter('baby', [[11, 0]])
  hunter.attack({})
  ordinary.attack({})
  assert.equal(hunter.shots.length, 1)
  assert.equal(ordinary.shots.length, 0)
})

test('旧版存档保留原进度并分配初始职业，拒绝越级职业和损坏的配点、熟练度', () => {
  const save = toSave({ ...fresh('桃枝'), level: 7, coin: 333 })
  save.version = 1
  for (const key of Object.keys(careerDefaults())) delete save.hero[key]
  const p = readSave(JSON.stringify(save))
  assert.equal(p.name, '桃枝')
  assert.equal(p.coin, 333)
  assert.equal(p.level, 7)
  assert.equal(p.job, 'baby')
  assert.deepEqual(p.mastery, {})
  for (const invalid of [
    { job: 'hunter' },
    { job: 'chess' },
    { job: 'unknown' },
    { ward: 101 },
    { mastery: { ice: 16 } },
    { mastery: { nonsense: 1 } },
    { builds: { warrior: [5, 8, 8, 8, 5] } },
    { practice: { mining: 10 } },
  ])
    assert.throws(() => readSave(toSave({ ...p, ...invalid })), /存档/)
})

test('自定义技能栏与属性、职业、熟练度随存档保留，不接受串职业或重复技能', () => {
  const g = encounter('mage')
  assert.ok(bindSkill(g.p, 'meteor', 1))
  assert.ok(bindSkill(g.p, 'ice', 2))
  assert.equal(currentBar(g)[2], 'ice')
  const full = [...currentBar(g)]
  for (g.page = 1; g.page <= 2; g.page++) full.push(...currentBar(g))
  assert.deepEqual(full.sort(), [...books.mage].sort())
  g.p.builds.mage = [5, 6, 6, 12, 5]
  assert.ok(g.cast('ice'))
  const restore = () => readSave(JSON.stringify(toSave(g.p)))
  const p = restore()
  assert.equal(power(p), power(g.p))
  assert.equal(p.job, 'mage')
  assert.equal(p.mastery.ice, 1)
  assert.deepEqual(statsFor(p), g.p.builds.mage)
  assert.deepEqual(barFor(p), barFor(g.p))
  g.p.bars.mage[0] = 'rage'
  assert.throws(restore, /存档/)
  g.p.bars.mage[0] = 'ice'
  assert.throws(restore, /存档/)
})

test('基础修习按已升级次数分配，每项限五级，保存并可脱战免费重置', () => {
  const g = encounter('mage')
  const good = [0, 0, 5, 4, 0, 0]
  assert.equal(g.allot([0, 0, 6, 3, 0, 0]), false)
  assert.equal(g.allot([0, 0, 5, 5, 0, 0]), false)
  assert.equal(g.allot(good), true)
  assert.deepEqual(readSave(JSON.stringify(toSave(g.p))).talents, good)
  assert.equal(g.cast('ice'), true)
  assert.equal(g.skillCD.ice, skills.ice.cd * 0.85)
  const plain = encounter('mage')
  plain.cast('ice')
  assert.ok(g.enemies[0].hp < plain.enemies[0].hp)
  const empty = [0, 0, 0, 0, 0, 0]
  assert.equal(g.allot(empty), false)
  g.home(true)
  assert.ok(g.allot(empty))
  assert.throws(() => readSave(toSave({ ...g.p, talents: [-1, 0, 0, 0, 0, 0] })), /存档/)
  assert.throws(() => readSave(toSave({ ...g.p, talents: [6, 0, 0, 0, 0, 0] })), /存档/)
})

test('近身、远攻、愈合、洞察改变实战结果', () => {
  for (const job of ['warrior', 'hunter']) {
    const a = encounter(job),
      b = encounter(job)
    a.allot([3, 3, 0, 0, 0, 3])
    a.attack({})
    b.attack({})
    advance(a, 0.15)
    advance(b, 0.15)
    assert.ok(a.enemies[0].hp < b.enemies[0].hp)
    a.critCount = b.critCount = 20
    const prev = a.enemies[0].hp
    a.harm(a.enemies[0], 10)
    assert.equal(prev - a.enemies[0].hp, 18)
  }
  const calm = encounter('baby', [])
  calm.allot([0, 0, 0, 0, 4, 0])
  calm.p.hp = 30
  advance(calm, 1)
  assert.ok(Math.abs(calm.p.hp - 36) < 0.001)
})

test('演武场的试用进度、伤害和熟练度不会写入主线', async () => {
  const { trainingGround } = await import('../src/training.js')
  const g = encounter('baby', [])
  const before = JSON.stringify(g.p)
  const events = []
  const arena = trainingGround(g.nav, (t) => events.push(t), g.p, 'mage', presets.mage)
  assert.ok(arena.cast('ice'))
  arena.queued = 'spark'
  advance(arena, 11)
  assert.equal(arena.mana, maxMana(arena.p))
  assert.ok(arena.training.damage > 0)
  assert.equal(arena.p.mastery.spark, 1)
  assert.ok(!events.includes('save'))
  assert.equal(JSON.stringify(g.p), before)
})
