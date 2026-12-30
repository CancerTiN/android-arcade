import test from 'node:test'
import assert from 'node:assert/strict'
import {
  rack,
  advanceTable,
  suggestMove,
  winningLine,
  shuffle,
  compareHands,
  plant,
  water,
  gardenStatus,
  harvest,
  forge,
  offer,
} from '../src/leisure.js'

test('球台首杆可将一号球打入中袋，白球失速停下', () => {
  const balls = rack()
  const [cue, first] = balls
  const angle = Math.atan2(first.y - cue.y, first.x - cue.x)
  cue.vx = 684 * Math.cos(angle)
  cue.vy = 684 * Math.sin(angle)
  for (let i = 0; i < 400; i++) advanceTable(balls, 1 / 180)
  assert.ok(first.out)
  assert.ok(!cue.out)
  assert.equal(advanceTable(balls, 1 / 180), false)
  assert.equal(balls.filter((b) => b.out).length, 1)
})

test('台球撞库反弹，入袋的球不会继续移动', () => {
  const [ball] = rack()
  Object.assign(ball, { x: 42, y: 151, vx: -600 })
  advanceTable([ball], 1 / 180)
  assert.ok(ball.vx > 0)
  Object.assign(ball, { x: 35, y: 33 })
  advanceTable([ball], 1 / 180)
  const stopped = { ...ball }
  assert.ok(stopped.out)
  advanceTable([ball], 1 / 180)
  assert.deepEqual(ball, stopped)
})

test('五子棋识别转角边界与斜线，避免把相邻两行误判成五子', () => {
  const board = new Uint8Array(121)
  for (const index of [9, 10, 11, 12, 13]) board[index] = 1
  assert.equal(winningLine(board, 11), null)
  board.fill(0)
  for (const index of [10, 20, 30, 40, 50]) board[index] = 2
  assert.deepEqual(winningLine(board, 30), [50, 40, 30, 20, 10])
})

test('棋友优先拦截对方四连，有制胜一手时直接取胜', () => {
  const board = new Uint8Array(121)
  assert.equal(suggestMove(board, 1), 60)
  for (const index of [0, 11, 22, 33]) board[index] = 1
  assert.equal(suggestMove(board, 2), 44)
  for (const index of [116, 117, 118, 119]) board[index] = 2
  assert.ok([115, 120].includes(suggestMove(board, 2)))
  assert.equal(suggestMove(board.fill(1), 1), -1)
})

test('山海牌不重牌，超出二十一点负，双方同点为平局', () => {
  const deck = shuffle(() => 0.5)
  assert.equal(new Set(deck.map((c) => c.value + c.suit)).size, 40)
  const hand = (...values) => values.map((value) => ({ value }))
  assert.equal(compareHands(hand(5, 9, 7), hand(10, 10)), 1)
  assert.equal(compareHands(hand(5, 10, 7), hand(9, 9)), -1)
  assert.equal(compareHands(hand(10, 4), hand(9, 7, 6)), 1)
  assert.equal(compareHands(hand(10, 8), hand(8, 6, 4)), 0)
})

test('普通旅人可种植，暂停和读档均不加速，浇水仅生效一次', () => {
  const p = { time: 9.75, garden: 0 }
  assert.equal(plant(p, false, true), false)
  assert.ok(plant(p, false, false))
  assert.equal(plant(p, true, false), false)
  const saved = JSON.parse(JSON.stringify(p))
  assert.equal(gardenStatus(saved).seconds, 60)
  assert.ok(water(saved))
  assert.equal(water(saved), false)
  saved.time = 58.9
  assert.equal(gardenStatus(saved).ready, false)
  saved.time = 59
  assert.ok(gardenStatus(saved).ready)
})

test('育苗在种下时决定成熟时间，离开园丁职业后保留加成', () => {
  const p = { time: 16, garden: 0, job: 'gardener' }
  assert.ok(plant(p, true, true))
  p.job = 'chess'
  assert.equal(gardenStatus(p).seconds, 20)
  assert.ok(gardenStatus(p).flower)
  p.time = 36
  assert.ok(gardenStatus(p).ready)
  assert.equal(water(p), false)
})

test('节材仅对工匠开放，主料减一，材料不足时原样保留', () => {
  const p = { ore: 1, herb: 1, shard: 0, potion: 0, practice: { mining: 0, forge: 0 } }
  const game = { p }
  assert.equal(forge(game, 0, true), false)
  assert.equal(forge(game, 0, false), false)
  assert.deepEqual(p, { ore: 1, herb: 1, shard: 0, potion: 0, practice: { mining: 0, forge: 0 } })
  p.job = 'artisan'
  assert.deepEqual(offer(p, 0, true).need, { ore: 1, herb: 1 })
  assert.ok(forge(game, 0, true))
  assert.equal(p.shard, 2)
  assert.equal(p.herb + p.ore, 0)
  p.fish = 1
  assert.ok(forge(game, 1, false))
  assert.equal(p.ore, 2)
  assert.equal(p.shard + p.fish, 0)
  p.herb = 2
  assert.ok(forge(game, 2, false))
  assert.equal(p.potion, 1)
  assert.equal(p.herb, 0)
})

test('护盾修理不超过上限，满盾时不重复收取青晶', () => {
  const p = { ore: 5, ward: 80, practice: { fusion: 0 } }
  const game = {
    p,
    restoreWard(n) {
      p.ward = Math.min(100, p.ward + n)
    },
  }
  assert.ok(forge(game, 3, false))
  assert.equal(p.ward, 100)
  assert.equal(forge(game, 3, false), false)
  assert.equal(p.ore, 3)
})

test('护符融合联动已有护符，集齐后重复操作不耗费材料', () => {
  const p = { ore: 14, shard: 20, coin: 60, charms: [0], practice: { fusion: 0 } }
  assert.equal(forge({ p }, 4, false, 8), false)
  assert.equal(forge({ p }, 4, false, 0), false)
  for (const i of [3, 1, 2]) assert.ok(forge({ p }, 4, false, i))
  assert.deepEqual(p, { ore: 8, shard: 8, coin: 3, charms: [0, 3, 1, 2], practice: { fusion: 3 } })
  p.coin = 20
  assert.equal(forge({ p }, 4, false, 1), false)
  assert.equal(p.coin, 20)
})
test('果树和花卉分别升级，采收一次生效一次，满级后保持产量', () => {
  const p = {
    time: 0,
    garden: 0,
    job: 'gardener',
    herb: 0,
    coin: 0,
    practice: { tree: 0, flower: 0 },
  }
  for (let i = 1; i <= 11; i++) {
    plant(p, false, true)
    const before = p.coin
    assert.equal(harvest(p), null)
    p.time += 30
    assert.ok(harvest(p))
    assert.equal(harvest(p), null)
    assert.equal(p.coin - before, 18 + Math.floor(i / 3) * 6)
  }
  assert.deepEqual(p.practice, { tree: 10, flower: 0 })
  for (let i = 0; i < 3; i++) {
    plant(p, true, true)
    p.time += 20
    harvest(p)
  }
  assert.equal(p.herb, 10)
  assert.deepEqual(p.practice, { tree: 10, flower: 3 })
})

test('工匠三条熟练度分别影响研炼、合成与护盾，配方报价与实际一致', () => {
  const p = {
    job: 'artisan',
    ore: 10,
    shard: 0,
    herb: 8,
    potion: 0,
    ward: 0,
    practice: { mining: 2, forge: 5, fusion: 8 },
  }
  const g = {
    p,
    restoreWard(n) {
      p.ward += n
    },
  }
  assert.equal(offer(p, 0, true).quantity, 3)
  assert.ok(forge(g, 0, true))
  assert.equal(p.shard, 3)
  assert.ok(forge(g, 2, false))
  assert.equal(p.potion, 3)
  assert.ok(forge(g, 3, true))
  assert.equal(p.ward, 70)
  assert.deepEqual(offer(p, 4, true).need, { ore: 2, shard: 3, coin: 11 })
  assert.deepEqual(p.practice, { mining: 3, forge: 6, fusion: 9 })
})
