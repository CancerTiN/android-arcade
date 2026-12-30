import { dist, angle, pt } from './nav.js'
import {
  skills,
  skillTier,
  books,
  barFor,
  statsFor,
  jobs,
  available,
  validStats,
  communityLevel,
} from './professions.js'

export const maxHP = (p) =>
  110 +
  13 * (p.level - 1) +
  18 * p.coat +
  (p.tea ? 22 : 0) +
  (p.job === 'warrior' ? 38 : 0) +
  (statsFor(p)[0] - 6) * 5
export const power = (p) =>
  15 + 3 * (p.level - 1) + 6 * p.staff + (p.bell ? 3 : 0) + (p.job === 'mage' ? 4 : 0) + (statsFor(p)[2] - 6)
export const maxMana = (p) => 100 + (statsFor(p)[3] - 6) * 5
export const validTarget = (g, e) => e && !e.dead && !g.dormant(e) && !(e.boss && g.seal)
export const freezeSeconds = 4
const targets = (g, center, r) =>
  g.enemies
    .filter((e) => validTarget(g, e) && dist(center, e) <= r)
    .sort((a, b) => dist(center, a) - dist(center, b))
const pos = (o) => pt(o.x, o.z)
const facing = (p, e, a) => Math.cos(angle(p, e) - a)
const tints = { mage: 0x87eaff, gunner: 0xffb358, hunter: 0xb6ff9f }
const fx = (g, style, color, o, r, dir = 0, time = 0.55) =>
  g.emit('spell', { ...pos(o), style, color, angle: dir, radius: r, time })

function resetMagic(g) {
  g.pendingSkills = []
  g.queued = null
  g.rage = g.oracle = g.card = g.page = g.castDelay = 0
  g.p.charge = 0
  g.skillCD = {}
}
export function initSkills(g) {
  resetMagic(g)
  g.mana = maxMana(g.p)
}
export function awardCommunity(g, n) {
  const p = g.p,
    before = communityLevel(p)
  p.community += n
  if (communityLevel(p) > before) {
    const unlocked = before < 5 && communityLevel(p) >= 5
    g.say(unlocked ? '社区 5 级 · 可选生产、娱乐职业' : '社区等级提升至 ' + communityLevel(p))
    fx(g, 'level', '#adecca', p, 2.2)
  }
}
export function transfer(g, job, build) {
  const p = g.p
  if (g.combat || g.wave || g.bossActive || p.hp <= 0) {
    g.say('先脱离战斗再转职')
    return false
  }
  if (!available(p, job)) {
    g.say('等级不足，可以先在演武场试用')
    return false
  }
  if (build && !validStats(job, build)) {
    g.say('请分配完 34 点属性')
    return false
  }
  const ratio = p.hp / maxHP(p)
  if (build) p.builds[job] = [...build]
  g.cancel()
  g.target = null
  p.job = job
  p.hp = Math.min(maxHP(p), maxHP(p) * ratio)
  const mana = g.mana,
    cd = g.skillCD
  initSkills(g)
  g.skillCD = cd
  g.mana = Math.min(mana, maxMana(p))
  fx(g, 'level', jobs[job][4], p, 3.2, 0, 0.95)
  g.say('当前职业 · ' + jobs[job][0])
  g.sfx('level')
  g.save()
  return true
}
export function currentBar(g) {
  const ids = books[g.p.job]
  const base = barFor(g.p)
  if (!g.page) return base
  return ids.filter((id) => !base.includes(id)).slice((g.page - 1) * 4, g.page * 4)
}
export function tickSkills(g, dt) {
  const p = g.p
  g.mana = Math.min(maxMana(p), g.mana + dt * ((g.combat ? 4 : 12) + (statsFor(p)[3] - 6) * 0.45))
  for (const k of ['rage', 'oracle', 'castDelay']) g[k] = Math.max(0, g[k] - dt)
  p.charge = Math.max(0, p.charge - 2.5 * dt)
  for (const k in g.skillCD) g.skillCD[k] = Math.max(0, g.skillCD[k] - dt)
  if (g.queued && !g.castDelay) {
    const id = g.queued
    g.queued = null
    cast(g, id)
  }
  const due = g.pendingSkills.filter((s) => (s.when -= dt) <= 0)
  g.pendingSkills = g.pendingSkills.filter((s) => s.when > 0)
  for (const s of due) s.run()
}
export function basic(g, dir) {
  const p = g.p,
    job = p.job,
    melee = job === 'warrior'
  const haste = 1 + (statsFor(p)[1] - 6) * 0.035
  g.cd.bolt = (job === 'hunter' ? 0.38 : melee ? 0.52 : 0.48) / haste / (g.rage ? 1.6 : 1)
  const d = power(p) * (melee ? 1 + p.talents[0] * 0.05 : 1 + p.talents[1] * 0.04),
    split = (p.charm === 0 && p.shots % 3 === 0) || g.oracle > 0
  if (melee) {
    const swings = targets(g, p, 3.8).filter((e) => facing(p, e, dir) > -0.15)
    if (swings.length) g.refundMana()
    if (swings.length && g.rage) g.heal(6)
    for (const e of swings) g.harm(e, Math.round(d * (split ? 2.1 : 1.4)))
    fx(g, 'slash', split ? '#ffe290' : '#ffac85', p, 3.7, dir, 0.32)
    return
  }
  function shot(offset, scale) {
    g.fire(
      p,
      dir + offset,
      Math.round(d * scale),
      false,
      job === 'hunter' ? 24 : 18,
      job === 'hunter' ? 12 : 10,
    )
    g.shots.at(-1).color = tints[job] ?? 0xffed86
  }
  if (job === 'gunner') {
    shot(0.035, 0.56)
    shot(-0.035, 0.56)
  } else shot(0, job === 'hunter' ? 0.94 : 1)
  if (split) {
    shot(0.14, 0.75)
    shot(-0.14, 0.75)
  }
}

export function cast(g, id) {
  const p = g.p,
    s = skills[id]
  if (!s || s.job !== p.job || p.hp <= 0 || g.castDelay > 0) return false
  if (g.skillCD[id] > 0) {
    g.say(s.name + ' · 还需 ' + Math.ceil(g.skillCD[id]) + ' 秒')
    return false
  }
  if (g.mana < s.cost) {
    g.say('灵息不足，普攻命中可恢复')
    return false
  }
  const marked = (e) => e.mark > p.time
  const list = targets(g, p, s.range)
  const target = [g.focus, g.target].find((e) => list.includes(e)) ?? list[0]
  if (s.range && !target) {
    g.say('射程内没有可选目标')
    return false
  }
  const ore =
    id === 'survey' &&
    g.points.filter((n) => n.kind === 'ore' && g.visible(n)).sort((a, b) => dist(p, a) - dist(p, b))[0]
  if (id === 'survey' && !ore) {
    g.say('周围矿脉已采空，稍后再试')
    return false
  }
  g.mana -= s.cost
  g.skillCD[id] = s.cd * (1 - p.talents[2] * 0.03)
  g.castDelay = 0.22
  const tier = skillTier(p, id)
  const strength = power(p) * (1 + (tier - 1) * 0.12) * (1 + p.talents[3] * 0.04)
  p.mastery[id] = Math.min(15, (p.mastery[id] || 0) + 1)
  if (tier !== skillTier(p, id)) g.say(s.name + ' · 练至 ' + skillTier(p, id) + ' 阶')
  p.attack = 1
  if (target) {
    p.angle = angle(p, target)
    g.target = target
  }
  if (p.job === 'hunter') p.charge = 1
  const dir = p.angle,
    center = pos(target || p)
  g.sfx(s.style === 'heal' ? 'buy' : s.style === 'arrow' ? 'bolt' : 'bloom')
  g.label(p, s.name, s.color)
  const paint = (o, r = 1.8, style = s.style) =>
    fx(g, style, style === s.style ? s.color : '#ffebaa', o, r, dir)
  const later = (when, run) => g.pendingSkills.push({ when, run })
  const repeat = (n, delay, run, wait = 0) => {
    for (let i = 0; i < n; i++) {
      const t = wait + i * delay
      if (t) later(t, () => run(i))
      else run(i)
    }
  }
  const damage = (e, k) => {
    if (!validTarget(g, e)) return
    const shatter = s.style === 'storm' && e.ice > p.time
    if (shatter) {
      e.ice = e.slow = 0
      k += 1.65
      paint(e, 2, 'level')
      g.label(e, '碎冰', '#bbfaff')
      g.sfx('level')
    }
    const before = g.training?.damage
    g.harm(e, Math.max(1, Math.round(strength * k)))
    // A chain can reach the frozen enemy on a later bounce. Credit the
    // actual hit, including criticals, instead of counting button presses.
    if (shatter && g.training && g.training.damage > before) {
      g.training.shatters++
      g.training.lastHit = g.training.damage - before
    }
  }
  const dot = (e, n) => {
    const life = e.life
    repeat(
      n,
      0.8,
      () => {
        if (e.life === life && validTarget(g, e)) {
          paint(e, 1)
          damage(e, 0.42)
        }
      },
      0.8,
    )
  }
  const hit = (e, k) => {
    damage(e, k)
    if (!validTarget(g, e)) return
    if (s.style === 'frost') e.ice = e.slow = p.time + freezeSeconds
    if (s.style === 'fire') dot(e, 3)
    if (id === 'net' || id === 'root') e.root = p.time + (e.elite ? 0.6 : 2.5)
    if (['hammer', 'sight', 'prism'].includes(id)) e.mark = p.time + 7
    if (id === 'sonic') e.slow = p.time + 3
  }
  function area(o, r, k) {
    paint(o, r)
    for (const e of targets(g, o, r)) hit(e, typeof k === 'function' ? k(e) : k)
  }
  function chain(n, k, bounce) {
    let at = target
    const seen = new Set()
    repeat(n, 0.15, () => {
      if (!at) return
      const origin = pos(at)
      seen.add(at)
      if (validTarget(g, at)) {
        paint(at, 1.65)
        hit(at, k)
      }
      at = targets(g, origin, 5.5).find((e) => e !== at && (bounce || !seen.has(e)))
    })
  }
  function guard(value) {
    g.restoreWard(value + 4 * (tier - 1))
    paint(p, 2.2)
  }
  const clear = () => {
    g.shots = g.shots.filter((b) => !b.enemy || dist(p, b) > 6)
  }
  switch (id) {
    case 'bubble':
      guard(24)
      break
    case 'skip':
      chain(3, 1.2)
      break
    case 'crescent':
    case 'thread':
    case 'prism':
      paint(p, s.range)
      for (const e of list)
        if (
          facing(p, e, dir) > 0 &&
          Math.abs(Math.sin(angle(p, e) - dir) * dist(p, e)) < (id === 'crescent' ? 2.4 : 1.25)
        )
          hit(e, id === 'prism' ? 1.8 : 2.5)
      break
    case 'iron':
      guard(60)
      g.invuln = 1.4
      break
    case 'rage':
      paint(p, 3)
      g.rage = 5 + tier
      break
    case 'whirl':
      repeat(3, 0.36, () => area(p, 4.6, 1.05))
      break
    case 'draw':
      paint(target)
      hit(target, 1.8 + (1.2 * target.hp) / target.max)
      break
    case 'sight':
      paint(target)
      hit(target, 1.75)
      break
    case 'flock':
    case 'floe':
    case 'blaze': {
      paint(p, 4)
      const group = list.filter((e) => facing(p, e, dir) > 0.55).slice(0, id === 'flock' ? 5 : Infinity)
      for (const e of group) {
        paint(e, 1.35)
        hit(e, id === 'flock' ? 2.6 : 2)
      }
      break
    }
    case 'seek':
    case 'frenzy':
    case 'echo':
      repeat(id === 'seek' ? 3 : id === 'frenzy' ? 6 : 8, id === 'echo' ? 0.1 : 0.21, () => {
        const nearby = targets(g, p, s.range)
        const e = (id === 'frenzy' && nearby.find(marked)) || (nearby.includes(target) && target) || nearby[0]
        if (e) {
          paint(e, 1.35)
          hit(e, id === 'seek' ? 1 : id === 'echo' ? 0.51 : 0.8)
        }
      })
      break
    case 'shower':
      repeat(3, 0.55, () => area(center, 4, 1.18))
      break
    case 'lament':
      paint(target)
      hit(target, 1.4)
      target.slow = p.time + 4
      dot(target, 5)
      break
    case 'oracle':
      guard(30)
      g.oracle = 6
      break
    case 'ice':
    case 'ember':
    case 'focus':
      paint(target)
      hit(target, id === 'focus' ? 3 : id === 'ice' ? 1.6 : 1.3)
      break
    case 'spark':
      chain(4, 1.75)
      break
    case 'mend':
      if (p.hp >= maxHP(p)) guard(32)
      else {
        paint(p, 2.5)
        g.heal(Math.round(maxHP(p) * (0.32 + 0.03 * (tier - 1))))
      }
      break
    case 'flare':
      area(center, 3.2, 2.3)
      break
    case 'beacon':
      repeat(3, 0.6, () => area(center, 3, 1.05))
      break
    case 'blizzard':
      repeat(4, 0.6, () => area(center, 5.2, 0.85))
      break
    case 'meteor':
      paint(center, 4, 'trap')
      later(0.65, () => area(center, 4, 4.2))
      break
    case 'tempest':
      repeat(2, 0.45, () => area(center, 5.6, 2))
      break
    case 'sonic':
      area(p, 6, 2)
      clear()
      break
    case 'nova':
      repeat(2, 0.5, (i) => area(center, 3 + i, 1.75))
      break
    case 'survey':
      paint(ore)
      g.click(ore)
      break
    case 'hammer':
      area(p, 5, 2.2)
      break
    case 'root':
      area(center, 4, 1.85)
      break
    case 'petal':
      repeat(4, 1, () => {
        paint(p)
        g.heal(Math.round(maxHP(p) * (0.1 + 0.01 * (tier - 1))))
      })
      break
    case 'straight': {
      const echo = marked(target)
      paint(target)
      hit(target, 2.4)
      if (echo) later(0.25, () => damage(target, 1.2))
      else target.mark = p.time + 5
      break
    }
    case 'revive': {
      const trapped = targets(g, p, 13).filter((e) => e.root > p.time).length
      paint(p, 2)
      g.heal(Math.ceil(maxHP(p) * (0.22 + 0.06 * trapped + 0.03 * (tier - 1))))
      break
    }
    case 'trick':
      chain(2, 1.8)
      g.card = 1
      break
    case 'bank':
      chain(5, 1.35, true)
      break
    case 'clear':
      area(p, 5, (e) => (e.hp < e.max * 0.5 ? 4 : 2))
      break
    case 'net':
      repeat(3, 0.7, () => area(center, 4, 1))
      break
    case 'castle':
      guard(38)
      clear()
      break
    case 'deal': {
      const suit = g.card++ % 3
      paint(target)
      if (suit === 0) g.heal(18)
      if (suit === 2) target.slow = p.time + 4
      hit(target, suit === 1 ? 3.4 : 1.75)
      break
    }
    case 'royal':
      g.restoreWard(8 * targets(g, p, 5).length)
      area(p, 5, 2.5)
      break
  }
  return true
}
