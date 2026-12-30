import { test } from 'node:test'
import assert from 'node:assert/strict'
import { drawSpell } from '../src/spells.js'

const kinds = [
  'slash', 'guard', 'swirl', 'arrow', 'rain', 'pulse', 'beam', 'frost', 'fire',
  'storm', 'poison', 'heal', 'trap', 'card', 'grid', 'craft', 'level',
]

function commands(type, progress, angle = 0) {
  const calls = []
  const context = new Proxy({ globalAlpha: 1 }, {
    get: (ctx, name) => ctx[name] ?? ((...args) => {
      assert.ok(args.every(Number.isFinite), type + ' ' + name)
      calls.push([name, ...args])
    }),
  })
  drawSpell(context, { type, x: 32, y: 64, r: 100, progress, angle, color: '#ffe86e', seed: 0.37 })
  return calls
}

test('all spell types draw in the ground plane across the animation and balance the canvas stack', () => {
  for (const kind of kinds) {
    for (const progress of [0.1, 0.5, 0.9]) {
      const calls = commands(kind, progress)
      assert.deepEqual(calls[1], ['translate', 32, 64])
      assert.deepEqual(calls[2], ['scale', 100, 78.4])
      assert.ok(calls.some(([op]) => op === 'stroke' || op === 'fill'), kind)
      let depth = 0
      for (const [op] of calls) {
        if (op === 'save') depth++
        if (op === 'restore') depth--
        assert.ok(depth >= 0)
      }
      assert.equal(depth, 0)
    }
    assert.deepEqual(commands(kind, 0), [])
    assert.deepEqual(commands(kind, 1), [])
  }
})

test('spell direction is down at zero and right at pi/2, with deterministic particles', () => {
  const rotation = (angle) => commands('beam', 0.5, angle).find(([op]) => op === 'rotate')[1]
  assert.equal(rotation(0), Math.PI / 2)
  assert.equal(rotation(Math.PI / 2), 0)
  assert.deepEqual(commands('storm', 0.55), commands('storm', 0.55))
})
