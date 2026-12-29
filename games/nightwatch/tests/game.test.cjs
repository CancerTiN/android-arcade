const { test } = require('node:test');
const assert = require('node:assert/strict');
const { create, step, choose, valid, upgrades } = require('../assets/game.js');

const copy = value => JSON.parse(JSON.stringify(value));

function firstChoice(seed = 0) {
  const s = create(seed);
  step(s, 0, 0, 1.4);
  assert.equal(s.kills, 3);
  assert.equal(s.xp, 2);
  assert.equal(s.drops.length, 1);
  step(s, -1, 1, 0.4);
  assert.equal(s.mode, 'level');
  return s;
}

test('movement respects stick strength, normalizes diagonals and stays in bounds', () => {
  const s = create(7);
  s.enemies = [];
  s.spawn = 20;
  step(s, 0.5, 0, 1);
  assert.ok(Math.abs(s.player.x - 247.5) < 1e-7);
  const { x, y } = s.player;
  step(s, -1, -1, 1);
  assert.ok(Math.abs(Math.hypot(s.player.x - x, s.player.y - y) - 135) < 1e-7);
  for (const sign of [-1, 1]) {
    step(s, sign, sign, 7);
    assert.deepEqual([s.player.x, s.player.y], sign < 0 ? [14, 76] : [346, 595]);
  }
});

test('auto-fire, pickup, three unique frozen choices and deterministic JSON resume', () => {
  const a = firstChoice();
  assert.equal(new Set(a.choices).size, 3);
  assert.ok(a.choices.every(id => upgrades[id].name && upgrades[id].desc));
  const b = copy(a);
  assert.ok(valid(b));
  step(a, 1, 0, 8);
  assert.equal(choose(a, -1), false);
  assert.equal(choose(a, 3), false);
  assert.deepEqual(a, b);
  for (const state of [a, b]) {
    assert.equal(choose(state, 1), true);
    assert.equal(choose(state, 1), false);
    assert.equal(state.mode, 'play');
    assert.equal(state.level, 2);
    assert.equal(state.xp, 0);
    assert.equal(state.need, 5);
    assert.ok(valid(state));
    step(state, 0, 0, 10);
  }
  assert.deepEqual(a, b);
  assert.ok(valid(copy(a)));
});

test('low HP always offers healing and progress carries over to the next level', () => {
  const s = create(15);
  s.player.hp = 2;
  s.drops = Array.from({ length: 5 }, () => ({ x: s.player.x, y: s.player.y }));
  step(s, 0, 0, 1 / 60);
  assert.equal(s.mode, 'level');
  assert.ok(choose(s, s.choices.indexOf('heart')));
  assert.equal(s.player.hp, 5);
  assert.equal(s.player.maxHp, 8);
  assert.equal(s.xp, 2);
  assert.ok(valid(s));
});

test('multiple simultaneous hits cost one HP, defeat freezes the run', () => {
  const s = create(1);
  for (const e of s.enemies) {
    e.x = s.player.x;
    e.y = s.player.y;
  }
  s.player.hp = 2;
  s.reload = 10;
  step(s, 0, 0, 0.5);
  assert.equal(s.player.hp, 1);
  assert.ok(s.player.inv > 0);
  step(s, 0, 0, 1);
  assert.equal(s.mode, 'lost');
  const end = copy(s);
  assert.ok(valid(end));
  step(s, 0, 0, 2);
  assert.deepEqual(s, end);
});

test('a piercing arrow damages each target at most once', () => {
  const s = create(1);
  s.buffs.pierce = 1;
  s.enemies.forEach((e, i) => {
    e.x = s.player.x;
    e.y = 250 - i * 32;
    e.hp = e.maxHp = 8;
  });
  step(s, 0, 0, 0.4);
  assert.deepEqual(s.enemies.map(e => e.hp), [6, 6, 8]);
  assert.equal(s.shots.length, 0);
});

test('boss locks the warning direction, fires seven projectiles, and ends the run on death', () => {
  const s = create(6);
  s.enemies = [];
  s.time = s.bossAt - 0.01;
  step(s, 0, 0, 0.9);
  const boss = s.enemies.find(e => e.kind === 'boss');
  assert.ok(boss.warn > 0);
  const aim = boss.aim;
  step(s, 1, 0, 0.8);
  assert.equal(boss.aim, aim);
  assert.ok(!s.shots.some(shot => shot.hostile));
  step(s, 1, 0, 0.2);
  const volley = s.shots.filter(shot => shot.hostile);
  assert.equal(volley.length, 7);
  assert.ok(Math.abs(Math.atan2(volley[3].vy, volley[3].vx) - aim) < 1e-6);
  assert.ok(valid(copy(s)));
  boss.hp = 1;
  step(s, 0, 0, 2);
  assert.equal(s.mode, 'won');
  assert.ok(valid(s));
  const end = copy(s);
  step(s, 1, 1, 3);
  assert.deepEqual(s, end);
});

test('invalid or incompatible save data is rejected', () => {
  for (const value of [null, false, {}, [], 'not a save']) assert.equal(valid(value), false);
  for (const corrupt of [
    s => { s.version++; }, s => { s.mode = 'other'; }, s => { delete s.seed; },
    s => { s.player.hp = 0; }, s => { s.player.x = Infinity; }, s => { delete s.buffs.wind; },
    s => { s.choices[0] = '__proto__'; }, s => { s.choices[1] = s.choices[2]; },
    s => { s.enemies.push({}); }, s => { s.shots.push(null); },
    s => { s.drops.push({ x: 0 }); }, s => { s.effects.push({ kind: 'hurt' }); }
  ]) {
    const s = firstChoice(5);
    corrupt(s);
    assert.equal(valid(s), false);
  }
});

// This is a repeatable smoke test for pacing, not a prediction of human win rates.
function simulate(seed, moving) {
  let s = create(seed);
  for (let i = 0; i < 1800; ++i) {
    if (s.mode === 'won' || s.mode === 'lost') return s;
    if (s.mode === 'level') {
      s = copy(s);
      assert.ok(valid(s));
      const heal = s.choices.indexOf('heart');
      choose(s, s.player.hp <= 3 && heal >= 0 ? heal : 0);
    }
    const phase = s.time * 0.9;
    const x = moving ? 180 + 125 * Math.cos(phase) - s.player.x : 0;
    const y = moving ? 320 + 175 * Math.sin(phase) - s.player.y : 0;
    step(s, x, y, 0.1);
    if (i % 50 === 0) assert.ok(valid(copy(s)));
  }
  assert.fail('run did not finish within 180 simulated seconds');
}

test('seeded patrols reward active movement and finish around 90 seconds', t => {
  const seeds = Array.from({ length: 24 }, (_, seed) => seed);
  const active = seeds.map(seed => simulate(seed, true));
  const idle = seeds.map(seed => simulate(seed, false));
  for (const [name, runs] of [['巡回移动', active], ['原地不动', idle]]) {
    const seconds = runs.reduce((sum, s) => sum + s.time, 0) / runs.length;
    t.diagnostic(name + '  ' + runs.filter(s => s.mode === 'won').length + '/' + runs.length +
      ' 胜，平均 ' + seconds.toFixed(1) + ' 秒');
  }
  assert.ok(active.filter(s => s.mode === 'won').length >= 18);
  assert.ok(idle.filter(s => s.mode === 'won').length <= 6);
  assert.ok(active.filter(s => s.time >= 70 && s.time <= 120).length >= 20);
});
