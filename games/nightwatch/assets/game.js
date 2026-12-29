// A run is plain JSON. Only the input vector and elapsed seconds come from the host.
(function () {
  'use strict';

  const upgrades = {
    power:  { name: '重箭', desc: '箭矢伤害 +50%' },
    haste:  { name: '连射', desc: '射速 +35%' },
    split:  { name: '齐射', desc: '每轮额外射出 1 支箭' },
    heart:  { name: '暖炉', desc: '生命上限 +2，恢复 3 点' },
    wind:   { name: '逐风', desc: '移速 +20%，吸取范围扩大' },
    pierce: { name: '穿林', desc: '箭矢多穿透 1 个敌人' }
  };
  const limits = { split: 3, wind: 2, pierce: 3 };
  const radius = { slime: 10, bat: 8, wolf: 11, boss: 27 };
  const duration = { hit: 0.14, kill: 0.35, pickup: 0.24, hurt: 0.35, spawn: 1, level: 0.55 };
  const bossAt = 70;
  const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const angle = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);

  function random(s) {
    s.seed = (Math.imul(1664525, s.seed) + 1013904223) >>> 0;
    return s.seed / 4294967296;
  }

  function create(seed) {
    const s = {
      version: 1, seed: (seed === undefined ? Date.now() : seed) >>> 0,
      mode: 'play', time: 0, kills: 0, level: 1, xp: 0, need: 3,
      player: { x: 180, y: 330, hp: 6, maxHp: 6, inv: 0, aim: -Math.PI / 2 },
      spawn: 1.8, reload: 0, nextId: 1, bossAt,
      buffs: { power: 0, haste: 0, split: 0, heart: 0, wind: 0, pierce: 0 },
      enemies: [], shots: [], drops: [], choices: [], effects: []
    };
    addEnemy(s, 'slime', 136, 290);
    addEnemy(s, 'slime', 246, 367);
    addEnemy(s, 'slime', 104, 404);
    return s;
  }

  function effect(s, kind, pos) {
    s.effects.push({ kind, x: pos.x, y: pos.y, life: duration[kind], duration: duration[kind] });
  }

  function addEnemy(s, kind, x, y) {
    const hp = { slime: 2 + Math.floor(Math.min(s.time, 60) / 29), bat: 2, wolf: 5, boss: 250 }[kind];
    const e = { id: s.nextId++, kind, x, y, r: radius[kind], hp, maxHp: hp,
      aim: 0, warn: 0, dash: 0, cooldown: 0.8, flash: 0 };
    e.aim = angle(e, s.player);
    s.enemies.push(e);
    return e;
  }

  function spawn(s, dt) {
    if (s.time >= bossAt && !s.enemies.some(e => e.kind === 'boss')) {
      effect(s, 'spawn', addEnemy(s, 'boss', 180, 118));
      s.spawn = 3;
    }
    s.spawn -= dt;
    if (s.spawn > 0) return;
    const t = Math.min(1, s.time / bossAt);
    s.spawn = s.time >= bossAt ? 2.5 : (1.03 - 0.68 * t) * (0.85 + 0.3 * random(s));
    if (s.enemies.length >= 48) return;
    const roll = random(s);
    const kind = s.time > 21 && roll < 0.25 ? 'wolf' : s.time > 8 && roll > 0.66 ? 'bat' : 'slime';
    // Spawn on the opposite edge when a random entry would land on top of the player.
    const side = Math.floor(random(s) * 4);
    const pos = side < 2
      ? { x: side ? 12 : 348, y: 80 + random(s) * 512 }
      : { x: 14 + random(s) * 332, y: side === 2 ? 84 : 592 };
    if (dist(pos, s.player) < 130) {
      pos.x = 360 - pos.x;
      pos.y = 676 - pos.y;
    }
    addEnemy(s, kind, pos.x, pos.y);
  }

  function shoot(s, pos, a, hostile) {
    const speed = hostile ? 125 : 335;
    s.shots.push({
      hostile, x: pos.x, y: pos.y, r: hostile ? 5 : 3,
      vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
      damage: hostile ? 1 : 2 + s.buffs.power, hit: []
    });
  }

  function autoFire(s, dt) {
    s.reload -= dt;
    if (s.reload > 0 || !s.enemies.length) return;
    const p = s.player;
    const targets = s.enemies.slice().sort((a, b) => dist(a, p) - dist(b, p));
    p.aim = angle(p, targets[0]);
    shoot(s, p, p.aim, false);
    for (let i = 1; i <= s.buffs.split; ++i) {
      const spread = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.19;
      shoot(s, p, targets[i] ? angle(p, targets[i]) : p.aim + spread, false);
    }
    s.reload = 0.43 / (1 + 0.35 * s.buffs.haste);
  }

  function hurt(s) {
    const p = s.player;
    if (p.inv > 0) return;
    p.hp--;
    p.inv = 1.25;
    effect(s, 'hurt', p);
    if (!p.hp) s.mode = 'lost';
  }

  function moveEnemy(s, e, dt) {
    const p = s.player;
    e.flash = Math.max(0, e.flash - dt);
    e.cooldown = Math.max(0, e.cooldown - dt);
    // Telegraph directions stay locked until the shot or charge has finished.
    if (e.warn > 0) {
      e.warn = Math.max(0, e.warn - dt);
      if (!e.warn) {
        if (e.kind === 'boss') {
          for (let i = -3; i <= 3; ++i) shoot(s, e, e.aim + i * Math.PI / 8, true);
          e.cooldown = 1.55;
        } else {
          e.dash = 0.45;
          e.cooldown = 2.7;
        }
      }
      return;
    }
    let speed = 32 + Math.min(s.time, bossAt) * 0.4;
    if (e.dash > 0) {
      speed = 255;
      e.dash = Math.max(0, e.dash - dt);
    } else {
      e.aim = angle(e, p);
      if (e.kind === 'boss') {
        if (!e.cooldown) e.warn = 1;
        e.x += clamp(p.x - e.x, -40, 40) * dt;
        e.y += clamp(p.y - 115 - e.y, -28, 28) * dt;
        e.y = clamp(e.y, 100, 306);
        return;
      }
      if (e.kind === 'wolf') {
        if (!e.cooldown && dist(e, p) < 115) e.warn = 0.48;
        speed += 10;
      } else if (e.kind === 'bat') {
        speed += 34;
        e.aim += Math.sin(e.id + s.time * 5) * 0.76;
      }
    }
    e.x = clamp(e.x + Math.cos(e.aim) * speed * dt, -12, 372);
    e.y = clamp(e.y + Math.sin(e.aim) * speed * dt, 54, 622);
  }

  function projectiles(s, dt) {
    const p = s.player;
    for (let i = s.shots.length - 1; i >= 0; --i) {
      const shot = s.shots[i];
      shot.x += shot.vx * dt;
      shot.y += shot.vy * dt;
      if (shot.x < -30 || shot.x > 390 || shot.y < 30 || shot.y > 650) {
        s.shots.splice(i, 1);
      } else if (shot.hostile) {
        if (dist(shot, p) <= shot.r + 8) {
          s.shots.splice(i, 1);
          hurt(s);
          if (!p.hp) return;
        }
      } else {
        for (let j = s.enemies.length - 1; j >= 0; --j) {
          const e = s.enemies[j];
          if (dist(shot, e) > e.r + shot.r || shot.hit.includes(e.id)) continue;
          shot.hit.push(e.id);
          e.hp -= shot.damage;
          e.flash = 0.1;
          effect(s, 'hit', shot);
          if (e.hp <= 0) {
            s.kills++;
            s.enemies.splice(j, 1);
            effect(s, 'kill', e);
            if (e.kind === 'boss') {
              s.mode = 'won';
              return;
            }
            s.drops.push({ x: clamp(e.x, 14, 346), y: clamp(e.y, 76, 595) });
          }
          if (shot.hit.length > s.buffs.pierce) {
            s.shots.splice(i, 1);
            break;
          }
        }
      }
    }
  }

  function collect(s, dt) {
    const p = s.player;
    for (let i = s.drops.length - 1; i >= 0; --i) {
      const d = s.drops[i], distance = dist(p, d);
      if (distance > 65 + s.buffs.wind * 25) continue;
      if (distance <= 12) {
        effect(s, 'pickup', d);
        s.drops.splice(i, 1);
        s.xp++;
      } else {
        d.x += (p.x - d.x) * 300 * dt / distance;
        d.y += (p.y - d.y) * 300 * dt / distance;
      }
    }
    if (s.xp < s.need) return;
    s.mode = 'level';
    const pool = Object.keys(upgrades).filter(id => !limits[id] || s.buffs[id] < limits[id]);
    while (s.choices.length < 3) {
      const pick = Math.floor(random(s) * pool.length);
      s.choices.push(pool.splice(pick, 1)[0]);
    }
    if (p.hp <= 2 && !s.choices.includes('heart')) s.choices[2] = 'heart';
  }

  function choose(s, index) {
    if (s.mode !== 'level' || !Number.isInteger(index) || !s.choices[index]) return false;
    const id = s.choices[index];
    s.buffs[id]++;
    if (id === 'heart') {
      const p = s.player;
      p.maxHp += 2;
      p.hp = Math.min(p.maxHp, p.hp + 3);
    }
    s.xp -= s.need;
    s.need += 2;
    s.level++;
    s.choices = [];
    s.mode = 'play';
    effect(s, 'level', s.player);
    return true;
  }

  function tick(s, dx, dy, dt) {
    s.time += dt;
    s.effects = s.effects.filter(f => (f.life -= dt) > 0);
    const p = s.player;
    p.inv = Math.max(0, p.inv - dt);
    const speed = 135 * (1 + 0.2 * s.buffs.wind);
    p.x = clamp(p.x + dx * speed * dt, 14, 346);
    p.y = clamp(p.y + dy * speed * dt, 76, 595);
    spawn(s, dt);
    for (const e of s.enemies) {
      moveEnemy(s, e, dt);
      if (dist(e, p) <= e.r + 8 && !(e.kind === 'boss' && s.time < bossAt + 1)) hurt(s);
      if (!p.hp) return;
    }
    autoFire(s, dt);
    projectiles(s, dt);
    if (s.mode === 'play') collect(s, dt);
  }

  function step(s, dx, dy, dt) {
    if (!Number.isFinite(dt) || dt <= 0 || !Number.isFinite(dx) || !Number.isFinite(dy)) return;
    const norm = Math.max(1, Math.hypot(dx, dy));
    // Limit projectile travel to <6 px per collision check even on slow frames.
    const n = Math.ceil(dt * 60);
    for (let i = 0; i < n && s.mode === 'play'; ++i) tick(s, dx / norm, dy / norm, dt / n);
  }

  // Reject incomplete, unsupported and inconsistent saves before resuming a run.
  function valid(s) {
    const count = n => Number.isSafeInteger(n) && n >= 0;
    const pos = o => o && Number.isFinite(o.x) && Number.isFinite(o.y);
    const has = (obj, key) => typeof key === 'string' && Object.prototype.hasOwnProperty.call(obj, key);
    if (!s || s.version !== 1 || !['play', 'level', 'won', 'lost'].includes(s.mode) ||
        ![s.seed, s.kills, s.level, s.xp, s.nextId].every(count) || s.level < 1 ||
        ![s.time, s.spawn, s.reload].every(Number.isFinite) || s.time < 0 || s.bossAt !== bossAt ||
        ![s.enemies, s.shots, s.drops, s.choices, s.effects].every(Array.isArray) || !s.buffs) return false;
    const ids = Object.keys(upgrades), p = s.player;
    if (!ids.every(id => count(s.buffs[id]) && (!limits[id] || s.buffs[id] <= limits[id])) ||
        ids.reduce((total, id) => total + s.buffs[id], 0) !== s.level - 1 || s.need !== 2 * s.level + 1 ||
        !pos(p) || p.x < 14 || p.x > 346 || p.y < 76 || p.y > 595 || !count(p.hp) ||
        p.maxHp !== 6 + 2 * s.buffs.heart || p.hp > p.maxHp || (!p.hp) !== (s.mode === 'lost') ||
        !Number.isFinite(p.inv) || !Number.isFinite(p.aim)) return false;
    if (s.choices.length !== (s.mode === 'level' ? 3 : 0) || new Set(s.choices).size !== s.choices.length ||
        !s.choices.every(id => has(upgrades, id) && (!limits[id] || s.buffs[id] < limits[id])) ||
        (s.mode === 'level' && s.xp < s.need)) return false;
    return s.enemies.every(e => pos(e) && count(e.id) && has(radius, e.kind) && e.r === radius[e.kind] &&
        count(e.hp) && e.hp > 0 && count(e.maxHp) && e.hp <= e.maxHp &&
        [e.aim, e.warn, e.dash, e.cooldown, e.flash].every(Number.isFinite)) &&
      s.shots.every(a => pos(a) && typeof a.hostile === 'boolean' && Array.isArray(a.hit) &&
        a.hit.every(count) && [a.vx, a.vy, a.r, a.damage].every(Number.isFinite)) && s.drops.every(pos) &&
      s.effects.every(f => pos(f) && has(duration, f.kind) && f.duration === duration[f.kind] && Number.isFinite(f.life));
  }

  const api = { create, step, choose, valid, upgrades };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.NightGame = api;
})();
