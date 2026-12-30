import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game, toSave, readSave } from '../src/game.js'
import { mailTarget, toggleMail } from '../src/chronicle.js'
import { ferryStory } from '../src/ferry.js'

test('顺路找信只标一处，换信或取消都不改变移动、追击和存档', () => {
  const g = new Game()
  g.click(g.enemies.find(e => e.kind === 'slime'))
  const path = [...g.path], focus = g.focus, before = structuredClone(toSave(g.p))
  assert.equal(mailTarget(g), null)
  toggleMail(g, 'shore')
  assert.equal(mailTarget(g).kind, 'crab')
  toggleMail(g, 'vale')
  assert.equal(mailTarget(g).kind, 'gecko')
  toggleMail(g, 'vale')
  assert.equal(mailTarget(g), null)
  toggleMail(g, 'unknown')
  assert.equal(g.mailMark, null)
  toggleMail(g, 'lake')
  assert.deepEqual(g.path, path)
  assert.equal(g.focus, focus)
  assert.deepEqual(toSave(g.p).hero, before.hero)
  g.start(readSave(before))
  assert.equal(g.mailMark, null)
})

test('蓝信封跟随最近的活目标，拾到另一封信时继续保留，目标信拾到后自动清除', () => {
  const g = new Game()
  toggleMail(g, 'lake')
  const rabbits = g.enemies.filter(e => e.kind === 'hare')
  const target = rabbits.at(-1)
  Object.assign(g.p, { x: target.x, z: target.z })
  assert.equal(mailTarget(g), target)
  target.dead = true
  assert.notEqual(mailTarget(g), target)
  target.dead = false
  const crab = g.enemies.find(e => e.kind === 'crab')
  g.harm(crab, crab.hp)
  assert.equal(mailTarget(g), target)
  g.harm(rabbits[0], rabbits[0].hp)
  assert.deepEqual(g.p.letters, ['shore', 'lake'])
  assert.equal(g.mailMark, null)
  toggleMail(g, 'lake')
  assert.equal(g.mailMark, null)
  assert.equal(mailTarget(g), null)
})

test('渡口旧影只透露已收到的线索，交信与渡船复航两件事都完成才有团聚', () => {
  const p = new Game().p
  assert.equal(ferryStory(p).knows, false)
  assert.doesNotMatch(ferryStory(p).then, /阿苇|四十一/)
  p.letters.push('shore')
  assert.match(ferryStory(p).then, /四十一/)
  assert.doesNotMatch(ferryStory(p).then, /阿苇/)
  p.letters.push('lake')
  assert.equal(ferryStory(p).knows, true)
  assert.match(ferryStory(p).then, /阿苇/)
  p.letters.push('vale')
  p.delivery = 'lamp'
  assert.equal(ferryStory(p).home, false)
  p.clear = true
  assert.equal(ferryStory(p).home, true)
  p.delivery = ''
  assert.equal(ferryStory(p).home, false)
})
