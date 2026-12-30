// Half-timbered houses, guild clock and canvas merchants on the west bank.
const timber = 0x5e3c29,
  bark = 0x3c2a20,
  oak = 0x91613b,
  straw = 0xdab678,
  iron = 0x383b37,
  brass = 0xc8903f
const slate = [0x354353, 0x4d6071, 0x3e5365, 0x5a6871, 0x465968]
const clay = [0x784734, 0x99583f, 0x8b4e36, 0x884b35, 0xa56144]
const moss = [0x484b35, 0x6a6947, 0x55593d, 0x696144, 0x5e563c]
const stones = [0x807365, 0x9e8a6d, 0x746757, 0xb3a38a]
const plank = [0x845330, 0x794729, 0x936039, 0x724729]
const dyestuff = [0x903e32, 0xcd9d52, 0x486962, 0xd4be8f, 0x485570]
const both = [-1, 1]

// Place details and their collisions in the building's frame. All pieces still
// enter the existing spatial batches, including the tilted roof shingles.
function frame(p, x, z, angle) {
  const c = Math.cos(angle),
    s = Math.sin(angle)
  const X = (u, v) => x + u * c + v * s,
    Z = (u, v) => z - u * s + v * c
  const piece = (type, col, u, y, v, w, h, d, ry = 0, rx = 0, rz = 0, mode) =>
    p.piece(type, col, X(u, v), y, Z(u, v), w, h, d, ry + angle, rx, rz, mode)
  return {
    chimney: (u, y, v) => p.chimneys.push({ x: X(u, v), y, z: Z(u, v) }),
    piece,
    box: (...args) => piece('box', ...args),
    cyl: (...args) => piece('cylinder', ...args),
    disc: (col, u, y, v, w, depth) => piece('cylinder', col, u, y, v, w, depth, w, 0, Math.PI / 2),
    block: (u, v, r) => p.block(X(u, v), Z(u, v), r),
    shadow: (w, d) => p.shadow(x, z, w, d),
    rnd: p.rnd,
    pick: p.pick,
  }
}

function shingleRoof({ box, pick }, width, depth, top, colors) {
  const half = width / 2,
    run = half + 0.43,
    span = depth + 1.12
  const trim = colors === clay ? 0xc7885b : 0xb29865
  const rows = 10,
    cols = Math.ceil(span / 0.42)
  const step = run / rows,
    stride = span / cols
  // The diamond's lower half is enclosed by the plaster walls.
  const edge = half * Math.SQRT2
  box(0xd0bb97, 0, top, 0, edge, edge, depth - 0.04, 0, 0, Math.PI / 4)
  for (const side of both) {
    const tilt = (-side * Math.PI) / 4
    box(bark, (side * run) / 2, top + half - run / 2, 0, run * Math.SQRT2, 0.17, span, 0, 0, tilt)
    for (let i = 0; i < rows; i++) {
      const u = (i + 0.5) * step
      const lower = u + step * 0.47
      box(colors[0], side * lower, top + half - lower + 0.198, 0, 0.045, 0.04, span, 0, 0, tilt)
      for (let j = 0; j < cols; j++) {
        const v = (j + 0.5 - cols / 2) * stride
        box(
          pick(colors),
          side * u,
          top + half - u + 0.14,
          v,
          step * 1.48,
          0.13,
          stride - 0.008,
          0,
          0,
          tilt + 0.16 * side,
        )
      }
    }
    for (const end of both) {
      const v = end * (span / 2 + 0.05)
      box(
        timber,
        (side * run) / 2,
        top + half - run / 2 + 0.03,
        v,
        run * Math.SQRT2 + 0.19,
        0.23,
        0.16,
        0,
        0,
        tilt,
      )
      box(
        trim,
        (side * run) / 2,
        top + half - run / 2 + 0.13,
        v + 0.065,
        run * Math.SQRT2 + 0.21,
        0.055,
        0.08,
        0,
        0,
        tilt,
      )
    }
    box(bark, side * run, top - 0.42, 0, 0.22, 0.21, span + 0.2)
    // Exposed ends of the joists underneath the eaves.
    for (let i = 0; i < 6; i++)
      box(oak, side * (run - 0.11), top - 0.49, (span * (i - 2.5)) / 5.4, 0.57, 0.13, 0.15)
    for (let k = 1; k < 4; k++) {
      const u = (half * k) / 4,
        h = half - u
      box(timber, u * side, top + h / 2, depth / 2, 0.11, h, 0.13)
    }
    box(
      timber,
      side * half * 0.33,
      top + half * 0.17,
      depth / 2 + 0.06,
      half * 0.89,
      0.13,
      0.12,
      0,
      0,
      side * 0.49,
    )
  }
  box(bark, 0, top + half + 0.12, 0, 0.34, 0.31, span + 0.29)
  for (let i = 0; i < cols; i++)
    box(
      pick(colors),
      0,
      top + half + 0.32,
      (i + 0.5 - cols / 2) * stride,
      0.3,
      0.21,
      stride - 0.01,
      0,
      0,
      Math.PI / 4,
    )
}

function door({ box, disc, piece, pick }, z) {
  disc(bark, 0, 1.65, z + 0.08, 1.62, 0.17)
  box(bark, 0, 1, z + 0.09, 1.63, 1.42, 0.17)
  for (let i = -3; i <= 3; i++) {
    const h = 1.43 + Math.sqrt(0.45 - (i * 0.19) ** 2)
    box(pick(plank), i * 0.19, h / 2 + 0.22, z + 0.19, 0.18, h, 0.1)
  }
  for (const y of [0.68, 1.6]) {
    box(iron, 0, y, z + 0.265, 1.31, 0.08, 0.04)
    for (const s of both) piece('ball', brass, s * 0.52, y, z + 0.31, 0.08, 0.08, 0.08)
  }
  disc(brass, 0.38, 1.1, z + 0.31, 0.17, 0.11)
  for (let i = 0; i < 2; i++)
    box(stones[i + 1], 0, 0.07 + i * 0.14, z + 0.67 - i * 0.25, 2.01 - i * 0.24, 0.16, 0.58)
}

function windowBox({ piece, box, rnd, pick }, x, y, z, flowers) {
  box(bark, x, y, z, 1.03, 1.38, 0.13)
  box(0xe3a75a, x, y, z + 0.08, 0.79, 1.11, 0.09, 0, 0, 0, 'light')
  for (const j of both) {
    box(timber, x, y + 0.21 * j, z + 0.16, 0.87, 0.07, 0.11)
    box(0x526052, x + 0.64 * j, y, z + 0.1, 0.24, 1.18, 0.12, 0, 0, 0.04 * j)
    for (const k of both) box(bark, x + 0.64 * j, y + k * 0.4, z + 0.18, 0.23, 0.065, 0.04)
  }
  box(timber, x, y, z + 0.15, 0.075, 1.17, 0.12)
  box(oak, x, y - 0.69, z + 0.12, 1.35, 0.13, 0.4)
  if (!flowers) return
  box(timber, x, y - 0.69, z + 0.36, 1.21, 0.37, 0.31)
  for (const j of both) box(oak, x, y - 0.69 + j * 0.125, z + 0.54, 1.32, 0.06, 0.09)
  for (let i = 0; i < 11; i++) {
    const dx = x + (i - 5) * 0.1,
      h = y - rnd(0.32, 0.48)
    piece('ball', pick([0x455024, 0x6d7833, 0x657433]), dx, h, z + 0.36, 0.24, 0.32, 0.28)
    if (i % 2 === 0)
      piece('ball', pick([0xe29e47, 0xcd5238, 0xffd592]), dx, h + 0.12, z + 0.43, 0.16, 0.19, 0.15)
  }
}

function sign({ box, disc }, x, y, z, smith) {
  box(bark, x, y + 0.97, z - 0.56, 0.15, 0.18, 1.31)
  for (const s of both) box(iron, x + s * 0.33, y + 0.65, z, 0.05, 0.62, 0.06)
  disc(timber, x, y, z, 1.49, 0.24)
  disc(brass, x, y, z + 0.13, 1.37, 0.1)
  disc(smith ? 0x393e45 : 0x254a40, x, y, z + 0.2, 1.18, 0.09)
  if (smith) {
    box(straw, x - 0.04, y, z + 0.27, 0.12, 0.93, 0.08, 0, 0, -0.61)
    box(0xe1dfbf, x + 0.13, y + 0.22, z + 0.28, 0.66, 0.32, 0.1, 0, 0, -0.61)
  } else {
    disc(0xffe0a1, x, y - 0.1, z + 0.27, 0.68, 0.06)
    disc(0xb83422, x, y - 0.13, z + 0.32, 0.52, 0.07)
    box(0xffe0a1, x, y + 0.26, z + 0.29, 0.24, 0.25, 0.09)
    box(brass, x, y + 0.4, z + 0.29, 0.39, 0.1, 0.09)
    disc(0xffdec0, x - 0.115, y - 0.045, z + 0.385, 0.12, 0.04)
  }
}

function house(p, x, z, a, w, d, h, tiles, shop) {
  const f = frame(p, x, z, a)
  const { box, disc, block, shadow, pick } = f,
    front = d / 2
  shadow(w * 1.85, d * 1.95)
  for (const s of [-1, 0, 1]) block(((w - d * 0.76) * s) / 2, 0, d * 0.49)
  box(0x76695a, 0, 0.29, 0, w + 0.34, 0.58, d + 0.29)
  box(0xd5bf97, 0, h / 2, 0, w, h, d)
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 9; i++)
      box(pick(stones), ((i - 4) * w) / 9, 0.15 + j * 0.26, front + 0.135, w / 9 - 0.018, 0.24, 0.19)
  for (const y of [0.58, h - 0.16, h + 0.08]) box(timber, 0, y, 0, w + 0.24, 0.17, d + 0.26)
  for (const s of both) {
    for (const b of both) box(bark, w * 0.492 * s, h / 2, b * front, 0.2, h, 0.24)
    box(timber, 0.82 * s, h * 0.51, front, 0.15, h, 0.22)
    box(timber, (w / 2) * s, h / 2, 0, 0.15, h, 0.2)
    for (const t of both) box(timber, (w / 2) * s, h * 0.53, t * d * 0.23, 0.13, h * 0.85, 0.16, 0, 0.73 * t)
    windowBox(f, w * 0.317 * s, 1.68, front + 0.03, shop !== 'smith')
  }
  door(f, front)
  shingleRoof(f, w, d, h, tiles)
  const peak = h + w / 2
  box(timber, 0, h + w * 0.24, front + 0.02, 0.19, w * 0.48, 0.17)
  for (const [dia, col, v] of [
    [1.15, bark, 0.11],
    [0.98, oak, 0.17],
    [0.81, 0xe6b45e, 0.24],
  ])
    disc(col, 0, h + 1, front + v, dia, 0.15)
  for (const r of [0, Math.PI / 2]) box(bark, 0, h + 1, front + 0.34, 0.81, 0.085, 0.1, 0, 0, r)
  const chimney = shop === 'smith' ? 1.37 : -1.52
  box(0x796457, chimney, peak - 1.21, -0.55, 0.78, 2.91, 0.84)
  for (let i = 0; i < 5; i++)
    for (const s of both)
      box(pick(stones), chimney + s * 0.195, peak - 0.93 + i * 0.24, -0.13, 0.37, 0.218, 0.1)
  for (const y of [peak - 0.13, peak + 0.2]) box(timber, chimney, y, -0.55, 0.99, 0.18, 1.05)
  box(bark, chimney, peak + 0.3, -0.55, 0.64, 0.04, 0.66)
  f.chimney(chimney, peak + 0.32, -0.55)
  if (shop) sign(f, shop === 'smith' ? -1.65 : 1.69, h + 0.08, front + 1.08, shop === 'smith')
}

function casks(p, x, z) {
  const { shadow, block, cyl, box } = frame(p, x, z, 0.18)
  shadow(3.21, 2.4)
  block(0, 0, 0.68)
  for (const side of both) {
    const u = side * 0.39,
      h = side > 0 ? 1.09 : 0.82
    cyl(timber, u, h / 2, 0, 0.75, h, 0.75)
    for (const y of [0.1, 0.52, 0.91]) cyl(iron, u, h * y, 0, 0.79, 0.08, 0.79)
    cyl(oak, u, h, 0, 0.72, 0.04, 0.72)
    for (let i = -1; i <= 1; i++) box(timber, u + i * 0.16, h + 0.025, 0, 0.021, 0.02, 0.59)
  }
}

function clockTower(p) {
  const f = frame(p, -39.45, 9.45, 0.23)
  const { box, disc, piece, cyl, block, shadow, pick } = f
  shadow(7.9, 6.84)
  for (const s of both) block(0.67 * s, 0, 1.77)
  box(0xa39479, 0, 3.36, 0, 3.8, 6.72, 3.4)
  for (let row = 0; row < 9; row++) {
    for (let i = -3; i <= 3; i++) box(pick(stones), i * 0.54, 0.2 + 0.37 * row, 1.71, 0.517, 0.348, 0.13)
  }
  door(f, 1.82)
  // Uneven trails of ivy on the masonry beside the banners.
  for (const side of both)
    for (let i = 0; i < 18; i++) {
      const u = side * (1.71 + 0.13 * Math.sin(i * 1.78))
      const y = 0.38 + i * (side > 0 ? 0.155 : 0.11)
      const tint = [0x42572c, 0x667a39, 0x69733d, 0x526131][i % 4]
      piece('ball', tint, u, y, 1.89, 0.36, 0.33, 0.33)
      piece('tuft', tint, u - 0.15, y, 2.04, 0.42, 0.48, 0.38, 0, 0.43, 0.34 * Math.sin(i))
    }
  for (const y of [0.27, 3.19, 3.45, 6.37, 6.68]) box(timber, 0, y, 0, 4.13, 0.19, 3.74)
  for (const s of both) {
    for (const t of both) {
      box(bark, 1.79 * s, 3.28, 1.69 * t, 0.31, 6.56, 0.32)
      for (const y of [0.55, 3.5, 6.23]) box(oak, 1.79 * s, y, 1.69 * t, 0.41, 0.28, 0.49)
    }
    box(timber, 1.52 * s, 4.9, 1.73, 0.15, 3, 0.17)
    for (const y of [4.05, 5.83]) box(timber, 1.91 * s, y, 0, 0.15, 3.1, 0.17, 0, y > 5 ? 1.01 : -1.01)
    box(0x7e3326, 1.28 * s, 2.1, 1.91, 0.47, 1.76, 0.05)
    box(0xd3a450, 1.28 * s, 2.28, 1.97, 0.26, 0.26, 0.07, 0, 0, 0.785)
    piece('cone', 0x7e3326, 1.28 * s, 1, 1.91, 0.52, 0.51, 0.06, 0, 0, Math.PI)
  }
  for (const [diam, col, v] of [
    [3.11, bark, 1.9],
    [2.92, brass, 2.02],
    [2.72, iron, 2.12],
    [2.4, 0xf9dfaa, 2.21],
  ])
    disc(col, 0, 4.94, v, diam, 0.19)
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    box(bark, Math.sin(a), 4.94 + Math.cos(a), 2.32, 0.108, i % 3 === 0 ? 0.32 : 0.2, 0.08, 0, 0, -a)
  }
  for (const [a, l] of [
    [1.05, 0.66],
    [-0.68, 0.92],
  ])
    box(0x281d19, (-Math.sin(a) * l) / 2, 4.94 + (Math.cos(a) * l) / 2, 2.38, 0.14, l, 0.09, 0, 0, a)
  disc(0x9f4922, 0, 4.94, 2.49, 0.28, 0.12)
  // Bell-shaped slate roof, broken into diminishing courses and copper seams.
  for (let k = 0; k < 7; k++) {
    const w = 5.68 * Math.pow(0.777, k),
      y = 6.71 + k * 0.51
    piece('taper', slate[(k + 1) % slate.length], 0, y + 0.35, 0, w, 0.83, w * 0.92, Math.PI / 8)
    cyl(k === 0 ? brass : slate[0], 0, y, 0, w + 0.07, 0.11, (w + 0.07) * 0.92, Math.PI / 8)
    for (let j = 0; j < 8; j++) {
      const a = ((j + 0.5) * Math.PI) / 4
      const dr = w * 0.19
      box(
        k % 3 === 0 ? 0x827350 : 0x65707c,
        w * 0.405 * Math.sin(a),
        y + 0.35,
        w * 0.405 * 0.92 * Math.cos(a),
        0.055,
        Math.hypot(0.83, dr),
        0.06,
        a,
        -Math.atan2(dr, 0.83),
      )
    }
  }
  piece('cone', slate[1], 0, 11.15, 0, 1.21, 2.71, 1.21)
  piece('lantern', brass, 0, 12.23, 0, 0.52, 0.53, 0.52)
  piece('cone', 0xd79c46, 0, 12.8, 0, 0.32, 1.22, 0.32)
}

function stall(p, x, z, a, w, dye, tent = false) {
  const { piece, box, block, shadow, rnd, pick } = frame(p, x, z, a)
  const h = tent ? 2.96 : 2.31
  const n = tent ? 13 : 9,
    step = w / n,
    depth = tent ? 1.87 : 1.44,
    rise = tent ? 1.38 : 0.49
  shadow(w * 1.53, tent ? 5.14 : 2.72)
  for (let i = 0; i < n; i++) {
    const xx = (i + 0.5) * step - w / 2,
      color = i % 2 === 0 ? dye : 0xdbc59a
    for (const side of tent ? both : [1]) {
      const zz = 0.27 - depth + (side * depth) / 2
      box(
        color,
        xx,
        h + rise / 2,
        zz,
        step + 0.005,
        0.09,
        Math.hypot(depth, rise),
        0,
        side * Math.atan2(rise, depth),
      )
      box(
        i % 2 ? 0xb99969 : timber,
        xx - step / 2,
        h + rise / 2 + 0.04,
        zz,
        0.03,
        0.04,
        Math.hypot(depth, rise),
        0,
        side * Math.atan2(rise, depth),
      )
    }
    for (const offset of [0.15, 0.26]) {
      box(
        i % 2 ? 0xa47c47 : 0xdab671,
        xx,
        h + rise * offset + 0.063,
        0.27 - depth * offset,
        step,
        0.024,
        0.06,
        0,
        Math.atan2(rise, depth),
      )
    }
    box(color, xx, h - 0.09, 0.28, step, 0.24, 0.12)
    piece('cone', color, xx, h - 0.3, 0.28, step, 0.25, 0.127, 0, 0, Math.PI)
  }
  for (const side of both) {
    const u = side * (w * 0.5 - 0.16)
    box(timber, u, h / 2, 0, 0.13, h + 0.13, 0.13)
    block(u, 0, 0.37)
    if (tent) {
      box(timber, u, h / 2 + 0.68, -1.6, 0.17, h + 1.95, 0.17)
      box(0x803a2f, u + 0.46, h + 1.76, -1.6, 0.97, 0.42, 0.06, 0, 0, -0.15)
      piece('ball', brass, u, h + 2.04, -1.6, 0.24, 0.24, 0.24)
      block(u, -2.98, 0.54)
      box(dye, u, h / 2, -3.28, 0.12, h, 1.04)
    }
  }
  if (tent) {
    box(0x734533, 0, 1.5, -3.52, w - 0.29, 3, 0.16)
    for (const s of both) block(s * w * 0.22, -2, 0.98)
  }
  box(bark, 0, 0.39, 0, w - 0.22, 0.78, 0.8)
  box(oak, 0, 0.8, 0, w, 0.1, 0.92)
  for (let j = 0; j < n; j++)
    box(pick(plank), ((j + 0.5 - n / 2) * (w - 0.22)) / n, 0.4, 0.41, (w - 0.22) / n - 0.02, 0.74, 0.08)
  for (const y of [0.21, 0.66]) box(timber, 0, y, 0.45, w - 0.14, 0.07, 0.07)
  for (let i = -1; i <= 1; i++) {
    const u = i * w * 0.29
    block(u, 0, 0.52)
    box(timber, u, 0.89, 0, w * 0.26, 0.12, 0.68)
    for (let j = 0; j < 10; j++) {
      const color = tent ? [0xb95930, 0xe0aa4d, 0x7c883b][i + 1] : [0x6f8337, 0x9f3626, 0xd59845][i + 1]
      piece('ball', color, u + rnd(-w * 0.108, w * 0.108), rnd(1.01, 1.2), rnd(-0.2, 0.2), 0.27, 0.29, 0.27)
    }
  }
}

function bunting(p, x, z, w) {
  for (const u of [x, x + w]) {
    p.cyl(timber, u, 1.75, z, 0.12, 3.57, 0.12)
    p.piece('ball', brass, u, 3.56, z, 0.25, 0.25, 0.25)
    p.block(u, z, 0.23)
  }
  const n = Math.floor(w / 0.64),
    step = w / n
  const height = (i) => 3.39 - 0.58 * Math.sin((i * Math.PI) / n)
  for (let j = 0; j < n; j++) {
    const u = x + (j + 0.5) * step,
      y = (height(j) + height(j + 1)) / 2
    p.box(timber, u, y, z, step + 0.06, 0.038, 0.047, 0, 0, Math.atan((height(j + 1) - height(j)) / step))
    p.piece('cone', dyestuff[j % dyestuff.length], u, y - 0.29, z, 0.48, 0.61, 0.09, 0, 0, Math.PI)
  }
}

export function buildTown(p) {
  house(p, -31.76, 9.55, 0.19, 5.1, 3.73, 3.24, slate, 'herb')
  house(p, -21.69, 7.84, -0.24, 4.91, 3.52, 3.06, clay, 'smith')
  house(p, -34.57, 22.26, 0.17, 4.64, 2.96, 2.76, moss)
  clockTower(p)
  casks(p, -44.29, 21.73)
  casks(p, -42.58, 10.93)
  casks(p, -32.35, 24.49)
  stall(p, -31.63, 12.34, 0.085, 3.94, 0x3f685d)
  stall(p, -40.54, 23.7, -0.09, 5.31, 0x934435, true)
  stall(p, -44.13, 26.16, 0.74, 3.05, 0x526274)
  stall(p, -35.26, 26.27, -0.29, 3.24, 0x9a6530)
  bunting(p, -43.14, 28.73, 8.14)
  // Open timber belfry at the entrance to the bridge.
  const belfry = frame(p, -16.85, 10, -0.21)
  const { box, cyl, piece, shadow, block } = belfry
  shadow(5.36, 4.82)
  block(0, 0, 1.68)
  for (let j = 0; j < 3; j++) box(stones[j], 0, 0.12 + j * 0.23, 0, 3.69 - j * 0.31, 0.24, 3.38 - j * 0.28)
  for (const s of both)
    for (const t of both) {
      const u = s * 1.14,
        v = t * 1.02
      box(timber, u, 1.93, v, 0.3, 2.84, 0.3)
      box(oak, u - 0.34 * s, 2.91, v, 0.18, 1.15, 0.2, 0, 0, s * 0.76)
      for (const y of [0.81, 1.02, 3.22]) box(y === 1.02 ? brass : bark, u, y, v, 0.41, 0.14, 0.41)
    }
  box(bark, 0, 3.4, 0, 2.86, 0.25, 2.65)
  cyl(iron, 0, 3.05, 0, 0.19, 0.8, 0.19)
  piece('taper', 0x9c732e, 0, 2.1, 0, 1.49, 1.51, 1.49)
  piece('ball', brass, 0, 1.22, 0, 0.4, 0.43, 0.4)
  for (const [y, w] of [
    [1.39, 1.67],
    [1.57, 1.49],
    [2.61, 1.24],
    [2.81, 1.04],
  ])
    cyl(brass, 0, y, 0, w, 0.13, w)
  shingleRoof(belfry, 2.86, 1.94, 3.5, moss)
}
