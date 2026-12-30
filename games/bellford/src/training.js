import { Game, fresh, maxHP } from './game.js'
import { freezeSeconds, maxMana, validTarget } from './abilities.js'
import { skills } from './professions.js'
import { dist, pt } from './nav.js'

// A separate simulation lets a player try locked careers without altering
// a single encounter, timer, pending reward or autosave in the adventure.
export function trainingGround(nav, emit, hero, job, build, lesson = '') {
  const g = new Game(nav.obstacles, (type, arg) => {
    if (['float', 'ring', 'spell', 'sfx', 'toast'].includes(type)) emit(type, arg)
  })
  const p = g.p
  const origin = g.nav.nearest(pt(6, 16))
  Object.assign(p, origin, {
    name: hero.name,
    job,
    level: Math.max(10, hero.level),
    talents: [...hero.talents],
    community: 80,
    charm: hero.charm,
    charms: [hero.charm],
  })
  if (build) p.builds[job] = [...build]
  if (hero.bars[job]) p.bars[job] = [...hero.bars[job]]
  p.hp = maxHP(p)
  g.mana = maxMana(p)
  p.angle = 0
  g.training = { ...origin, damage: 0, breaks: 0, shatters: 0, lesson: job === 'mage' ? lesson : '' }
  p.mastery = { ...hero.mastery }
  g.walkers = []
  g.npcs = []
  g.points = [
    {
      ...g.nav.nearest(pt(origin.x - 4, origin.z)),
      id: 'sample',
      kind: 'ore',
      name: '样本矿脉',
      action: '采矿',
    },
  ]
  const spots = [
    [0, 2.6],
    [-3.5, 4],
    [3.5, 4],
    [0, 6.7],
  ]
  for (const [i, e] of g.enemies.entries()) {
    e.dead = i >= spots.length
    if (e.dead) continue
    const [x, z] = spots[i]
    const o = g.nav.nearest(pt(origin.x + x, origin.z + z))
    Object.assign(e, o, { home: o, name: '练习露团', hp: 1500, max: 1500, angle: Math.PI, aggro: true })
  }
  return g
}

// Read the simulation on every HUD refresh. The clock follows game time, so
// pausing, missing a target or changing pages cannot advance the exercise.
export function iceLesson(g) {
  const { p, training: t } = g
  if (!t?.lesson) return null
  if (t.shatters) {
    const result = t.lesson === 'solo' ? '独立完成' : '碎冰成功'
    return { text: result + ' · 这一击 ' + t.lastHit + ' 伤害', done: true }
  }
  if (t.lesson === 'solo') return { text: '独立试招 · 打出一次碎冰' }
  const targets = g.enemies.filter(e => validTarget(g, e))
  const frozen = targets.filter(e => e.ice > p.time)
  const id = frozen.length ? 'spark' : 'ice'
  const skill = skills[id]
  const reachable = (frozen.length ? frozen : targets).filter(e => dist(e, p) <= skill.range)
  const remaining = frozen.length ? Math.max(...(reachable.length ? reachable : frozen).map(e => e.ice)) - p.time : 0
  const clock = remaining / freezeSeconds
  if (!reachable.length) return { text: frozen.length ? '走近带冰圈的露团' : '先靠近一只练习露团', clock }
  if (!g.bar.includes(id)) return { text: '点「换页」找到' + skill.name, hint: 'cycle', clock }
  if (g.skillCD[id] > 0) return { text: skill.name + '冷却中 · ' + g.skillCD[id].toFixed(1) + ' 秒', clock }
  if (g.mana < skill.cost) return { text: '灵息恢复后再用' + skill.name, clock }
  if (frozen.length) {
    const text = '冰结 ' + remaining.toFixed(1) + ' 秒 · 用引雷碎冰'
    return { text, clock, hint: g.castDelay > 0 ? null : id }
  }
  const thawed = targets.some(e => e.ice > 0)
  const text = thawed ? '冰已化 · 再用一次雪棱' :
    g.skillCD.spark > 0 ? '顺序反了 · 先用雪棱' : '先用雪棱冻住露团'
  return { text, hint: g.castDelay > 0 ? null : id }
}
