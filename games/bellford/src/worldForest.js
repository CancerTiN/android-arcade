import { roadDistance } from './worldGround.js'
import { locations, spawns, villagers, stops } from './content.js'
import { grove } from './worldTrees.js'

const grasses = [0x819440, 0x687b35, 0x677137, 0x999951, 0x878546, 0x5f652b]
const flowers = [0xfbfde4, 0xfceacd, 0xffbe41, 0xe5bd52, 0xe99344, 0xfff2ba]
const gravel = [0x8a8c71, 0x9a917b, 0xb2a997, 0xbab987]

export function buildForest(p, obstacles, group) {
  const { piece, box, cyl, glow, shadow, block, pick, rnd } = p
  const trees = grove(group, p.playerPos)
  const reserved = [...locations, ...spawns, ...villagers, ...Object.values(stops).map(([x, z]) => ({ x, z }))]
  const centers = [
    [-26, 16, 7.2],
    [-39, 10, 4.6],
    [-39, 24, 4.6],
    [6, 16, 5.1],
    [6, -14, 5.1],
    [-26, -14, 5.1],
    [34, -19, 8.8],
    [32, 23, 4.6],
    [32, 7, 3.1],
    [34, 1, 4.7],
  ]
  const clear = (x, z, r) =>
    !obstacles.some((o) => (o.x - x) ** 2 + (o.z - z) ** 2 < (o.r + r) ** 2) &&
    !reserved.some((o) => (o.x - x) ** 2 + (o.z - z) ** 2 < (o.kind === 'lantern' ? 4.6 : 2.3) ** 2)
  const edge = (x, z) => Math.abs(x) > 51 || Math.abs(z) > 39
  const pink = (x, z) => z < 2 && x > -9 && x < 21
  const frozen = (x, z) => x > 21 && z < -25
  const ice = (x, z) => ((x - 35) / 10.8) ** 2 + ((z + 33.5) / 6.9) ** 2 < 1
  const crop = (x, z) => x > 34.4 && x < 45.7 && z > 4 && z < 12
  function bush(x, z, s) {
    shadow(x, z, s * 1.7, s * 1.4)
    const hue = pick([0x36482b, 0x3e572c, 0x53662e, 0x66733a])
    for (let i = 0; i < 10; i++) {
      const a = i * 2.4,
        r = s * 0.043 * i
      const w = s * rnd(0.29, 0.58)
      piece(
        'tuft',
        i % 4 === 0 ? pick(grasses) : hue,
        x + r * Math.sin(a),
        0,
        z + r * Math.cos(a),
        w,
        w * 1.34,
        w * 0.94,
        a,
        0.18,
      )
    }
  }
  function tree(x, z, s, kind, ancient = false) {
    shadow(x, z, 3.7 * s, 2.71 * s)
    shadow(x, z, 1.51 * s, 1.26 * s)
    block(x, z, 0.34 * s * (ancient ? 1.32 : 1))
    trees.plant(kind, x, z, s, Math.floor(rnd(0, 4)))
    if (ancient)
      for (const side of [-1, 1]) {
        const xx = x + side * 0.76,
          zz = z + 0.12
        cyl(0x49362a, xx, 2.45, zz, 0.027, 1.8, 0.027)
        piece('lantern', 0xb54420, xx, 1.58, zz, 0.31, 0.52, 0.31)
        glow(xx, 1.36, zz, 0.104, 0.104, 0.104)
      }
  }
  function flowerBeds(x, z, s, count, colors = flowers) {
    const color = pick(colors)
    for (let i = 0; i < count; i++) {
      const xx = x + rnd(-0.69, 0.69) * s,
        zz = z + rnd(-0.47, 0.47) * s,
        h = rnd(0.19, 0.4)
      const w = rnd(0.1, 0.21)
      piece('tuft', pick(grasses), xx, 0.01, zz, w * 2.1, h, w * 1.6, rnd(-1, 1))
      piece('ball', color, xx, h * 0.76, zz, w, w * 0.77, w * 0.9, rnd(-1, 1))
    }
  }
  // Deliberate sightlines around the square. The old tree marks the elder's corner.
  tree(-19.13, 13.19, 0.56, 'sparse', true)
  tree(-36.12, 11.77, 0.58, 'sparse')
  tree(-30.51, 28.44, 0.89, 'oak')
  tree(-17.52, 25.72, 0.87, 'ash')
  tree(-14.34, 12.6, 0.75, 'peach')
  tree(-24.36, 28.39, 0.76, 'peach')
  for (const [x, z] of [
    [-31.89, 18.45],
    [-31.4, 19],
    [-24, 23.24],
    [-22, 22.5],
    [-18.2, 22.57],
    [-33, 23.8],
    [-36.1, 23.4],
    [-18.7, 11.3],
    [-17.9, 13],
    [-16.06, 12.1],
  ]) {
    bush(x, z, rnd(0.64, 1.28))
    flowerBeds(x + 0.41, z + 0.47, 0.93, 9)
  }
  // A terraced vegetable garden just past the low rail.
  for (let i = 0; i < 5; i++) {
    const x = -22.53 + i * 1.15
    shadow(x, 26.3, 1.45, 6.3)
    for (let k = 0; k < 8; k++) {
      const z = 24.03 + k * 0.64
      piece('tuft', 0x445b28, x, 0.02, z, 0.79, 0.51, 0.73, rnd(-0.65, 0.76))
      piece('tuft', 0x748238, x, 0.02, z, 0.76, 0.48, 0.68, 1.72)
      piece('ball', i % 2 ? 0x657735 : 0x4e6723, x, 0.14, z, 0.45, 0.29, 0.4, rnd(0, 5))
      piece('ball', i % 2 ? 0x9aab4e : 0xa35b2c, x + 0.07, 0.27, z, 0.19, 0.18, 0.22)
    }
  }
  // Wooden pier and mooring posts, separate from the walkable road bridge.
  for (let i = 0; i < 12; i++) {
    box(i % 3 === 0 ? 0xb97948 : 0xaa693e, -16.72 + i * 0.43, 0.018, 19.8, 0.404, 0.117, 2.27)
  }
  for (const zz of [18.8, 20.8])
    for (const xx of [-15.58, -12.24]) {
      cyl(0x79482d, xx, 0.25, zz, 0.21, 0.64, 0.21)
      cyl(0xdba66d, xx, 0.45, zz, 0.24, 0.09, 0.24)
    }
  // Driftwood, reeds and pale stones break up the water line.
  for (let i = 0; i < 280; i++) {
    const x = -10 + (i % 2 === 0 ? -1 : 1) * rnd(2.42, 3.01),
      z = rnd(-46, 46)
    if (Math.abs(z - 16) < 3.1 || Math.abs(z + 14) < 3.1 || (Math.abs(z - 19.8) < 1.4 && x < -10)) continue
    const s = rnd(0.17, 0.56)
    piece('rock', pick(gravel), x, 0.06, z, s, s * 0.74, s * 1.18, rnd(0, 6))
    if (i % 2) piece('tuft', pick(grasses), x, 0.02, z + 0.28, 0.54, rnd(0.31, 0.81), 0.59, rnd(0, 3))
  }
  // Reserve the farm, town square, entrances, and the approach to each encounter.
  for (let i = 0; i < 2070; i++) {
    const x = rnd(-61, 61),
      z = rnd(-47, 47)
    const bay = x > 21 && z >= 15
    const valley = x > 21 && z > 1 && z < 15
    if (Math.abs(x + 10) < 3.64 || roadDistance(x, z) < 1.45 || crop(x, z) || ice(x, z)) continue
    if ((x > -43 && x < -13 && z > 5 && z < 32) || (x > 49.8 && z > 1)) continue
    if (centers.some(([cx, cz, r]) => Math.hypot(cx - x, cz - z) < r)) continue
    if (bay && i % 6 !== 0) continue
    if (!edge(x, z) && !pink(x, z) && !valley && !frozen(x, z) && i % 3 !== 0) continue
    if (!clear(x, z, 2.13)) continue
    let kind
    if (valley) kind = pick(['sparse', 'ash', 'ash', 'oak', 'bare'])
    else if (frozen(x, z)) kind = pick(['snow', 'snow', 'pine'])
    else if (pink(x, z)) kind = pick(['peach', 'rowan', 'rowan', 'peach', 'bare'])
    else if (z < 0) kind = pick(['pine', 'pine', 'sparse', 'bare'])
    else if (x > -7 && x < 21) kind = pick(['peach', 'peach', 'peach', 'peach', 'ash'])
    else kind = pick(['ash', 'sparse', 'sparse', 'oak', 'bare'])
    const size = edge(x, z) ? rnd(1.05, 1.46) : rnd(0.81, 1.3)
    // Keep south-side crowns from covering roads, spawn points and the cart.
    const crossesRoad = roadDistance(x, z - 4.25 * size) < 0.28
    const hidesPoint = reserved.some((q) => Math.abs(q.x - x) < 1.86 && z - q.z > 1 && z - q.z < 6.48 * size)
    const scale = crossesRoad || hidesPoint ? Math.min(0.77, size) : size
    tree(x, z, scale, hidesPoint && kind !== 'snow' && kind !== 'pine' ? 'sparse' : kind)
  }
  trees.bake()

  // The bay has low beds of reeds and cattails. Tall vegetation stays near the
  // briny pools and the coast so that it doesn't screen the route east.
  for (const [cx, cz, r] of [
    [27, 17, 1.5],
    [34, 28, 2.1],
    [36, 16, 1.2],
    [41, 20, 2.6],
    [30, 32, 1.6],
    [44, 34, 2.3],
  ]) {
    for (let j = 0; j < 25; j++) {
      const a = j * 2.4
      const x = cx + Math.cos(a) * r,
        z = cz + Math.sin(a) * r * 0.54
      const h = rnd(0.42, 1.2)
      piece('tuft', pick(grasses), x, 0, z, 0.44, h, 0.39, a)
      if (j % 3 === 0) {
        box(0x7e8143, x, h * 0.5, z, 0.04, h, 0.031)
        piece('ball', 0x875331, x, h, z, 0.09, 0.32, 0.09)
      }
    }
  }
  for (let i = 0; i < 4700; i++) {
    const x = rnd(-55, 55),
      z = rnd(-42, 42)
    if (Math.abs(x + 10) < 3 || Math.hypot(x - 34, z + 19) < 8.6 || roadDistance(x, z) < 0.29) continue
    if (Math.hypot(x + 26, z - 16) < 7.18 || crop(x, z) || ice(x, z) || (x > 51.9 && z > 1)) continue
    if (x > -23.44 && x < -17.23 && z > 23.45 && z < 29.13) continue
    if (frozen(x, z)) {
      if (i % 3 === 0)
        piece(
          'rock',
          pick([0xcbdceb, 0xf1f5fb, 0x718493]),
          x,
          0.03,
          z,
          rnd(0.21, 0.65),
          rnd(0.11, 0.42),
          rnd(0.21, 0.46),
        )
      continue
    }
    if (i % 17 === 0) bush(x, z, rnd(0.5, 1.24))
    if (i % 11 === 0 && !(x > 21 && z > 1 && z < 15))
      flowerBeds(x, z, 1.2, Math.floor(rnd(4, 9)), z < 1 ? [0xe6816d, 0xffb8a1, 0xfde2d4] : flowers)
    if (i % 5 === 0) piece('rock', pick(gravel), x, 0.03, z, rnd(0.13, 0.52), rnd(0.12, 0.29), rnd(0.17, 0.39))
    for (let j = 0; j < 3; j++) {
      const s = rnd(0.17, 0.41)
      piece(
        'tuft',
        pick(grasses),
        x + rnd(-0.45, 0.45),
        -0.014,
        z + rnd(-0.45, 0.45),
        s,
        s * rnd(0.43, 1.09),
        s,
        rnd(-1.9, 1.9),
      )
    }
  }
}
