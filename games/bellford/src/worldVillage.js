import { buildTown } from './worldTown.js'

const timber = 0x61422c,
  umber = 0x402d23,
  pine = 0x805935,
  pineLight = 0xb48a58
const brass = 0xc7954c,
  slate = 0x393f42

export function buildVillage(p) {
  const { box, cyl, piece, pick, shadow, block, glow, rnd } = p
  buildTown(p)
  // Forge embers and a workman's bench.
  const x = -22.44,
    z = 10.72
  shadow(x, z, 2.6, 2.6)
  block(x, z, 0.78)
  cyl(0x7a6960, x, 0.5, z, 1.43, 1.02, 1.43)
  for (const y of [0.16, 0.87, 1.02]) cyl(slate, x, y, z, 1.56, 0.14, 1.56)
  glow(x, 1.09, z, 1.22, 0.16, 1.22, 0xff6829)
  for (let i = 0; i < 8; i++)
    piece(
      'crystal',
      0xffc755,
      x + rnd(-0.37, 0.37),
      1.25,
      z + rnd(-0.35, 0.35),
      0.29,
      rnd(0.3, 0.75),
      0.31,
      0,
      0,
      rnd(-0.3, 0.3),
      'light',
    )
  box(umber, -24.02, 0.4, 10.33, 1.72, 0.88, 1)
  box(pineLight, -24.02, 0.85, 10.33, 2.02, 0.13, 1.1)
  block(-24.02, 10.33, 0.88)
  for (let k = 0; k < 4; k++) box(slate, -24.66 + 0.4 * k, 0.99, 10.33, 0.32, 0.22, 0.61)

  for (const [xx, zz] of [
    [-17.79, 13.39],
    [-19.25, 19.38],
    [-31.57, 19.13],
    [-34.17, 13.23],
    [-36.8, 28.23],
    [-44, 18.62],
  ]) {
    shadow(xx, zz, 1.59, 1.57)
    block(xx, zz, 0.37)
    for (const [y, w, h, c] of [
      [0.16, 0.68, 0.32, slate],
      [0.42, 0.46, 0.19, umber],
      [1.46, 0.2, 2.27, timber],
      [2.4, 0.35, 0.14, brass],
      [2.57, 0.64, 0.14, slate],
      [2.96, 0.4, 0.63, 0xffd17a],
      [3.27, 0.66, 0.1, slate],
    ]) {
      box(c, xx, y, zz, w, h, w, 0, 0, 0, y === 2.96 ? 'light' : 'solid')
    }
    for (const s of [-1, 1])
      for (const t of [-1, 1]) box(umber, xx + s * 0.22, 2.91, zz + t * 0.22, 0.065, 0.64, 0.065)
    piece('cone', slate, xx, 3.52, zz, 0.92, 0.49, 0.92)
    piece('ball', brass, xx, 3.8, zz, 0.2, 0.26, 0.2)
  }
  // Rough-hewn posts and rails. The low middle leaves sightlines across the path.
  const fence = (x, z, n, vertical = false) => {
    for (let i = 0; i <= n; i++) {
      const xx = x + (vertical ? 0 : i * 1.44),
        zz = z + (vertical ? i * 1.44 : 0)
      box(timber, xx, 0.42, zz, 0.18, rnd(0.84, 1.1), 0.19)
      box(pineLight, xx, 0.75, zz, 0.205, 0.1, 0.212)
      shadow(xx, zz, 0.74, 0.74)
      block(xx, zz, 0.34)
      if (i < n)
        for (const y of [0.32, 0.61]) {
          box(
            pine,
            xx + (vertical ? 0 : 0.72),
            y,
            zz + (vertical ? 0.72 : 0),
            vertical ? 0.1 : 1.46,
            0.13,
            vertical ? 1.46 : 0.1,
          )
        }
    }
  }
  fence(-25.5, 22.95, 4)
  fence(-18.32, 21.17, 2)
  fence(-18.6, 6, 4)
  fence(-42.5, 13.12, 3, true)
  fence(-38.3, 13, 2)
  for (const center of [16, -14]) {
    shadow(-10, center, 9, 6.6)
    for (let i = -9; i <= 9; i++) {
      const xx = -10 + i * 0.384
      box(pick([0x875631, 0x996843, 0xad794c, 0x865838]), xx, 0.11, center, 0.366, 0.22, 5.54)
      // Grain streaks follow the long axis of each board.
      for (let j = 1; j <= 4; j++) {
        const phase = i * 2.31 + j * 1.57
        box(
          j % 2 ? 0x784a30 : 0xaf7d53,
          xx + 0.113 * Math.sin(phase),
          0.224,
          center + (j - 2.5) * 1.12,
          0.027,
          0.01,
          0.95 + 0.68 * Math.cos(phase),
          0.022 * Math.sin(i + j),
        )
      }
      for (const side of [-1, 1]) {
        cyl(umber, xx, 0.233, center + side * 2.32, 0.077, 0.036, 0.077)
      }
    }
    for (const side of [-1, 1]) {
      const zz = center + 2.64 * side
      box(umber, -10, 0.12, zz, 7.4, 0.29, 0.28)
      box(timber, -10, 0.82, zz, 7.22, 0.17, 0.23)
      box(pineLight, -10, 0.914, zz, 7.22, 0.035, 0.26)
      for (let i = -2; i <= 2; i++) {
        const xx = -10 + i * 1.72
        box(timber, xx, 0.63, zz, 0.24, 1.29, 0.24)
        box(umber, xx, 1.17, zz, 0.34, 0.134, 0.34)
        piece('ball', brass, xx, 1.32, zz, 0.28, 0.27, 0.28)
        if (Math.abs(i) === 2) {
          box(umber, xx, 1.49, zz, 0.4, 0.09, 0.4)
          box(0xffe596, xx, 1.75, zz, 0.32, 0.46, 0.32, 0, 0, 0, 'light')
          piece('cone', slate, xx, 2.1, zz, 0.79, 0.32, 0.79)
        }
      }
    }
  }
}
