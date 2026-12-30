import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3 } from 'three'
import { createActor } from '../src/actors.js'

function visibleParts(actor) {
  const meshes = []
  actor.root.traverseVisible((node) => {
    if (node.isMesh) meshes.push(node)
  })
  return meshes
}

for (const kind of ['butterfly', 'gecko', 'hare', 'crab']) {
  test(kind + ' shares painted meshes without sharing its pose or alternate colours', () => {
    const actor = createActor(kind),
      other = createActor(kind),
      alt = createActor(kind, 1)
    const meshes = visibleParts(actor),
      copy = visibleParts(other),
      second = visibleParts(alt)
    assert.ok(meshes.length >= 3 && meshes.length <= 8)
    assert.equal(meshes.length, copy.length)
    assert.equal(meshes.length, second.length)
    let changed = false
    for (let i = 0; i < meshes.length; i++) {
      const { geometry, castShadow } = meshes[i]
      assert.ok(castShadow)
      assert.notEqual(meshes[i], copy[i])
      assert.equal(geometry, copy[i].geometry)
      for (const attribute of ['position', 'color', 'normal']) {
        const data = geometry.getAttribute(attribute)
        assert.ok(data.array.every(Number.isFinite), attribute)
      }
      const colors = second[i].geometry.getAttribute('color').array
      changed ||= geometry.getAttribute('color').array.some((c, i) => c !== colors[i])
    }
    assert.ok(changed)
    const start = new Box3().setFromObject(actor.root, true)
    assert.ok(start.max.y > 1 && start.max.y < 2.7)
    assert.ok(start.min.y > -0.14)
    const idle = copy[0].position.clone()
    actor.update(0.6, 0.6, { moving: true, attack: 0.56, hit: 0.3 })
    assert.ok(copy[0].position.equals(idle))
    actor.update(1, 0.4, { dead: true })
    assert.ok(actor.root.children[0].scale.y < 0.2)
    actor.update(2, 1, {})
    assert.ok(actor.root.children[0].scale.y > 0.99)
  })
}

test('a wingbeat, tail flick, hop and sideways scuttle use distinct moving joints', () => {
  for (const [kind, name, property, axis, range] of [
    ['butterfly', 'fan1', 'rotation', 'z', 0.8],
    ['gecko', 'curl', 'rotation', 'y', 0.45],
    ['hare', 'snow', 'position', 'y', 0.37],
    ['crab', 'stride1', 'position', 'x', 0.22],
  ]) {
    const actor = createActor(kind),
      joint = actor.root.getObjectByName(name)
    const samples = []
    for (let i = 0; i < 90; i++) {
      actor.update(i / 60, 1 / 60, { moving: true })
      samples.push(joint[property][axis])
    }
    assert.ok(Math.max(...samples) - Math.min(...samples) > range, kind)
    if (kind === 'crab') assert.ok(actor.root.getObjectByName('shell').rotation.y > 1)
    assert.equal(actor.root.rotation.y, 0)
  }
})

test('elite adornments can be removed and restored without duplicating joints', () => {
  for (const [kind, elite] of [
    ['fox', 'fox'],
    ['golem', 'rock'],
    ['guardian', 'boss'],
  ]) {
    const actor = createActor(kind)
    const ordinary = visibleParts(actor).length
    actor.update(0.1, 0.1, { elite })
    const special = visibleParts(actor).length
    assert.ok(special > ordinary)
    actor.update(0.2, 0.1, {})
    assert.equal(visibleParts(actor).length, ordinary)
    actor.update(0.3, 0.1, { elite })
    assert.equal(visibleParts(actor).length, special)
  }
})

test('classic mode adjusts proportions independently of class and resets when absent', () => {
  for (const kind of ['hero', 'villager']) {
    const actor = createActor(kind)
    for (const job of kind === 'hero' ? ['baby', 'warrior', 'mage'] : ['']) {
      actor.update(0.1, 0.1, { job })
      const joint = (name) => actor.root.getObjectByName(job ? job + '/' + name : name)
      const face = joint('face'),
        coat = joint('coat'),
        boot = joint('boot')
      const base = face.scale.x
      actor.update(0.2, 0.1, { job, classic: true })
      assert.ok(face.scale.x < base * 0.75)
      assert.ok(coat.scale.x < 1 && boot.scale.y > 1)
      actor.update(0.3, 0.1, { job })
      assert.equal(face.scale.x, base)
      assert.equal(coat.scale.x, 1)
      assert.equal(boot.scale.y, 1)
    }
  }
})
