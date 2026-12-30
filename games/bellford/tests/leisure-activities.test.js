import test from 'node:test'
import assert from 'node:assert/strict'
import { castLine } from '../src/fishing.js'
import { advanceTable, bankAngle, bankRack, bankResult } from '../src/leisure.js'

test('钓台连钓三尾触发一次逆流，下一次普通收竿重新计数', () => {
  let streak = 0
  for (let i = 1; i <= 5; i++) {
    const line = castLine(streak)
    assert.equal(line.upstream, i === 4)
    const result = line.catchAt(line.target)
    assert.ok(result.caught)
    if (i === 4) assert.match(result.story, /桃花/)
    else assert.equal(result.story, '')
    streak = result.streak
    assert.equal(streak, i % 4)
  }
})

test('逆流从另一侧开始，浮标过河心时减速，两端绿区均可达，脱钩后连钓清零', () => {
  const normal = castLine(), upstream = castLine(3)
  assert.ok(normal.position(0) < 0.1 && upstream.position(0) > 0.9)
  const crossing = (line, t) => Math.abs(line.position(t + 50) - line.position(t - 50))
  assert.ok(crossing(upstream, 616) < crossing(normal, 524))
  for (const streak of [0, 1, 2, 3]) {
    for (const random of [0, 0.5, 1]) {
      const line = castLine(streak, () => random)
      const frames = Array.from({ length: 80 }, (_, i) => line.position(i * 1000 / 60))
      assert.ok(frames.filter((x) => line.catchAt(x).caught).length >= 9)
      assert.deepEqual(line.catchAt(0), { caught: false, story: '', streak: 0 })
      assert.ok(line.catchAt(line.target + 0.144).caught)
      assert.ok(!line.catchAt(line.target - 0.146).caught)
    }
  }
})

function practiceAt(point, power, fps) {
  const balls = bankRack()
  const cue = balls[0]
  const angle = bankAngle(cue, point)
  const speed = 180 + power * 7.2
  cue.vx = speed * Math.cos(angle)
  cue.vy = speed * Math.sin(angle)
  const shot = {}
  const hz = fps * Math.ceil(320 / fps)
  for (let step = 0; step < hz * 5; step++) {
    if (!advanceTable(balls, 1 / hz, shot))
      return { balls, shot, message: bankResult(balls, shot) }
  }
  assert.fail('白球没有停下')
}

test('借库练习允许手指轻微偏移，各档帧率都能一杆入右下袋，重摆时所有球归位', () => {
  for (const fps of [24, 30, 60, 90, 120]) {
    for (const point of [{ x: 295, y: 40 }, { x: 308, y: 28 }]) {
      const { balls, shot, message } = practiceAt(point, 85, fps)
      assert.ok(shot.top && shot.first === balls[1])
      assert.deepEqual(balls.map(b => b.out), [false, true, false, false])
      assert.ok(shot.pocket.x > 630 && shot.pocket.y > 300)
      assert.match(message, /借库成功/)
      assert.ok(bankRack().every(b => !b.out && b.vx === 0 && b.vy === 0))
    }
  }
})

test('借库练习区分直接撞球、力度不足、白球入袋与指定路线', () => {
  const direct = practiceAt({ x: 578, y: 254 }, 85, 60)
  assert.notEqual(direct.shot.first, direct.balls[1])
  assert.match(direct.message, /先碰上边/)
  const weak = practiceAt({ x: 295, y: 40 }, 70, 60)
  assert.ok(weak.shot.top && !weak.balls[1].out)
  assert.match(weak.message, /八成力/)
  assert.match(practiceAt({ x: 36, y: 36 }, 85, 60).message, /白球落袋/)
})
