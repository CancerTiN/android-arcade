import { buildFrontier } from './frontier.js'
import * as THREE from 'three'
import { buildGround } from './worldGround.js'
import { createPalette } from './worldModels.js'
import { buildVillage } from './worldVillage.js'
import { buildForest } from './worldForest.js'
import { buildLandmarks } from './worldLandmarks.js'

function randomSeed(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

export function buildWorld(scene, mobile = false) {
  const group = new THREE.Group()
  group.name = '铃渡山野'
  scene.add(group)
  const obstacles = []
  // Keep one terrain texture through all quality switches. Resampling only
  // the paint canvas preserves the map seed, collision data and landmarks.
  const water = buildGround(group, randomSeed(9527), mobile ? 18 : 24)
  const palette = createPalette(group, randomSeed(7352), obstacles)
  buildVillage(palette)
  buildLandmarks(palette)
  buildFrontier(palette)
  buildForest(palette, obstacles, group)
  palette.bake()
  return {
    obstacles,
    shade: palette.shade,
    chimneys: palette.chimneys,
    update(time, dt, player) {
      if (player) palette.playerPos.set(player.x, player.z)
      palette.breeze.value = time
      water.offset.y = -time * 0.075
    },
  }
}
