// Landmarks have their own static shapes. Small movable and collectible props
// belong to the game and are not part of these geometry batches.
export function buildLandmarks(p) {
  const { piece, box, cyl, pick, shadow, block, glow, rnd } = p
  const iron = 0x404b57,
    granite = 0x71878a,
    dark = 0x415c60,
    gold = 0xe0b676,
    oak = 0x794534
  const rockColors = [0x4e777e, 0x668684, 0x526a77, 0x425764, 0x61858a]
  const rock = (x, z, w, h, d, solid = true) => {
    shadow(x, z, w * 1.44, d * 1.4)
    piece('rock', pick(rockColors), x, h * 0.31, z, w, h, d, rnd(-0.4, 0.4), rnd(-0.28, 0.28), rnd(-0.15, 0.15))
    if (solid) block(x, z, Math.min(w, d) * 0.42)
  }
  function stela(x, z, s, broken = false) {
    shadow(x, z, 2.77 * s, 2.54 * s)
    block(x, z, 0.75 * s)
    for (const [y, h, w, col] of [
      [0.14, 0.33, 1.75, dark],
      [0.38, 0.21, 1.53, granite],
      [0.55, 0.23, 1.37, dark],
    ]) {
      box(col, x, y * s, z, w * s, h * s, w * s)
    }
    const height = (broken ? rnd(0.39, 1.25) : 2.92) * s
    box(0x627477, x, 0.56 * s + height * 0.5, z, s, height, s)
    if (broken) {
      piece('rock', granite, x, 0.58 * s + height, z, 1.32 * s, 0.76 * s, 1.27 * s, 0.28, 0.19, 0.43)
      return
    }
    for (const side of [-1, 1]) {
      box(0x859294, x + side * 0.43 * s, 2.04 * s, z + 0.49 * s, 0.11 * s, 2.77 * s, 0.11 * s)
    }
    for (const [y, w, h, c] of [
      [0.81, 1.17, 0.14, gold],
      [3.48, 1.43, 0.27, dark],
      [3.74, 1.64, 0.21, granite],
      [3.95, 1.22, 0.29, dark],
    ]) {
      box(c, x, y * s, z, w * s, h * s, w * s)
    }
    box(iron, x, 2.12 * s, z + 0.5 * s, 0.55 * s, 0.55 * s, 0.12 * s, 0, 0, Math.PI / 4)
    box(0x9afae7, x, 2.12 * s, z + 0.57 * s, 0.28 * s, 0.28 * s, 0.14 * s, 0, 0, Math.PI / 4, 'light')
    piece('crystal', 0x7bedd8, x, 4.55 * s, z, 0.66 * s, 1.43 * s, 0.66 * s, 0, 0, 0, 'light')
  }
  for (let i = 0; i < 12; i++) {
    if (i === 5 || i === 6 || i === 9) continue
    const a = (i * Math.PI) / 6
    const x = 34 + Math.cos(a) * 8.7,
      z = -19 + Math.sin(a) * 8.7
    stela(x, z, rnd(0.81, 1.17), (i > 0 && i < 5) || i === 10)
  }
  for (const i of [7, 8, 10, 11]) {
    for (let j = 0; j < 4; j++) {
      const a = ((i + j * 0.25) * Math.PI) / 6
      const x = 34 + Math.cos(a) * 8.92,
        z = -19 + Math.sin(a) * 8.92
      if (Math.hypot(x - 28, z + 26) > 1.4) rock(x, z, rnd(1.11, 1.88), rnd(0.47, 1.68), rnd(0.89, 1.68))
    }
  }
  // The mine entrance is recessed into a seam of cold blue rock.
  for (let j = 0; j < 3; j++)
    for (let k = -5; k <= 5; k++) {
      const x = -29.8 + k * 1.45 + rnd(-0.28, 0.28),
        z = -29.1 + j * 1.46
      if (j === 2 && Math.abs(k) < 2) continue
      const h = (1 - Math.abs(k) * 0.068) * (6.52 - j * 1.34 + rnd(-1.35, 0.7))
      rock(x, z, rnd(2.1, 3.5), h, rnd(2.46, 3.47))
    }
  const mx = -29.8,
    mz = -25.44
  shadow(mx, mz, 7.24, 6.22)
  box(0x202630, mx, 1.31, mz, 3.92, 3.29, 1.32)
  block(mx, mz, 1.51)
  for (const s of [-1, 1]) {
    const xx = mx + s * 1.95
    block(xx, mz, 0.43)
    box(oak, xx, 1.61, mz + 0.67, 0.49, 3.59, 0.51, 0, 0, 0.08 * s)
    box(oak, xx - s * 0.46, 2.51, mz + 0.79, 0.27, 1.76, 0.39, 0, 0, -0.81 * s)
    for (const y of [0.45, 2.58, 3.14]) box(iron, xx, y, mz + 0.68, 0.61, 0.21, 0.62)
    glow(xx, 2.39, mz + 1.11, 0.39, 0.59, 0.41)
  }
  box(0x9d6746, mx, 3.29, mz + 0.66, 5.33, 0.56, 0.74)
  box(iron, mx, 3.25, mz + 1.02, 1.19, 0.62, 0.22)
  box(gold, mx, 3.26, mz + 1.15, 0.33, 0.33, 0.1, 0, 0, 0.785)
  for (let j = 0; j < 18; j++) box(oak, mx, 0.008, -24.3 + j * 0.68, 1.98, 0.11, 0.21)
  for (const side of [-1, 1]) box(iron, mx + side * 0.69, 0.082, -18.5, 0.13, 0.13, 12.1)
  const cz = -18.51
  block(mx, cz, 0.89)
  shadow(mx, cz, 3.38, 3.11)
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      cyl(iron, mx + sx * 0.72, 0.31, cz + sz * 0.49, 0.48, 0.26, 0.48, 0, 0, Math.PI * 0.5)
    }
  box(iron, mx, 0.96, cz, 1.83, 0.88, 2.02)
  for (const y of [0.56, 1.28]) box(0x97684d, mx, y, cz, 1.96, 0.18, 2.19)
  for (let j = 0; j < 10; j++)
    piece('rock', pick(rockColors), mx + rnd(-0.58, 0.58), 1.44, cz + rnd(-0.75, 0.75), 0.74, 0.46, 0.83)
  for (const [x, z] of [
    [-35, -16.4],
    [-19, -23],
    [-36, -10.43],
    [-20.65, -8.2],
    [-32, -5],
    [-16, -10.2],
    [-40, -26.4],
    [-23, -30.7],
  ]) {
    for (let j = 0; j < 5; j++)
      rock(x + rnd(-1.14, 1.14), z + rnd(-0.69, 0.69), rnd(0.83, 2.31), rnd(0.72, 2.21), rnd(0.9, 1.49))
    for (let j = 0; j < 4; j++) {
      const h = rnd(1.21, 3.82),
        xx = x + rnd(-0.53, 0.53),
        zz = z + rnd(-0.64, 0.64)
      piece(
        'crystal',
        pick([0x47bbc5, 0x6bb8e2, 0x9fe7d7, 0x51d1d2]),
        xx,
        h * 0.46,
        zz,
        0.77,
        h,
        0.87,
        rnd(-1, 1),
        0,
        rnd(-0.83, 0.83),
      )
    }
  }
  // Weathered roadside lanterns mark the way through the maple grove.
  function lantern(x, z) {
    block(x, z, 0.54)
    shadow(x, z, 1.73, 1.73)
    box(dark, x, 0.17, z, 1.06, 0.36, 1)
    piece('taper', granite, x, 0.79, z, 0.66, 1.08, 0.66)
    box(dark, x, 1.36, z, 1, 0.19, 0.99)
    box(0xffc86f, x, 1.76, z, 0.63, 0.73, 0.63, 0, 0, 0, 'light')
    for (const a of [-0.31, 0.31]) for (const b of [-0.31, 0.31]) box(dark, x + a, 1.76, z + b, 0.1, 0.82, 0.1)
    piece('cone', dark, x, 2.34, z, 1.52, 0.71, 1.47)
    piece('ball', gold, x, 2.64, z, 0.31, 0.36, 0.31)
  }
  for (const [x, z] of [
    [2.9, -8.13],
    [9.66, -8.13],
    [0.46, -17.23],
    [0.46, -10.87],
    [12.77, -12.1],
    [12.77, -18.87],
  ])
    lantern(x, z)
  // Sunflowers in the meadow, in short arcs rather than rectangular rows.
  for (const [x, z] of [
    [-1.34, 10.57],
    [1.26, 22.15],
    [12.1, 13],
    [15, 22.2],
    [23, 24.8],
    [21, 8.5],
    [3.3, 6.32],
  ]) {
    for (let i = 0; i < 18; i++) {
      const xx = x + rnd(-2.3, 2.32),
        zz = z + rnd(-0.68, 0.67) + Math.sin(xx) * 0.57
      const h = rnd(0.56, 1.13)
      box(0x749333, xx, h * 0.5, zz, 0.047, h, 0.048)
      piece('tuft', 0x77a63b, xx, 0.06, zz, 0.56, 0.68 * h, 0.5, rnd(-1, 1))
      piece('ball', pick([0xf1a924, 0xf7cf23, 0xffdd45]), xx, h, zz, 0.51, 0.51, 0.23, 0, -0.6)
      piece('ball', 0x8b4d27, xx, h + 0.055, zz + 0.08, 0.28, 0.26, 0.14, 0, -0.6)
    }
  }
}
