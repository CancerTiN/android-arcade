// Small landmarks are built from the world's instanced meshes. Each frame uses
// local X along the facade and local Z toward the viewer.
const oak = 0x7b5033,
  walnut = 0x493225,
  birch = 0xad8051,
  iron = 0x393d3c,
  copper = 0xbf8844,
  hemp = 0xd3b37b
const wood = [0x80573a, 0x865636, 0x71462e, 0x905e3e, 0x6a462c]
const hay = [0xc39145, 0xb18a46, 0x977039, 0xd5a954, 0xb48138, 0xc1974b]
const stone = [0x817869, 0x6c6258, 0xa28e76, 0x918069]
const sides = [-1, 1],
  tau = Math.PI * 2

function frame(p, x, z, angle = 0) {
  const c = Math.cos(angle),
    s = Math.sin(angle)
  const X = (u, v) => x + c * u + s * v,
    Z = (u, v) => z - s * u + c * v
  const piece = (type, col, u, y, v, w, h, d, a = 0, rx = 0, rz = 0, mode) =>
    p.piece(type, col, X(u, v), y, Z(u, v), w, h, d, a + angle, rx, rz, mode)
  const box = (...args) => piece('box', ...args)
  // A timber, rope or thatch strand between two arbitrary anchor points.
  function beam(col, from, to, width, depth = width) {
    const [u, h, v] = from,
      [endU, endH, endV] = to
    const dx = endU - u,
      dy = endH - h,
      dz = endV - v
    box(
      col,
      u + dx / 2,
      h + dy / 2,
      v + dz / 2,
      width,
      depth,
      Math.hypot(dx, dy, dz),
      Math.atan2(dx, dz),
      -Math.atan2(dy, Math.hypot(dx, dz)),
    )
  }
  return {
    box,
    piece,
    beam,
    cyl: (...args) => piece('cylinder', ...args),
    block: (u, v, r) => p.block(X(u, v), Z(u, v), r),
    shadow: (u, v, w, d) => p.shadow(X(u, v), Z(u, v), w, d),
  }
}

function mailCoach(p) {
  const { box, piece, cyl, beam, shadow, block } = frame(p, -34.98, 14.78, 0.16)
  shadow(0, 0, 4.46, 3.1)
  for (const s of sides) {
    block(s * 0.65, 0, 0.76)
    box(walnut, -0.97, 0.97, s * 0.56, 4.24, 0.12, 0.12)
    box(walnut, 0, 0.64, s * 0.66, 2.79, 0.19, 0.18)
    for (let i = 0; i < 3; i++) box(wood[i], 0, 0.84 + i * 0.18, s * 0.74, 2.41, 0.17, 0.16)
    for (const t of sides) box(birch, t * 0.97, 1.04, s * 0.84, 0.13, 0.73, 0.11)
    // Wheel rim, spokes, riveted axle cap.
    const v = 0.96 * s
    for (let i = 0; i < 14; i++) {
      const a = (tau * i) / 14
      box(iron, 0.68 * Math.cos(a), 0.72 + 0.68 * Math.sin(a), v, 0.327, 0.115, 0.16, 0, 0, a + Math.PI / 2)
      box(
        birch,
        0.63 * Math.cos(a),
        0.72 + 0.63 * Math.sin(a),
        v + s * 0.041,
        0.302,
        0.072,
        0.13,
        0,
        0,
        a + Math.PI / 2,
      )
      if (i % 2 === 0) beam(oak, [0, 0.72, v], [0.61 * Math.cos(a), 0.72 + 0.61 * Math.sin(a), v], 0.085)
    }
    cyl(copper, 0, 0.72, v, 0.32, 0.33, 0.32, 0, Math.PI / 2)
    cyl(iron, 0, 0.72, v + s * 0.17, 0.15, 0.07, 0.15, 0, Math.PI / 2)
  }
  const fabric = [0x3d6158, 0x466e56, 0x47694e, 0x4c7356]
  for (let i = 0; i < 10; i++) {
    const a = ((i + 0.5) * Math.PI) / 10
    const arch = (r) => [r * Math.sin(a), r * Math.cos(a)]
    const [y, z] = arch(0.86)
    box(fabric[i % 4], 0, 1.45 + y, z, 2.65, 0.297, 0.08, 0, -a)
    for (const u of [-1.3, -0.48, 0.48, 1.3]) {
      const [dy, dz] = arch(0.912)
      box(Math.abs(u) > 1 ? birch : hemp, u, 1.45 + dy, dz, 0.084, 0.3, 0.063, 0, -a)
    }
  }
  // Sealed mail satchel strapped to the tailboard.
  box(0x7e3329, 1.25, 1.18, 0, 0.45, 0.78, 1.33)
  box(hemp, 0.79, 1.52, 0.93, 0.89, 0.54, 0.08)
  for (const s of sides) beam(oak, [0.79, 1.46, 0.99], [0.79 + s * 0.43, 1.77, 0.99], 0.045)
  piece('ball', 0xa63724, 0.79, 1.5, 1.03, 0.16, 0.16, 0.09)
  // Long-eared pack mule in a leather bridle, facing west.
  shadow(-3.04, 0, 3.42, 1.98)
  block(-2.8, 0, 0.59)
  block(-3.69, 0, 0.43)
  const hide = 0x805b44
  piece('lantern', hide, -2.94, 1.07, 0, 1.72, 0.96, 0.89)
  for (const s of sides) {
    for (const t of sides) {
      const u = -2.92 + 0.52 * s,
        v = t * 0.26
      beam(hide, [u, 1, v], [u + 0.06 * t, 0.43, v], 0.2)
      beam(0x503628, [u + 0.06 * t, 0.46, v], [u - 0.05, 0.12, v], 0.15)
      box(iron, u - 0.07, 0.09, v, 0.25, 0.2, 0.22)
    }
    box(0x783726, -2.89, 1.24, s * 0.41, 0.71, 0.57, 0.13)
    box(hemp, -2.89, 1.23, s * 0.5, 0.13, 0.58, 0.05)
    beam(walnut, [-3.23, 1.46, s * 0.34], [-3.61, 1.02, s * 0.31], 0.14)
    beam(walnut, [-3.99, 1.72, s * 0.24], [-1.03, 1.28, s * 0.61], 0.045)
    piece('lantern', hide, -3.64, 2.21, s * 0.15, 0.15, 0.65, 0.18, 0, 0.24 * s, -0.16)
    piece('ball', 0x241f1d, -3.92, 1.93, s * 0.268, 0.11, 0.13, 0.09)
  }
  piece('lantern', hide, -3.51, 1.49, 0, 0.63, 1.18, 0.63, 0, 0, 0.47)
  piece('lantern', walnut, -3.35, 1.69, 0, 0.22, 0.82, 0.32, 0, 0, 0.61)
  piece('lantern', hide, -3.84, 1.86, 0, 0.76, 0.59, 0.6, 0, 0, 0.43)
  piece('lantern', 0xc3a17b, -4.12, 1.66, 0, 0.53, 0.44, 0.51)
  box(walnut, -4.02, 1.72, 0, 0.09, 0.47, 0.53, 0, 0, 0.52)
  piece('lantern', walnut, -2.12, 0.89, 0, 0.22, 0.84, 0.27, 0, 0, 0.26)
}

function farmstead(p, rnd, pick) {
  const { box, piece, cyl, beam, shadow, block } = frame(p, 34, 1, -0.34)
  shadow(0, 0, 9.36, 7.41)
  for (const u of [-1.52, 0, 1.52]) block(u, 0, 1.71)
  box(walnut, 0, 0.32, 0, 5.83, 0.64, 3.49)
  box(0x53422c, 0, 1.55, 0, 5.47, 2.54, 3.22)
  for (let i = 0; i < 11; i++) {
    const y = 0.56 + i * 0.213
    box(pick(wood), 0, y, 1.62, 5.65, 0.2, 0.15)
    for (const s of sides) box(pick(wood), 2.73 * s, y, 0, 0.14, 0.21, 3.58)
  }
  for (const s of sides) {
    for (const t of sides) {
      const u = s * 2.66,
        v = t * 1.57
      box(walnut, u, 1.56, v, 0.29, 3.03, 0.31)
      box(pick(stone), u, 0.36, v, 0.57, 0.74, 0.54)
      beam(walnut, [u, 1.82, v], [u - 0.87 * s, 2.79, v], 0.19)
    }
    box(0x443326, 1.7 * s, 1.57, 1.71, 1.26, 1.43, 0.23)
    box(0xe7a253, 1.7 * s, 1.59, 1.85, 0.92, 1.07, 0.09, 0, 0, 0, 'light')
    box(oak, 1.7 * s, 1.61, 1.94, 0.081, 1.09, 0.12)
    for (const y of [1.39, 1.79]) box(oak, 1.7 * s, y, 1.94, 0.95, 0.078, 0.12)
    box(birch, 1.7 * s, 0.95, 1.87, 1.46, 0.16, 0.45)
    box(walnut, s * 0.83, 1.44, 1.78, 0.22, 2.65, 0.31)
  }
  box(0x281f17, 0, 1.34, 1.79, 1.51, 2.31, 0.21)
  for (let i = -3; i <= 3; i++) box(pick(wood), i * 0.181, 1.39, 1.93, 0.169, 2.06, 0.1)
  for (const y of [0.79, 1.94]) box(walnut, 0, y, 2, 1.32, 0.13, 0.12)
  beam(birch, [-0.52, 0.86, 2.04], [0.55, 1.89, 2.04], 0.11)
  piece('ball', copper, 0.45, 1.26, 2.12, 0.17, 0.17, 0.17)
  for (let i = 0; i < 2; i++) box(pick(stone), 0, 0.09 + 0.17 * i, 2.71 - 0.47 * i, 2.31 - i * 0.24, 0.2, 0.56)
  // Overlapping sheaves under crossed ridge poles. Individual strands are
  // uneven at the eaves, as on a roof recently patched with fresh straw.
  for (const side of sides) {
    const a = side * 0.742
    box(0x5b432a, 0, 3.61, side * 1.1, 6.77, 0.31, 3.21, 0, a)
    for (let i = 0; i < 40; i++) {
      const u = (i - 19.5) * 0.167
      box(pick(hay), u, 3.74, side * 1.1, 0.188, rnd(0.23, 0.39), rnd(3.13, 3.48), 0, a)
      box(pick(hay), u + 0.025, 4.33, side * 0.66, 0.157, 0.29, rnd(1.91, 2.22), 0, a - 0.07 * side)
      if (side === 1) {
        const fray = Math.sin(i * 2.17)
        beam(hay[(i + 1) % hay.length], [u, 3.78, 1.46], [u + 0.07 * fray, 2.69 + 0.12 * fray, 2.53], 0.042)
        beam(hay[(i + 3) % hay.length], [u, 4.79, 0.5], [u + 0.06 * fray, 3.77 + 0.13 * fray, 1.55], 0.03)
      }
    }
    for (let j = -3; j <= 3; j++)
      beam(j % 3 === 0 ? walnut : oak, [j * 1.11, 2.88, side * 2.49], [j * 1.11, 5.36, -side * 0.23], 0.115)
    box(walnut, 0, 3.66, side * 1.68, 6.95, 0.13, 0.15)
    box(walnut, 0, 4.74, side * 0.68, 6.92, 0.12, 0.14)
    for (let i = 0; i < 9; i++) box(pick(wood), side * 2.71, 2.85 + i * 0.18, 0, 0.14, 0.18, 3.1 - i * 0.34)
  }
  box(0x734d27, 0, 5.02, 0, 6.96, 0.23, 0.32)
  p.chimneys.push({ x: 35.58, y: 5.67, z: 0.82 })
  p.box(0x695343, 35.58, 4.94, 0.82, 0.8, 1.22, 0.85, -0.34)
  for (let i = 0; i < 5; i++) p.box(pick(stone), 35.58, 4.65 + i * 0.18, 0.82, 0.84, 0.164, 0.89, -0.34)
  p.box(walnut, 35.58, 5.53, 0.82, 1.03, 0.19, 1.04, -0.34)
  p.box(0x2d251b, 35.58, 5.64, 0.82, 0.72, 0.06, 0.73, -0.34)
  // Tied log pile and grain sacks beside the door.
  shadow(3.42, 0.94, 3.06, 3.04)
  block(3.54, 0.69, 0.77)
  for (let row = 0; row < 3; row++)
    for (let j = 0; j < 4 - row; j++) {
      const u = 3.56 + (j + row / 2 - 1.5) * 0.39,
        y = 0.22 + row * 0.33,
        v = rnd(0.72, 1)
      cyl(pick(wood), u, y, v, 0.41, 2.09, 0.41, 0, Math.PI / 2)
      cyl(birch, u, y, v + 1.05, 0.33, 0.04, 0.33, 0, Math.PI / 2)
    }
  for (let j = 0; j < 3; j++) {
    const u = -2.54 + 0.48 * j,
      v = 2.22 + 0.21 * (j % 2),
      h = rnd(0.73, 1.12)
    piece('lantern', j === 1 ? 0x9a7348 : 0xb69565, u, h * 0.45, v, 0.7, h, 0.72)
    cyl(walnut, u, h * 0.84, v, 0.27, 0.09, 0.27)
    piece('taper', hemp, u, h * 0.98, v, 0.34, 0.24, 0.34, 0, 0, Math.PI)
  }
  block(-2.1, 2.2, 0.65)
}

function cropland(p, rnd, pick) {
  const { box, piece, beam, shadow, block } = frame(p, 40.24, 8.16, -0.37)
  const greens = [0x45601f, 0x71932a, 0x71802b, 0x607527, 0x8b973d]
  const earth = [0x8b552e, 0xa76938, 0x8d592f, 0x9b632e]
  // The furrows and seedlings are low enough to run through. Fence openings
  // link the crop rows to the paths on both sides of the valley.
  for (let j = -4; j <= 4; j++) {
    const v = j * 0.798
    box(0x6d472e, 0, 0.02, v, 8.59, 0.089, 0.756)
    for (const s of sides) box(pick(earth), 0, 0.069, v + 0.21 * s, 8.51, 0.082, 0.32, 0, 0.48 * s)
    for (let i = -11; i <= 11; i++) {
      const u = i * 0.369
      box(pick(earth), u, 0.126, v, 0.385, 0.084, 0.32, 0, rnd(-0.19, 0.16))
      const h = rnd(0.24, 0.53)
      piece('tuft', pick(greens), u, 0.16, v, 0.6, h * 1.18, 0.58, rnd(-0.44, 0.48))
      piece('tuft', pick(greens), u, 0.16, v, 0.41, h * 0.88, 0.43, rnd(0.87, 1.88))
    }
  }
  for (const [u0, u1, v] of [
    [-4.48, -1.66, -3.81],
    [1.34, 4.44, -3.81],
    [-0.84, 3.84, 3.81],
  ]) {
    const n = Math.ceil((u1 - u0) / 1.6),
      step = (u1 - u0) / n
    for (let j = 0; j <= n; j++) {
      const u = u0 + j * step,
        h = rnd(0.87, 1.18)
      box(pick(wood), u, h / 2, v, 0.18, h, 0.17, 0, 0, rnd(-0.12, 0.12))
      box(hemp, u, 0.71, v, 0.21, 0.1, 0.2)
      shadow(u, v, 0.83, 0.76)
      block(u, v, 0.25)
      if (j < n) {
        for (const y of [0.33, 0.68])
          beam(oak, [u - 0.08, y, v], [u + step + 0.08, y + rnd(-0.046, 0.046), v], 0.104)
      }
    }
  }
  for (const [x, z, size] of [
    [38.62, 2.61, 1.04],
    [45.58, 12.21, 0.91],
    [35.72, 12.54, 0.79],
  ]) {
    p.block(x, z, size * 0.94)
    p.shadow(x, z, size * 3.36, size * 3.14)
    p.piece('taper', 0x927137, x, 0.76 * size, z, 2.18 * size, 1.54 * size, 2.18 * size)
    p.piece('cone', 0xc69a49, x, 1.91 * size, z, 1.46 * size, 1.28 * size, 1.46 * size)
    for (let i = 0; i < 46; i++) {
      const a = (i * tau) / 46
      const r = size * rnd(0.53, 0.69),
        y = size * rnd(1.02, 1.16)
      p.box(
        pick(hay),
        x + r * Math.sin(a),
        y,
        z + r * Math.cos(a),
        0.19 * size,
        2.37 * size,
        0.17 * size,
        a,
        -0.37,
      )
    }
    p.cyl(oak, x, 2.15 * size, z, 0.71 * size, 0.094 * size, 0.71 * size)
    p.piece('taper', 0xb4873a, x, 2.42 * size, z, 0.47 * size, 0.47 * size, 0.51 * size, 0, 0, Math.PI)
  }
}

export function buildFrontier(p) {
  let seed = 20522
  const rnd = (lo, hi) => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return lo + ((hi - lo) * seed) / 4294967296
  }
  const pick = (list) => list[Math.floor(rnd(0, list.length))]
  mailCoach(p)
  farmstead(p, rnd, pick)
  cropland(p, rnd, pick)
  fishingBay(p, pick)
  lakeArch(p, rnd)
}

function skiff(p, x, z, a, moored) {
  const { beam, box, shadow, block, piece } = frame(p, x, z, a)
  shadow(0, 0, 6.83, 3.21)
  if (!moored) for (const u of [-1.39, 0, 1.39]) block(u, 0, 0.91)
  const profile = (u) => Math.cos(u * 0.55)
  for (let i = -7; i <= 7; i++) {
    const u = i * 0.336,
      w = profile(u)
    box(i % 2 ? oak : birch, u, 0.19 + 0.18 * (1 - w), 0, 0.337, 0.12, w * 1.96)
    for (const s of sides) {
      for (let row = 0; row < 4; row++) {
        const color = [walnut, oak, 0x486965, birch][row]
        const side = (v) => [
          v,
          0.25 + 0.17 * row + 0.31 * (1 - profile(v)),
          s * (0.89 + row * 0.074) * profile(v),
        ]
        beam(color, side(u - 0.175), side(u + 0.175), 0.13, 0.174)
      }
    }
  }
  for (const s of sides) {
    box(birch, s * 0.93, 0.73, 0, 0.49, 0.135, 1.97)
    box(walnut, s * 2.54, 0.76, 0, 0.14, 0.84, 0.32, 0, 0, -s * 0.36)
  }
  box(0x724b33, 0, 0.78, 0, 0.4, 0.13, 2.17)
  beam(0xb08552, [-1.79, 0.89, -0.38], [1.12, 0.94, 0.68], 0.09)
  box(hemp, 1.39, 0.94, 0.79, 0.83, 0.094, 0.28, -0.35)
  for (let i = 0; i < 5; i++)
    piece(
      'lantern',
      i % 2 ? 0x7ca7a3 : 0xabc4ac,
      -0.47 + 0.02 * i,
      0.35,
      0.27 * i - 0.62,
      0.59,
      0.18,
      0.17,
      i * 0.2,
    )
  if (moored) {
    box(oak, 0.61, 2.3, 0, 0.12, 4.35, 0.12)
    beam(hemp, [-2.48, 1.05, 0], [0.61, 4.29, 0], 0.033)
    beam(hemp, [2.48, 1.05, 0], [0.61, 4.29, 0], 0.033)
    for (let i = 0; i < 7; i++) {
      const width = 2.46 - i * 0.28
      box(
        i % 3 === 0 ? 0x924333 : 0xcfb47e,
        0.5 - width / 2,
        1.35 + i * 0.39,
        -0.09 * Math.sin(i * 0.54),
        width,
        0.395,
        0.093,
      )
    }
  }
}

function fishingBay(p, pick) {
  skiff(p, 39.24, 24.81, 0.38, false)
  skiff(p, 54.5, 28.18, -0.38, true)
  const { box, cyl, piece, shadow, beam, block } = frame(p, 35.32, 19.41, -0.13)
  shadow(0, 0, 5.46, 1.73)
  for (const s of sides) {
    block(1.83 * s, 0, 0.27)
    cyl(walnut, 1.83 * s, 1.35, 0, 0.19, 2.78, 0.19)
    for (const y of [0.36, 2.32, 2.47]) cyl(hemp, 1.83 * s, y, 0, 0.23, 0.11, 0.23)
  }
  // Fishing net hung out to dry. Both diagonal strands follow the sagging line.
  const node = (i, j) => [
    (i - 6) * 0.304,
    2.41 - 0.22 * j - 0.46 * Math.sin((i * Math.PI) / 12),
    0.071 * Math.sin(j * 0.82),
  ]
  for (let i = 0; i < 12; i++) {
    beam(hemp, node(i, 0), node(i + 1, 0), 0.057)
    if (i % 2 === 0) piece('lantern', 0xa85431, ...node(i, 0), 0.18, 0.25, 0.18)
    for (let j = 0; j < 7; j++) beam(0x72553b, node(i, j + (i % 2)), node(i + 1, j + ((i + 1) % 2)), 0.035)
    for (let j = 0; j < 7; j++) beam(0x836543, node(i, j + ((i + 1) % 2)), node(i + 1, j + (i % 2)), 0.029)
  }
  // Fish cutout points east toward the timber jetty.
  const sign = frame(p, 33.89, 22.34, -0.21)
  sign.shadow(0, 0, 2.31, 1.71)
  sign.block(0, 0, 0.33)
  sign.box(walnut, 0, 1.29, 0, 0.23, 2.62, 0.23)
  for (let i = 0; i < 3; i++)
    sign.box(wood[2 + i], 0, 1.76 + 0.31 * i, 0, 2.28 - 0.24 * Math.abs(i - 1), 0.3, 0.18)
  sign.piece('lantern', 0xe4d2a6, 0.15, 2.04, 0.145, 1.18, 0.56, 0.1)
  sign.piece('cone', 0xdaba74, -0.59, 2.04, 0.15, 0.61, 0.51, 0.09, 0, 0, -Math.PI / 2)
  sign.piece('ball', iron, 0.44, 2.09, 0.21, 0.094, 0.1, 0.07)
  for (let i = 0; i < 15; i++) {
    const u = 49.42 + i * 0.438
    p.box(pick(wood), u, 0.12, 25.05, 0.424, 0.23, 2.84)
    for (const s of sides) {
      p.cyl(walnut, u, 0.25, 25.05 + s * 1.21, 0.064, 0.05, 0.064)
      if (i % 5 === 0 || i === 14) {
        p.cyl(oak, u, 0.46, 25.05 + s * 1.34, 0.29, 0.95, 0.29)
        p.cyl(hemp, u, 0.81, 25.05 + s * 1.34, 0.33, 0.14, 0.33)
      }
    }
  }
}

function lakeArch(p, rnd) {
  const { box, piece, block, shadow } = frame(p, 39.46, -33.08, 0.26)
  const ice = [0x85bacf, 0xb2d4dc, 0x91bbcb, 0xa4cddd]
  for (const s of sides) {
    const u = s * 1.93
    shadow(u, 0, 3.16, 2.36)
    block(u, 0, 0.77)
    for (let i = 0; i < 5; i++) {
      const w = 1.15 - 0.062 * i
      box(ice[i % 4], u, 0.31 + i * 0.58, 0, w, 0.568, w, 0.03 * (i % 2))
    }
    for (const y of [0.5, 2.62]) {
      box(0x467287, u, y, 0, 1.18, 0.26, 1.17)
      box(0xf0fbff, u, y + 0.16, 0, 1.23, 0.11, 1.19)
    }
    for (let j = 0; j < 5; j++) {
      const a = j * 2.4
      piece(
        'crystal',
        ice[j % 4],
        u + 0.71 * Math.cos(a),
        0.56,
        0.62 * Math.sin(a),
        0.53,
        rnd(1.62, 2.65),
        0.61,
        0,
        0.31 * Math.sin(a),
        -0.31 * Math.cos(a),
      )
    }
  }
  for (let i = -5; i <= 5; i++) {
    const a = (i * Math.PI) / 11,
      u = 1.93 * Math.sin(a),
      y = 2.78 + 1.93 * Math.cos(a)
    box(ice[(i + 5) % 4], u, y, 0, 0.7, 0.94, 1.05, 0, 0, -a)
    box(0xf4ffff, u + 0.49 * Math.sin(a), y + 0.49 * Math.cos(a), 0, 0.73, 0.16, 1.12, 0, 0, -a)
    piece('cone', 0xc4f4fc, u, y - 0.47, 0.38, 0.23, rnd(0.69, 1.21), 0.29, 0, 0, Math.PI)
  }
  piece('crystal', 0x4384a0, 0, 4.84, 0.52, 0.98, 1.68, 0.6)
  piece('crystal', 0x9dffff, 0, 4.86, 0.75, 0.54, 1.06, 0.37, 0, 0, 0, 'light')
  // Snow-dusted runners and a tipped freight sled on the far ice.
  const sled = frame(p, 29.76, -35.87, -0.58)
  sled.shadow(0, 0, 4.1, 2.24)
  for (const s of sides) {
    sled.block(s * 0.79, 0, 0.61)
    sled.box(iron, 0, 0.65 + s * 0.58, 0.38, 3.16, 0.12, 0.13)
    sled.beam(iron, [1.51, 0.65 + s * 0.58, 0.38], [2.04, 0.63 + s * 0.58, 0.1], 0.11)
    sled.box(0xe5eef2, 0, 0.74 + s * 0.58, 0.38, 3.12, 0.064, 0.14)
    sled.box(walnut, s * 0.91, 0.7, 0, 0.17, 1.47, 0.21)
    for (const t of sides) sled.box(oak, s * 0.91, 0.7 + t * 0.54, 0.2, 0.14, 0.14, 0.68)
  }
  for (let i = 0; i < 4; i++) sled.box(i % 2 ? 0x954836 : oak, 0, 0.19 + i * 0.34, -0.17, 2.81, 0.3, 0.13)
  sled.box(0xf3f8fc, 0, 1.42, -0.15, 2.85, 0.17, 0.41)
}
