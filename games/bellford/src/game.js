import { freshRecord, validRecord, recordDefeat, letters, reunited } from './chronicle.js'
import { pt, dist, shift, angle, Terrain } from './nav.js'
import {
  beasts,
  stops,
  spawns,
  locations,
  villagers,
  travelers,
  chapter,
  zoneOf,
  cart,
  zones,
  resources,
  charms,
} from './content.js'

import { books, careerDefaults, statsFor, validCareer, validTalents, skillTier } from './professions.js'
import {
  maxHP,
  maxMana,
  power,
  initSkills,
  tickSkills,
  cast,
  transfer,
  awardCommunity,
  basic,
  currentBar,
  validTarget,
} from './abilities.js'
export { maxHP, power } from './abilities.js'

const spawn = pt(-26, 16)
const duration = { bolt: 0.48, bloom: 4.2, dash: 1.7, potion: 6 }
const baseActor = { moving: false, hit: 0, attack: 0, angle: 0 }
const copyPos = (o) => pt(o.x, o.z)
const closest = (origin, arr, max = Infinity) => {
  let result = null
  for (const unit of arr) {
    const d = dist(origin, unit)
    if (d < max) {
      max = d
      result = unit
    }
  }
  return result
}
export const rankXP = (level) => (level < 10 ? 20 + (level - 1) * 2 : 85 + (level - 10) * 20)
export function fresh(name = '小渡', charm = 0) {
  return {
    ...spawn,
    ...careerDefaults(),
    name,
    level: 1,
    xp: 0,
    hp: 110,
    coin: 25,
    potion: 5,
    herb: 0,
    ore: 0,
    shard: 0,
    fish: 0,
    staff: 0,
    coat: 0,
    charm,
    charms: [charm],
    wind: 0,
    fox: false,
    rock: false,
    bell: false,
    victory: false,
    clear: false,
    lamps: [],
    cart: false,
    house: false,
    tea: false,
    chests: [],
    picked: {},
    visited: ['village'],
    kills: 0,
    ...freshRecord(),
    time: 0,
    trial: 0,
    wins: 0,
    shots: 0,
    companion: '',
    deaths: 0,
  }
}
export function recipe(p, k) {
  const n = p[k]
  if (n >= 4) return null
  return { coin: 20 + n * 22, ore: 1 + n, shard: 2 * n + 1 }
}
export function toSave(p) {
  const fields = Object.keys(fresh())
  return { version: 3, saved: Date.now(), hero: Object.fromEntries(fields.map((k) => [k, p[k]])) }
}
export function readSave(raw) {
  const data = typeof raw === 'string' ? JSON.parse(raw) : raw
  const p =
      [1, 2].includes(data?.version) && data.hero
        ? { ...data.hero, ...(data.version === 1 ? careerDefaults() : {}), ...freshRecord(data.hero) }
        : data?.hero,
    bad = () => {
      throw Error('存档格式不正确或版本不兼容')
    }
  if (![1, 2, 3].includes(data?.version) || !p || typeof p !== 'object') bad()
  for (const [k, v] of Object.entries(fresh())) {
    if (typeof v !== typeof p[k] || p[k] === null) bad()
    if (typeof v === 'number') {
      if (!Number.isFinite(p[k]) || Math.abs(p[k]) > 1e8) bad()
      if (k !== 'x' && k !== 'z' && p[k] < 0) bad()
      if (!['x', 'z', 'hp', 'time'].includes(k) && !Number.isInteger(p[k])) bad()
    }
    if (Array.isArray(v) && !Array.isArray(p[k])) bad()
  }
  if (!validCareer(p) || !validRecord(p)) bad()
  if (
    (p.fox && p.lamps.length < 2) ||
    (p.rock && !p.cart) ||
    (p.bell && (!p.fox || !p.rock || p.wind < 3)) ||
    (p.victory && !p.bell) ||
    (p.clear && !p.victory)
  )
    bad()
  if (
    !p.name.trim() ||
    p.name.length > 24 ||
    p.level < 1 ||
    p.level > 20 ||
    p.staff > 4 ||
    p.coat > 4 ||
    p.hp > maxHP(p) ||
    p.wind > 3 ||
    Math.abs(p.x) > 52 ||
    Math.abs(p.z) > 40
  )
    bad()
  if (
    p.charms.length > 4 ||
    new Set(p.charms).size !== p.charms.length ||
    !p.charms.includes(p.charm) ||
    p.charms.some((id) => !Number.isInteger(id) || !charms[id])
  )
    bad()
  if (
    p.lamps.some((id) => !['lamp0', 'lamp1', 'lamp2'].includes(id)) ||
    new Set(p.lamps).size !== p.lamps.length
  )
    bad()
  if (p.companion && !travelers.some((t) => t.id === p.companion)) bad()
  if (new Set(p.visited).size !== p.visited.length || new Set(p.chests).size !== p.chests.length) bad()
  if (p.visited.some((id) => typeof id !== 'string' || !Object.hasOwn(zones, id))) bad()
  if (p.chests.some((id) => !locations.some((n) => n.id === id && n.kind === 'chest'))) bad()
  if (
    Array.isArray(p.picked) ||
    Object.entries(p.picked).some(
      ([id, t]) => !Number.isFinite(t) || t < 0 || !locations.some((n) => n.id === id && n.kind !== 'chest'),
    )
  )
    bad()
  return toSave(p).hero
}

export class Game {
  constructor(obstacles = [], emit = () => {}) {
    this.nav = new Terrain(obstacles)
    this.emit = emit
    this.start(fresh())
  }
  start(save) {
    this.p = { ...baseActor, ...save, ...this.nav.nearest(save), kind: 'hero', angle: 0.25 }
    const p = this.p
    if (p.hp <= 0) Object.assign(p, spawn, { hp: maxHP(p) })
    initSkills(this)
    this.npcs = villagers.map((n) => ({
      ...baseActor,
      ...n,
      ...this.nav.nearest(n),
      angle: n.id === 'doctor' ? 1 : -0.4,
    }))
    this.walkers = travelers.map((n) => ({
      ...baseActor,
      ...n,
      kind: 'villager',
      walker: true,
      action: '交谈',
      routeIndex: 0,
      idle: 1,
      ...this.nav.nearest(pt(...n.route[0])),
      path: [],
      cool: 0,
    }))
    this.points = locations.map((n) => ({ ...n, ...this.nav.nearest(n) }))
    this.enemies = spawns.map((s, i) => {
      const [name, hp, atk, speed, xp, delay] = beasts[s.kind]
      const home = this.nav.nearest(s),
        boss = s.elite === 'boss'
      const max = (s.max || hp) * (boss ? 1 + p.trial * 0.32 : 1)
      const dead = !!s.wave || !!(boss ? p.victory : s.elite && p[s.elite])
      return {
        ...baseActor,
        ...s,
        id: i,
        name: s.name || name,
        home,
        ...home,
        boss,
        max,
        hp: max,
        xp,
        atk: atk + (s.elite ? (boss ? p.trial * 4 : 4) : 0),
        speed,
        delay,
        dead,
        respawn: dead ? Infinity : 0,
        cd: 1,
        angle: i * 2.4,
        roam: 0,
        aggro: false,
      }
    })
    this.shots = []
    this.zones = []
    this.drops = []
    this.wave = 0
    this.seal = null
    this.mailMark = null
    this.chaseExplained = false
    this.path = []
    this.focus = null
    this.approach = null
    this.target = null
    this.dashTime = 0
    this.cd = { bolt: 0, bloom: 0, dash: 0, potion: 0 }
    this.invuln = 0
    this.combat = 0
    this.shield = 0
    this.flash = 0
    this.bossActive = false
    this.critCount = 0
    this.lastSave = p.time
    this.zone = zoneOf(p)
    if (!p.visited.includes(this.zone)) p.visited.push(this.zone)
    this.arrival = 0
  }
  cast(id) {
    return cast(this, id)
  }
  refundMana() {
    this.mana = Math.min(maxMana(this.p), this.mana + 3)
  }
  allot(talents) {
    if (this.combat || this.wave || this.bossActive || this.training || this.p.hp <= 0) return false
    if (!validTalents({ ...this.p, talents })) return false
    this.p.talents = [...talents]
    this.sfx('level')
    this.save()
    return true
  }
  get bar() {
    return currentBar(this)
  }
  cycleBar() {
    const pages = Math.ceil(books[this.p.job].length / 4)
    if (pages < 2) return
    this.page = (this.page + 1) % pages
    this.sfx('open')
  }
  transfer(job, build) {
    return transfer(this, job, build)
  }
  awardCommunity(n) {
    awardCommunity(this, n)
  }
  restoreWard(n) {
    const gained = Math.max(0, Math.min(100 - this.p.ward, Math.round(n)))
    this.p.ward += gained
    if (gained) this.label(this.p, '护盾 +' + gained, '#a2eaff')
    return gained
  }
  get boss() {
    return this.enemies.at(-1)
  }
  get near() {
    return closest(this.p, this.interactions, 2.65)
  }
  get interactions() {
    return [
      ...this.npcs.filter((n) => this.visible(n)),
      ...this.walkers,
      ...this.points.filter((n) => this.visible(n) && !this.lit(n)),
    ]
  }
  lit(n) {
    return n.kind === 'lantern'
      ? this.p.lamps.includes(n.id)
      : n.kind === 'cart' && (this.p.cart || !!this.wave)
  }
  dormant(e) {
    return e.boss
      ? !this.p.bell
      : e.elite === 'fox'
        ? this.p.lamps.length < 2
        : e.elite === 'rock'
          ? !this.p.cart
          : false
  }
  startWave(wave) {
    this.wave = wave
    for (const e of this.enemies)
      if (e.wave === wave) {
        this.reset(e)
        e.dead = false
        e.aggro = true
        this.ring(e, 0x89fff4, 1.8)
      }
    this.sfx('warn')
    this.say('矿铃响了 · 第 ' + wave + ' 波来袭')
  }
  clearWave() {
    this.wave = 0
    for (const e of this.enemies)
      if (e.wave) {
        this.reset(e)
        e.dead = true
        e.respawn = Infinity
      }
  }
  mineEncounter() {
    if (!this.wave) return
    if (dist(this.p, cart) > 14) {
      this.clearWave()
      this.say('离矿车太远了，返回敲铃可重新挑战')
    } else if (!this.enemies.some((e) => e.wave && !e.dead)) {
      if (this.wave === 1) this.startWave(2)
      else {
        this.clearWave()
        this.p.cart = true
        this.give('ore', 3)
        this.sfx('level')
        this.say('山岩震动，苍晶岩灵苏醒了！')
        this.save()
      }
    }
  }
  // The boss is shielded twice. Stepping into a rune opens a damage window.
  resonance(dt) {
    const b = this.boss
    if (!this.bossActive || b.dead) return
    if (this.seal) {
      const s = this.seal
      s.charge = dist(s, this.p) <= s.radius ? s.charge + dt : 0
      if (s.charge >= s.hold) {
        this.ring(s, 0xffe996, 4)
        this.ring(b, 0x9afffd, 3)
        b.cd = 2
        b.casting = false
        this.zones = this.zones.filter((z) => z.owner !== b)
        this.seal = null
        this.sfx('level')
        this.say('共鸣成功 · 护盾破裂')
      }
    }
  }
  coverBoss() {
    const b = this.boss
    b.seals = (b.seals || 0) + 1
    this.releaseEnemy(b)
    this.seal = {
      ...this.nav.nearest(b.seals === 1 ? pt(29, -22) : pt(39, -16)),
      radius: 1.65, hold: 0.36, charge: 0,
    }
    this.emit('news', ['战斗', '守岭兽结盾了！走进金色符阵，停留片刻'])
    this.ring(b, 0x81ecff, 4)
    this.sfx('warn')
  }
  visible(n) {
    if (n.id === 'reed') return reunited(this.p)
    return !this.p.chests.includes(n.id) && !(this.p.picked[n.id] > this.p.time)
  }
  get cooldowns() {
    return duration
  }
  sfx(name) {
    this.emit('sfx', name)
  }
  say(msg) {
    this.emit('toast', msg)
  }
  ring(p, color, radius, time = 0.38) {
    this.emit('ring', { ...copyPos(p), color, radius, time })
  }
  label(p, text, color = '#ffefaa') {
    this.emit('float', {
      ...copyPos(p),
      text,
      color,
      player: p === this.p,
      enemy: p.home ? p.id : null,
      boss: p.boss,
    })
  }
  save() {
    this.lastSave = this.p.time
    this.emit('save')
  }
  cancel() {
    this.path = []
    this.approach = null
    this.focus = null
  }
  releaseEnemy(enemy) {
    // A projectile can land after the player has started walking elsewhere.
    if (this.focus === enemy) this.cancel()
    if (this.target === enemy) this.target = null
  }
  go(pos) {
    this.cancel()
    this.path = this.nav.path(this.p, pos)
    if (!this.path.length) {
      this.say('前面走不通，试试旁边的路')
      return
    }
    this.ring(this.path.at(-1), 0xfff2b0, 0.75, 0.6)
  }
  click(unit) {
    if (unit.boss && this.seal) {
      this.say('走进金阵，站稳破盾')
      return
    }
    this.cancel()
    if (unit.dead || this.lit(unit) || !this.visible(unit)) return
    if (unit.boss && !this.p.bell) {
      this.say('守岭兽正在沉睡，先去找齐风铃的碎片')
      return
    }
    if (unit.home) {
      this.focus = unit
      this.target = unit
      if (dist(unit, this.p) > (this.p.job === 'warrior' ? 3 : 8)) this.path = this.nav.path(this.p, unit)
    } else if (dist(unit, this.p) < 2.65) this.interact(unit)
    else {
      this.path = this.nav.path(this.p, unit)
      this.approach = unit
    }
  }
  move(a, direction, travel) {
    const next = shift(a, direction, travel)
    if (this.nav.open(next)) Object.assign(a, next)
    else if (this.nav.open(pt(next.x, a.z))) a.x = next.x
    else if (this.nav.open(pt(a.x, next.z))) a.z = next.z
    else return false
    a.angle = direction
    a.moving = true
    return true
  }
  follow(a, path, travel) {
    if (!path.length) return
    const q = path[0]
    const step = Math.min(travel, dist(q, a))
    if (!this.move(a, angle(a, q), step) || dist(a, q) < 0.12) path.shift()
  }
  interact(n = this.near) {
    if (!n) {
      this.say('走近人物、宝箱或发光的材料，再与它互动')
      return
    }
    this.cancel()
    if (this.lit(n) || !this.visible(n)) return
    if (n.kind === 'lantern') {
      this.p.lamps.push(n.id)
      this.ring(n, 0xffd856, 3.5, 0.64)
      this.sfx('level')
      if (this.p.lamps.length === 3) {
        this.p.shard += 6
        this.p.coin += 55
        this.say('三灯共明 · 获得灵砂 6 和铜钱 55')
      } else this.say(this.p.lamps.length === 2 ? '两盏石灯亮了，绯尾已现身' : '石灯亮了 · 再点亮一盏')
      this.save()
    } else if (n.kind === 'cart') this.startWave(1)
    else if (n.kind === 'chest') {
      this.p.chests.push(n.id)
      const c = n.reward,
        p = this.p
      let msg = '铜钱 +25 · 回春露 +2'
      p.coin += 25
      p.potion += 2
      p.shard += 2
      if (!p.charms.includes(c)) {
        p.charms.push(c)
        msg = '获得「' + charms[c][1] + '」 · 可在行囊佩戴'
      } else {
        p.coin += 20
        msg = '重复护符折为铜钱 · 铜钱 +45'
      }
      this.say(msg)
      this.sfx('level')
      this.ring(n, 0xffd467, 2)
      this.save()
    } else if (n.kind === 'ore' || n.kind === 'herb') {
      this.p.picked[n.id] = this.p.time + 65
      const skilled = this.p.job === (n.kind === 'ore' ? 'artisan' : 'gardener')
      if (n.kind === 'ore') this.p.practice.mining = Math.min(10, this.p.practice.mining + 1)
      const extra = skilled && n.kind === 'ore' ? skillTier(this.p, 'survey') - 1 : 0
      this.give(n.kind, 2 + (skilled ? 2 : 0) + extra)
      this.awardCommunity(12)
      this.ring(n, 0x85ffe4, 1)
      this.save()
    } else {
      this.emit('panel', n)
      this.sfx('talk')
    }
  }
  give(k, count) {
    this.p[k] += count
    this.emit('news', ['拾取', resources[k] + ' +' + count])
    this.sfx('loot')
    this.label(this.p, resources[k] + ' +' + count, '#b4ffcf')
  }
  ride(id) {
    const p = this.p
    if (!Object.hasOwn(stops, id) || this.training || p.hp <= 0) return false
    if (this.combat > 0 || this.wave || this.bossActive || this.enemies.some((e) => e.aggro)) {
      this.say('请先脱离战斗，再乘驿车')
      return false
    }
    this.cancel()
    this.target = null
    this.queued = null
    this.pendingSkills = []
    this.zones = []
    this.shots = []
    this.dashTime = 0
    this.collect(true)
    Object.assign(p, this.nav.nearest(pt(...stops[id])), { angle: 0.2 })
    this.arrival = 4
    this.zone = zoneOf(p)
    if (!p.visited.includes(this.zone)) p.visited.push(this.zone)
    this.emit('zone', this.zone)
    this.ring(p, 0xffdf8f, 2)
    this.sfx('save')
    this.save()
    return true
  }
  deliver(choice) {
    const p = this.p,
      post = this.npcs.find((n) => n.id === 'post')
    if (
      this.training ||
      p.hp <= 0 ||
      p.delivery ||
      !['boots', 'lamp'].includes(choice) ||
      dist(p, post) > 2.65 ||
      !letters.every((l) => p.letters.includes(l.key))
    )
      return false
    p.delivery = choice
    p.coin += 80
    this.awardCommunity(45)
    this.say('小满收下了信 · 铜钱 +80，获得' + (choice === 'boots' ? '驿路轻靴' : '归舟灯'))
    this.sfx('win')
    this.save()
    return true
  }
  home(force = false) {
    if (!force && this.combat > 0) {
      this.say('战斗中无法回村，脱战后再试')
      return false
    }
    const p = this.p
    this.cancel()
    this.target = null
    this.combat = 0
    this.bossActive = false
    this.dashTime = 0
    this.clearWave()
    initSkills(this)
    this.seal = null
    this.collect(true)
    Object.assign(p, spawn, { hp: maxHP(p), angle: 0.2 })
    this.shots = []
    this.zones = []
    this.invuln = 1
    this.arrival = 0
    for (const e of this.enemies) if (e.aggro) this.reset(e)
    this.ring(p, 0xf9e19b, 3)
    this.sfx('save')
    this.save()
    return true
  }
  buy(cost, apply) {
    const p = this.p
    if (!cost) return false
    for (const [k, v] of Object.entries(cost)) {
      if (p[k] < v) {
        this.say(resources[k] + '还差 ' + (v - p[k]))
        return false
      }
    }
    for (const [k, v] of Object.entries(cost)) p[k] -= v
    apply()
    this.sfx('buy')
    this.save()
    return true
  }
  elder() {
    const p = this.p
    if (chapter(p) === 3) {
      p.bell = true
      this.emit('chapter', chapter(p))
      this.say('风铃重铸 · 灵力 +3，古庭已开启')
    } else if (chapter(p) === 5) {
      p.clear = true
      this.emit('chapter', chapter(p))
      this.emit('finish')
    } else if (p.clear) {
      p.trial++
      p.victory = false
      p.clear = false
      const b = this.boss
      b.max = beasts.guardian[1] * (1 + p.trial * 0.32)
      b.atk = beasts.guardian[2] + p.trial * 4
      b.dead = false
      this.reset(b)
      this.say('试炼 ' + p.trial + ' · 守岭兽已苏醒')
    } else return
    p.hp = maxHP(p)
    this.sfx('win')
    this.save()
  }
  use(skill, dir) {
    const p = this.p
    if (this.cd[skill] > 0 || p.hp <= 0) return
    if (skill === 'potion') {
      if (p.hp >= maxHP(p)) {
        this.say('生命已满')
        return
      }
      if (!p.potion) {
        this.say('药用完了，可以找阿蘅买药')
        return
      }
      p.potion--
      this.heal(Math.ceil(maxHP(p) * 0.55))
      this.sfx('buy')
    } else if (skill === 'bloom') {
      const r = p.charm === 2 ? 6 : 5
      this.ring(p, 0x57ffef, r, 0.5)
      this.ring(p, 0xfff5bd, r * 0.78, 0.34)
      this.sfx('bloom')
      p.attack = 1
      for (const e of this.enemies)
        if (!e.dead && !this.dormant(e) && dist(p, e) <= r)
          this.harm(e, Math.round(power(p) * (p.charm === 2 ? 3 : 1.9)))
    } else if (skill === 'dash') {
      this.cancel()
      this.dashTime = 0.19
      this.dashOrigin = copyPos(p)
      this.dashAngle = dir ?? p.angle
      this.invuln = 0.36
      this.sfx('dash')
      this.ring(p, 0xafffff, 1.4)
    } else return
    this.cd[skill] = duration[skill]
  }
  fire(a, direction, damage, enemy = false, speed = 17, range = 10) {
    this.shots.push({
      own: a === this.p,
      ...copyPos(a),
      angle: direction,
      speed,
      damage,
      enemy,
      range,
      color: enemy ? 0xff6348 : a === this.p ? 0xffed86 : 0x9dfcff,
    })
  }
  attack(input) {
    const p = this.p
    if (this.cd.bolt > 0) return
    const candidates = this.enemies.filter((e) => validTarget(this, e))
    const range = p.job === 'warrior' ? 3.8 : p.job === 'hunter' ? 11.8 : 9.8
    const target = this.focus || closest(p, candidates)
    const distance = target ? dist(p, target) : Infinity
    if (!input.aim && distance > range) {
      if (
        p.job === 'warrior' &&
        !this.chaseExplained &&
        !input.autoAttack &&
        !this.focus &&
        !this.seal &&
        !this.path.length &&
        distance < 7.5
      ) {
        this.chaseExplained = true
        this.say('普攻够不到，点怪追击')
      }
      return
    }
    if (!input.aim) this.target = target
    const dir = angle(p, input.aim || target)
    p.angle = dir
    p.attack = 1
    p.shots++
    basic(this, dir)
    this.sfx('bolt')
  }
  heal(n, quiet = false) {
    const p = this.p,
      hp = p.hp
    p.hp = Math.min(maxHP(p), hp + n)
    if (!quiet && p.hp > hp) this.label(p, '+' + Math.round(p.hp - hp), '#95ffc1')
  }
  hurt(n) {
    const p = this.p
    if (this.invuln > 0 || p.hp <= 0) return
    this.combat = 4
    if (p.charm === 3 && this.shield <= 0) {
      this.shield = 8
      this.ring(p, 0x7bdbff, 2)
      this.label(p, '格挡')
      return
    }
    const damage = Math.max(2, n - p.coat * 2 - (p.job === 'warrior' ? 3 : 0))
    const absorbed = Math.min(p.ward, damage)
    const loss = damage - absorbed
    p.ward -= absorbed
    if (absorbed) this.label(p, '护盾 −' + absorbed, '#93e3ff')
    p.hp = Math.max(0, p.hp - loss)
    p.hit = 1
    this.invuln = 0.47
    this.flash = 0.34
    this.sfx('hurt')
    if (loss) this.label(p, '−' + loss, '#ffb3a2')
    if (!p.hp) {
      p.deaths++
      this.cancel()
      this.sfx('death')
      this.emit('dead')
    }
  }
  harm(e, damage) {
    if (e.dead || this.dormant(e) || (e.boss && this.seal)) return
    const p = this.p,
      before = chapter(p)
    if (e.mark > p.time) damage = Math.round(damage * 1.3)
    if (statsFor(p)[4] > 3 && ++this.critCount >= Math.max(4, 17 - statsFor(p)[4])) {
      damage = Math.round(damage * (1.5 + p.talents[5] * 0.1))
      this.critCount = 0
      this.label(e, '会心', '#ffab70')
    }
    e.hp = Math.max(0, e.hp - damage)
    e.hit = 1
    e.aggro = true
    this.combat = 4
    this.arrival = 0
    if (this.training) {
      this.training.damage += damage
      if (!e.hp) {
        e.hp = e.max
        this.training.breaks++
      }
    }
    this.label(e, String(damage), '#ffedaf')
    this.sfx('hit')
    if (e.boss) {
      const threshold = [0.68, 0.32][e.seals || 0]
      if (threshold && e.hp <= e.max * threshold) {
        e.hp = Math.ceil(e.max * threshold)
        this.coverBoss()
      }
    }
    if (e.hp > 0) return
    this.ring(e, e.elite ? 0xffdb80 : 0xbaffec, e.elite ? 3 : 1.3)
    e.dead = true
    e.aggro = false
    e.respawn = e.elite || e.wave ? Infinity : 57
    this.releaseEnemy(e)
    this.zones = this.zones.filter((z) => z.owner !== e)
    p.kills++
    this.emit('news', ['战斗', '击败 ' + e.name])
    const count = p.letters.length
    recordDefeat(this, e)
    if (p.charm === 1) this.heal(15)
    if (['slime', 'boar', 'butterfly'].includes(e.kind) && p.wind < 3) {
      p.wind++
      this.say('收集清风 ' + p.wind + ' / 3')
    }
    if (e.boss) {
      p.victory = true
      p.wins++
      this.bossActive = false
      // Mark even shots already visited in this tick. Remove them after all hits resolve.
      for (const s of this.shots) if (s.enemy) s.range = 0
      this.sfx('win')
    } else if (e.elite) p[e.elite] = true
    const drop = (key, n) => this.drops.push({ ...copyPos(e), key, n, age: 0 })
    drop('coin', e.elite ? 32 : 4 + (p.kills % 4))
    if (e.elite || p.kills % 2 === 0) drop('shard', e.elite ? 4 : 1)
    if (e.kind === 'golem') drop('ore', 2)
    if (p.kills % 4 === 0) drop('potion', 1)
    if (p.level < 20) {
      p.xp += e.elite ? e.xp * 2 : e.xp
      while (p.level < 20 && p.xp >= rankXP(p.level)) {
        p.xp -= rankXP(p.level)
        p.level++
        p.hp = maxHP(p)
        this.sfx('level')
        this.ring(p, 0xffda5f, 3, 0.7)
        if (p.level === 10) {
          this.emit('unlock')
          this.say('战斗 10 级 · 可选择战斗职业')
        } else this.say('升至 ' + p.level + ' 级 · 生命回满，灵力增强')
      }
    }
    if (chapter(p) !== before) this.emit('chapter', chapter(p))
    if (e.elite || p.letters.length !== count) {
      this.collect(true)
      this.save()
    }
  }
  collect(all = false, dt = 0) {
    let text = []
    this.drops = this.drops.filter((d) => {
      d.age += dt
      if (!all && d.age < 0.38) return true
      if (!all && dist(d, this.p) > 0.7 && d.age < 1.8) {
        Object.assign(d, shift(d, angle(d, this.p), Math.min(dist(d, this.p), dt * 14)))
        return true
      }
      this.p[d.key] += d.n
      text.push(resources[d.key] + ' +' + d.n)
      return false
    })
    if (text.length) {
      this.emit('news', ['拾取', text.join('  ')])
      this.label(this.p, text.join('  '), '#c9ffcf')
      this.sfx('loot')
    }
  }
  reset(e) {
    this.releaseEnemy(e)
    Object.assign(e, e.home, {
      hp: e.max,
      life: (e.life || 0) + 1,
      ice: 0,
      slow: 0,
      root: 0,
      mark: 0,
      aggro: false,
      cd: 1,
      casting: false,
      phase: false,
      turn: 0,
      chain: false,
      moving: false,
      path: null,
      roam: 0,
    })
    this.zones = this.zones.filter((z) => z.owner !== e)
    if (e.boss) {
      this.bossActive = false
      this.seal = null
      e.seals = 0
    }
  }
  warn(e, pos, r, sec, type = 'slam') {
    this.zones.push({ ...copyPos(pos), owner: e, r, left: sec, total: sec, type })
    e.casting = true
    this.sfx('warn')
  }
  ai(e, dt) {
    const p = this.p
    if (e.dead) {
      e.respawn -= dt
      if (e.respawn <= 0 && dist(e.home, p) > 7) {
        this.reset(e)
        e.dead = false
      }
      return
    }
    const d = dist(e, p)
    if (this.dormant(e) || (!e.aggro && this.arrival > 0)) return
    if (!e.aggro && d > (e.elite ? 8 : 5.1)) {
      if (d > 21 || e.elite) return
      e.roam -= dt
      if (e.roam < 0) {
        e.roam = 3 + Math.random() * 4
        e.dest = shift(e.home, Math.random() * 6.28, 2)
      }
      if (e.dest && dist(e, e.dest) > 0.3) this.move(e, angle(e, e.dest), dt * 0.67)
      return
    }
    if (d > (e.wave ? 22 : 15) || dist(p, e.home) > (e.wave ? 22 : e.boss ? 16 : 13)) {
      this.reset(e)
      return
    }
    e.aggro = true
    this.combat = 4
    if (e.boss) this.bossActive = true
    // Keep the player visible even when creatures converge on the same spot.
    const radius = e.boss ? 2.3 : e.elite ? 1.55 : 1.06
    if (d < radius && this.dashTime <= 0) this.move(e, angle(p, e), Math.min(radius - d, dt * 8))
    if (e.casting) return
    e.cd -= dt
    const butterfly = e.kind === 'butterfly',
      hare = e.kind === 'hare',
      crab = e.kind === 'crab',
      gecko = e.kind === 'gecko'
    const jump = hare || gecko || e.kind === 'fox' || e.kind === 'boar'
    const ranged = butterfly || e.kind === 'moth' || e.kind === 'wisp',
      dir = angle(e, p)
    e.angle = dir
    if (e.boss && e.hp < e.max * 0.5 && !e.phase) {
      e.phase = true
      this.say('守岭兽发怒了，留意脚下！')
      e.cd = 0
    }
    if (e.cd <= 0) {
      if (e.boss) {
        e.turn = (e.turn || 0) + 1
        if (e.turn % 3 === 1) this.warn(e, p, 3.3, 1)
        else if (e.turn % 3 === 2) this.warn(e, e, 4.7, 1.15, 'nova')
        else this.warn(e, p, 2.5, 0.92, 'leap')
        e.cd = e.phase ? 1 : 1.65
        return
      }
      if (ranged && d < 8.5) {
        if (butterfly)
          for (const offset of [-0.48, 0, 0.48]) {
            this.fire(e, dir + offset, e.atk, true, 4.3, 8)
            this.shots.at(-1).color = 0xff9ed1
          }
        else this.fire(e, dir, e.atk, true, 6.8, 11)
        e.cd = e.delay
        e.attack = 1
      } else if (!ranged && d < (gecko || e.chain ? 7 : jump ? 5.3 : 2.6)) {
        this.warn(
          e,
          jump ? p : e,
          e.elite ? 3.2 : crab ? 2.95 : hare ? 1.35 : jump ? 1.65 : 2.25,
          e.kind === 'golem' || crab ? 0.95 : hare ? 0.5 : 0.64,
          jump ? 'leap' : 'slam',
        )
        if (hare) e.chain = !e.chain
        e.cd = e.chain ? 0.21 : e.delay * 0.65
        return
      }
    }
    if (e.root > p.time) return
    if (e.slow > p.time) dt *= 0.4
    if ((crab || gecko) && d < 5 && e.cd > 0.22 && this.nav.clear(e, p)) {
      this.move(e, dir + (e.variant ? 1 : -1) * (crab ? 1.22 : 1.03), dt * e.speed)
      e.angle = dir
      return
    }
    if (d > (ranged ? 5.5 : e.boss ? 2.4 : 1.32)) {
      if (!e.path?.length && !this.nav.clear(e, p)) {
        if ((e.repath || 0) <= p.time) {
          e.path = this.nav.path(e, p)
          e.repath = p.time + 1
        }
      }
      if (e.path?.length) this.follow(e, e.path, dt * e.speed)
      else this.move(e, dir, e.speed * dt)
    }
  }
  tickWalker(n, dt) {
    const p = this.p,
      ally = p.companion === n.id
    n.idle -= dt
    n.cool -= dt
    if (ally) {
      const d = dist(n, p)
      if (d > 16) Object.assign(n, this.nav.nearest(shift(p, p.angle + Math.PI, 1.8)))
      if (d > 2.6) {
        if (n.idle <= 0) {
          n.path = this.nav.path(n, p)
          n.idle = 0.55
        }
        this.follow(n, n.path, dt * 6.4)
      }
      const e = closest(
        n,
        this.enemies.filter((e) => e.aggro && !e.dead),
        8,
      )
      if (e && n.cool <= 0) {
        n.attack = 1
        n.angle = angle(n, e)
        n.cool = 1.35
        this.fire(n, n.angle, Math.round(power(p) * 0.5))
      }
    } else if (n.idle <= 0) {
      if (!n.path.length) {
        n.routeIndex = (n.routeIndex + 1) % n.route.length
        n.path = this.nav.path(n, pt(...n.route[n.routeIndex]))
        n.idle = 1.5
      } else this.follow(n, n.path, dt * n.pace)
    }
  }
  step(dt, input = {}) {
    const p = this.p
    if (p.hp <= 0) return
    p.time += dt
    tickSkills(this, dt)
    for (const k in this.cd) this.cd[k] = Math.max(0, this.cd[k] - dt)
    for (const k of ['combat', 'flash', 'invuln', 'shield']) this[k] = Math.max(0, this[k] - dt)
    for (const a of [p, ...this.enemies, ...this.walkers]) {
      a.attack = Math.max(0, a.attack - dt * 3)
      a.hit = Math.max(0, a.hit - 4 * dt)
      a.moving = false
    }
    this.arrival = Math.max(0, this.arrival - dt)
    const travel = dt * 6.1 * (p.delivery === 'boots' ? 1.12 : 1)
    if (this.dashTime > 0) {
      this.dashTime -= dt
      this.move(p, this.dashAngle, dt * 22)
    } else if (input.dir != null) {
      if (this.path.length || this.focus || this.approach) this.cancel()
      this.move(p, input.dir, travel * (input.strength ?? 1))
    } else if (this.focus && p.job === 'warrior' && dist(p, this.focus) > 3.2) {
      if (!this.path.length || dist(this.path.at(-1), this.focus) > 1.8)
        this.path = this.nav.path(p, this.focus)
      this.follow(p, this.path, travel)
    } else if (this.focus && dist(p, this.focus) < 8.4) this.path = []
    else this.follow(p, this.path, travel)
    if (this.approach) {
      if (dist(p, this.approach) < 2.3) {
        this.interact(this.approach)
        return
      }
      if (this.approach.walker && (!this.path.length || dist(this.path.at(-1), this.approach) > 1.25)) {
        this.path = this.nav.path(p, this.approach)
      }
      if (!this.path.length) this.cancel()
    }
    if (this.focus && (this.focus.dead || (!this.path.length && dist(p, this.focus) > 10))) this.focus = null
    if (input.attack || input.aim || this.focus) this.attack(input)
    for (const n of this.walkers) this.tickWalker(n, dt)
    if (!this.training) for (const e of this.enemies) this.ai(e, dt)
    this.resonance(dt)
    this.zones = this.zones.filter((z) => {
      if ((z.left -= dt) > 0) return true
      const e = z.owner
      e.attack = 1
      e.casting = false
      if (z.type === 'leap') Object.assign(e, this.nav.nearest(z))
      if (z.type === 'nova') for (let i = 0; i < 16; i++) this.fire(e, (i * Math.PI) / 8, e.atk, true, 6, 13)
      if (dist(p, z) < z.r) this.hurt(e.atk)
      this.ring(z, 0xff743e, z.r)
      return false
    })
    for (const s of this.shots) {
      if (p.hp <= 0) return
      if (s.range <= 0) continue
      const step = dt * s.speed
      Object.assign(s, shift(s, s.angle, step))
      s.range -= step
      if (s.enemy) {
        if (dist(s, p) < 0.67) {
          this.hurt(s.damage)
          s.range = 0
        }
      } else {
        const e = this.enemies.find(
          (e) => !e.dead && !this.dormant(e) && dist(s, e) < (e.boss ? 1.55 : e.elite ? 1.12 : 0.82),
        )
        if (e) {
          this.harm(e, s.damage)
          if (s.own) this.refundMana()
          s.range = 0
        }
      }
    }
    if (p.hp <= 0) return
    this.shots = this.shots.filter((s) => s.range > 0)
    if (this.training) {
      this.mana = maxMana(p)
      if (dist(p, this.training) > 10) {
        Object.assign(p, copyPos(this.training))
        this.cancel()
      }
      return
    }
    this.mineEncounter()
    this.collect(false, dt)
    const zone = zoneOf(p)
    if (zone !== this.zone) {
      this.zone = zone
      if (!p.visited.includes(zone)) p.visited.push(zone)
      this.emit('zone', zone)
    }
    if (!this.combat)
      this.heal(
        dt * ((this.zone === 'village' ? 10 : 2) + p.talents[4] + (p.delivery === 'lamp' ? 3 : 0)),
        true,
      )
    if (p.time - this.lastSave >= 10) this.save()
  }
}
