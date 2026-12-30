import * as THREE from 'three'

const LAND_W = 160
const LAND_H = 128
const TAU = Math.PI * 2
export const pathLines = [
  [-40, 16, 7, 16, 3.9],
  [7, 16, 6, -14, 3.2],
  [-26, 16, -26, -14, 3.2],
  [-26, -14, 6, -14, 3.6],
  [6, -14, 34, -19, 3.4],
  [-26, 16, -31, 22, 3],
  [7, 16, 32, 23, 2.56],
  [18, 19.08, 32, 7, 1.9],
  [34, -19, 35, -31, 2.6],
  [-40, 16, -39, 10, 2.5],
  [-40, 16, -39, 24, 2.7],
  [-26, -14, -38, -20, 2],
  [6, -14, 15, -31, 1.8],
]

export function roadDistance(x, z) {
  let d = Infinity
  for (const [a, b, c, e, w] of pathLines) {
    const dx = c - a,
      dz = e - b
    const u = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)))
    d = Math.min(d, Math.hypot(x - a - u * dx, z - b - u * dz) - w * 0.5)
  }
  return d
}

function paintTexture(width, height, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d'))
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

// Draw a row of arch-fitted cobbles in local road coordinates. A common
// parabolic bend for each row makes the joints line up across the paving.
function pave(ctx, [x, z, ex, ez, w], rnd) {
  const length = Math.hypot(ex - x, ez - z)
  if (ex === 32 && ez === 7) {
    // Here the paved road dwindles into a pair of wheel tracks.
    for (let i = 0; i < 670; i++) {
      const t = rnd(0, 1)
      const k = Math.sin(4 * t) * 0.46 + (i % 2 ? 0.42 : -0.42) + rnd(-0.31, 0.31)
      ctx.fillStyle = i % 3 ? '#dcc29428' : '#7e553e33'
      ctx.beginPath()
      ctx.ellipse(x + (ex - x) * t + k, z + (ez - z) * t + k, rnd(0.05, 0.35), rnd(0.04, 0.15), -0.66, 0, TAU)
      ctx.fill()
    }
    return
  }
  const mountain = z < 0 && (x < -10 || x > 20)
  const stones = mountain
    ? ['#98acb7', '#94a9b0', '#abbfc1', '#8ea2ae', '#9cacba', '#b4bfba']
    : ['#bbb397', '#b5a088', '#a19480', '#a89f8a', '#b2a892', '#b3a58b', '#b4a68f']
  const n = Math.max(5, 2 * Math.round(w / 1.18) + 1)
  const step = w / n
  const spacing = 0.715
  const arch = (k) => w * 0.135 * (1 - ((2 * k) / n - 1) ** 2)
  ctx.save()
  ctx.translate(x, z)
  ctx.rotate(Math.atan2(ez - z, ex - x))
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(length, 0)
  for (const [width, color] of [
    [w + 0.42, '#45695765'],
    [w + 0.18, '#eadaad7a'],
    [w, '#778782'],
  ]) {
    ctx.lineWidth = width
    ctx.strokeStyle = color
    ctx.stroke()
  }
  for (let i = 0; i < n; i++) {
    const edge = i === 0 || i === n - 1
    const offset = i % 2 ? -0.34 : 0.02
    for (let j = 0; j * spacing + offset < length; j++) {
      const u = j * spacing + offset,
        v = u + spacing - 0.032
      const low = -w / 2 + step * i,
        high = low + step - 0.033
      const a = arch(i),
        b = arch(i + 1)
      const chip = rnd(0.047, 0.13)
      const light = edge ? (mountain ? '#8299a7' : '#b2ad96') : stones[Math.floor(rnd(0, stones.length))]
      ctx.beginPath()
      ctx.moveTo(u + a + chip, low)
      ctx.lineTo(v + a - 0.06, low)
      ctx.lineTo(v + a, low + 0.07)
      ctx.lineTo(v + b, high - chip)
      ctx.lineTo(v + b - chip, high)
      ctx.lineTo(u + b + 0.066, high)
      ctx.lineTo(u + b, high - 0.06)
      ctx.lineTo(u + a, low + chip)
      ctx.closePath()
      ctx.fillStyle = light
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(u + a, low + chip)
      ctx.lineTo(u + a + chip, low + 0.025)
      ctx.lineTo(v + a - 0.071, low + 0.025)
      ctx.lineWidth = 0.043
      ctx.strokeStyle = '#ffecc568'
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(v + b, high - chip)
      ctx.lineTo(v + b - chip, high - 0.032)
      ctx.lineTo(u + b + 0.068, high - 0.032)
      ctx.strokeStyle = '#574f5466'
      ctx.stroke()
      if (rnd(0, 1) < 0.62) {
        ctx.fillStyle = '#6f7c7d32'
        ctx.fillRect(u + (a + b) / 2 + rnd(0.07, 0.35), low + rnd(0.09, 0.25), rnd(0.04, 0.18), 0.04)
      }
    }
  }
  ctx.restore()
}

// The plaza is built of concentric, staggered voussoirs. A compass rose in
// patinated copper distinguishes the main square from secondary crossings.
function market(ctx, x, z, r, rnd, compass = false) {
  ctx.save()
  ctx.translate(x, z)
  const stone = ['#b3b6ab', '#a4aea7', '#94a4a5', '#aaaca3', '#adb4b1', '#a9b5a8']
  const circle = (radius, col, w) => {
    ctx.beginPath()
    ctx.arc(0, 0, radius, 0, TAU)
    if (w) {
      ctx.lineWidth = w
      ctx.strokeStyle = col
      ctx.stroke()
    } else {
      ctx.fillStyle = col
      ctx.fill()
    }
  }
  circle(r + 0.04, '#727f80')
  const count = Math.ceil(r / 0.61)
  for (let j = 0; j < count; j++) {
    const n = (j + 1) * 5
    const outer = ((j + 1) * r) / count - 0.018,
      inner = (j * r) / count + 0.022
    for (let i = 0; i < n; i++) {
      const a = (TAU * (i + j * 0.47)) / n,
        b = a + TAU / n - 0.035 / outer
      ctx.beginPath()
      ctx.arc(0, 0, outer, a, b)
      ctx.arc(0, 0, inner, b, a, true)
      ctx.closePath()
      const band = compass && (j === count - 2 || j === 5)
      ctx.fillStyle = band ? (i % 3 === 0 ? '#729f99' : '#559692') : stone[Math.floor(rnd(0, stone.length))]
      ctx.fill()
      ctx.beginPath()
      ctx.arc(0, 0, outer - 0.036, a, b)
      ctx.lineWidth = 0.042
      ctx.strokeStyle = (i + j) % 3 === 0 ? '#55596940' : '#fffbdc70'
      ctx.stroke()
      if (band && i % 3 === 0) {
        ctx.save()
        ctx.rotate((a + b) / 2)
        ctx.translate((outer + inner) / 2, 0)
        ctx.rotate(Math.PI / 4)
        ctx.fillStyle = '#f6d288'
        ctx.fillRect(-0.108, -0.108, 0.216, 0.216)
        ctx.restore()
      }
    }
  }
  if (compass) {
    for (const radius of [1.17, 2.15, 2.96, 3.52, r - 1.16, r - 0.59, r - 0.065]) {
      circle(radius, '#976c47', 0.133)
      circle(radius, '#c49b60', 0.078)
    }
    for (let i = 0; i < 8; i++) {
      const d = i % 2 ? 3.84 : 4.87
      ctx.rotate(TAU / 8)
      for (const side of [-1, 1]) {
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.lineTo(0.56 * side, 1.28)
        ctx.lineTo(0, d)
        ctx.closePath()
        ctx.lineWidth = 0.11
        ctx.strokeStyle = '#806248'
        ctx.stroke()
        ctx.fillStyle = side < 0 ? '#c6a36e' : '#5a9485'
        ctx.fill()
        ctx.strokeStyle = '#e2c393'
        ctx.lineWidth = 0.042
        ctx.stroke()
      }
      ctx.fillStyle = '#528e82'
      ctx.fillRect(-0.16, d + 0.26, 0.32, 0.32)
    }
    circle(0.99, '#bd8e53')
    circle(0.86, '#398a88')
    circle(0.66, '#fbe3a1', 0.085)
    circle(0.26, '#f1b95d')
  }
  ctx.restore()
}

// A tile of correlated earth grain preserves fine flecks when the camera
// zooms out. All channels share the same value so stone and ice keep their hue.
function grain(ctx, random) {
  const tile = document.createElement('canvas')
  const size = 512
  tile.width = tile.height = size
  const brush = tile.getContext('2d')
  const data = brush.createImageData(size, size)
  const fields = [1, 2, 5, 12, 29].map((scale) => ({
    scale,
    values: Uint8Array.from({ length: size * size }, () => random() * 256),
  }))
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      let value = 127
      for (const { scale, values } of fields) {
        const px = Math.floor(x / scale),
          py = Math.floor(y / scale)
        const fleck = values[px + py * size] - 127
        value += fleck * (scale === 1 ? 0.82 : scale < 5 ? 0.48 : scale < 10 ? 0.26 : 0.107)
      }
      const i = (x + y * size) * 4
      data.data[i] = data.data[i + 1] = data.data[i + 2] = value
      data.data[i + 3] = 255
    }
  brush.putImageData(data, 0, 0)
  ctx.save()
  ctx.resetTransform()
  ctx.globalAlpha = 0.33
  ctx.globalCompositeOperation = 'overlay'
  ctx.fillStyle = ctx.createPattern(tile, 'repeat')
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  ctx.restore()
}

function paintLand(ctx, random) {
  const rnd = (lo, hi) => lo + (hi - lo) * random()
  const dab = (x, z, w, h, color, rot = 0) => {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.ellipse(x, z, w, h, rot, 0, TAU)
    ctx.fill()
  }
  const bloom = (x, z, r, center, edge) => {
    const grad = ctx.createRadialGradient(x, z, r * 0.3, x, z, r)
    grad.addColorStop(0, center)
    grad.addColorStop(1, edge)
    ctx.fillStyle = grad
    ctx.fillRect(x - r, z - r, 2 * r, 2 * r)
  }
  ctx.scale(ctx.canvas.width / LAND_W, ctx.canvas.height / LAND_H)
  ctx.translate(LAND_W / 2, LAND_H / 2)
  ctx.fillStyle = '#798050'
  ctx.fillRect(-80, -64, 160, 128)
  bloom(-25, 13, 33, '#8d9252', '#99a45200')
  bloom(10, 20, 31, '#72a84c', '#75952a00')
  bloom(2, 11, 12, '#6a963f', '#6f9d3d00')
  bloom(17, 10, 11, '#79ac49', '#70944000')
  bloom(6, -20, 32, '#a58464', '#ec985800')
  bloom(-30, -22, 35, '#668894', '#628fb000')
  bloom(37, -22, 29, '#67796b', '#5592ae00')
  bloom(42, 18, 28, '#74a58d', '#8dd99600')
  bloom(37, -35, 22, '#c6dce0', '#ddfaff00')
  bloom(49, -37, 23, '#bfcfd9', '#d1f4ff00')
  bloom(31, 6.8, 14, '#948353', '#9d874d00')
  bloom(46, 8.1, 14, '#988763', '#957e5500')
  for (let i = 0; i < 7100; i++) {
    const s = rnd(0.24, 2.4)
    dab(
      rnd(-67, 67),
      rnd(-49, 49),
      s,
      s * rnd(0.22, 0.73),
      random() > 0.48 ? '#efe0aa1c' : '#3c411a15',
      rnd(-0.8, 0.8),
    )
  }
  // Thin patches of worn pasture where the sod has peeled away.
  for (let i = 0; i < 72; i++) {
    const x = rnd(-6, 20),
      z = rnd(4, 36),
      w = rnd(0.58, 2.13)
    bloom(x, z, w, '#af985e98', '#a2844d00')
    for (let j = 0; j < 20; j++) {
      const d = rnd(-0.8, 0.8)
      dab(
        x + d * w,
        z + rnd(-0.32, 0.32) * w,
        rnd(0.09, 0.48) * w,
        rnd(0.04, 0.24) * w,
        j % 3 === 0 ? '#a0855370' : '#cca66c51',
        d * 0.51,
      )
    }
  }
  // Fine dry-brush strokes follow patches of shifting grass.
  for (let i = 0; i < 15700; i++) {
    const x = rnd(-61, 61),
      z = rnd(-45, 45)
    const wind = 0.63 * Math.sin(x * 1.2) + 0.28 * Math.cos(z * 0.8)
    const hue = random() > 0.4 ? '#f7e4af70' : '#3c301e56'
    for (let j = 0; j < 4; j++) {
      dab(
        x + rnd(-0.46, 0.46),
        z + rnd(-0.35, 0.35),
        rnd(0.055, 0.245),
        rnd(0.021, 0.057),
        hue,
        wind + rnd(-0.3, 0.3),
      )
    }
  }
  for (const bank of [-1, 1]) {
    for (const [edge, col] of [
      [1.04, '#56764d'],
      [0.86, '#909267'],
      [0.61, '#b2ab81'],
      [0.28, '#d3cc9f'],
    ]) {
      for (let j = 0; j < 300; j++) {
        const z = j * 0.4 - 60
        dab(-10 + bank * 2.4, z, edge * rnd(0.5, 1.31), rnd(0.43, 1.13), col)
      }
    }
  }

  // Shoreline starts beyond the movement bounds. Inland pools are shallow,
  // scattered tidal depressions with visible sand beneath.
  for (const sand of [false, true]) {
    for (let i = 0; i < 130; i++) {
      const z = i * 0.46 + 16,
        x = 52.6 + Math.sin(z * 0.49) * 0.65 + Math.max(0, 6 - i * 0.54)
      if (sand) dab(x - 2.6, z, 5.2 + Math.cos(z * 0.42) * 1.48, 1.5, '#c5b487')
      else dab(x - 4, z, 5.4 + Math.cos(z * 0.42) * 1.8, 1.54, '#aebe89')
    }
  }
  for (const [x, z, w] of [
    [27, 17, 1.5],
    [34, 28, 2.1],
    [36, 16, 1.2],
    [41, 20, 2.6],
    [30, 32, 1.6],
    [44, 34, 2.3],
  ]) {
    dab(x, z, w * 1.25, w * 0.63, '#d5bc89')
    dab(x, z, w * 1.07, w * 0.53, '#97bba0')
    dab(x, z, w, w * 0.46, '#6ba6a1')
    for (let k = 0; k < 13; k++) {
      dab(
        x + rnd(-0.8, 0.8) * w,
        z + rnd(-0.23, 0.23) * w,
        rnd(0.075, 0.37),
        0.034,
        '#e5ffebbd',
        rnd(-0.17, 0.17),
      )
    }
  }
  for (let j = 0; j < 1900; j++) {
    const x = rnd(29, 53),
      z = rnd(16, 41)
    dab(x, z, rnd(0.03, 0.26), rnd(0.024, 0.084), random() > 0.48 ? '#fff6c57a' : '#608c7443', rnd(-0.42, 0.42))
  }
  for (const [edge, col] of [
    [0, '#d6e8c9'],
    [0.31, '#79d1bd'],
    [1.19, '#5caaa8'],
    [3.14, '#4999a3'],
  ]) {
    for (let i = 0; i < 125; i++) {
      const z = i * 0.5 + 16.2,
        x = 52.68 + Math.sin(z * 0.62) * 0.49 + Math.max(0, 19 - i * 1.39) ** 2 * 0.067
      dab(x + 15, z, 15.17 - edge, 2.31, col)
    }
  }
  for (let j = 0; j < 780; j++) dab(rnd(53.4, 76), rnd(22, 55), rnd(0.06, 0.56), rnd(0.012, 0.061), '#d6ffff93')

  // Snow banks wrap a frozen, walkable lake. Forked cracks have a blue core
  // and a sunlit lip to suggest a change of material instead of open water.
  for (let i = 0; i < 340; i++) {
    const x = rnd(23, 58),
      z = rnd(-48, -27)
    dab(x, z, rnd(1.14, 3.1), rnd(0.7, 2.55), random() > 0.5 ? '#bdcfd4' : '#bfccd2', rnd(-0.45, 0.45))
  }
  for (let i = 0; i < 3200; i++) {
    const x = rnd(22.8, 57),
      z = rnd(-47, -26)
    dab(x, z, rnd(0.13, 0.76), rnd(0.051, 0.24), random() > 0.5 ? '#fcffffa0' : '#92c7ea41', rnd(-0.36, 0.36))
  }
  for (const path of pathLines) pave(ctx, path, rnd)
  market(ctx, -26, 16, 7, rnd, true)
  market(ctx, -40, 16, 1.91, rnd)
  market(ctx, -39, 24, 3.65, rnd)
  market(ctx, -39, 10, 2.89, rnd)
  market(ctx, 7, 16, 2.54, rnd)
  market(ctx, 6, -14, 2.66, rnd)
  market(ctx, 32, 23, 1.95, rnd)
  ctx.save()
  ctx.translate(35, -34.18)
  for (let i = 0; i < 300; i++) {
    const a = rnd(0, TAU),
      d = 1.07 + Math.sin(a * 5) * 0.076 + Math.cos(a * 9) * 0.036
    dab(Math.cos(a) * d * 9.4, Math.sin(a) * d * 5.48, rnd(0.22, 0.89), rnd(0.1, 0.48), '#f9ffffa6', a)
  }
  for (const [scale, col] of [
    [1.076, '#afcdda'],
    [1.034, '#d0e8ef'],
    [1, '#69b9d6'],
  ]) {
    ctx.beginPath()
    for (let i = 0; i < 112; i++) {
      const a = (TAU * i) / 112,
        d = scale * (1 + Math.sin(a * 5) * 0.076 + Math.cos(a * 9) * 0.036)
      ctx.lineTo(Math.cos(a) * d * 9.4, Math.sin(a) * d * 5.48)
    }
    ctx.closePath()
    ctx.fillStyle = col
    ctx.fill()
  }
  ctx.clip()
  bloom(0, 0, 8.5, '#367eae', '#98e4ff00')
  for (let i = 0; i < 340; i++) {
    dab(
      rnd(-10, 10),
      rnd(-6, 6),
      rnd(0.19, 1.62),
      rnd(0.017, 0.18),
      random() > 0.5 ? '#dcffff58' : '#3d90d336',
      -0.29,
    )
  }
  function crack(x, z, a, size, steps) {
    for (let j = 0; j < steps; j++) {
      const d = rnd(0.33, 1) * size
      const xx = x + d * Math.cos(a),
        zz = z + d * Math.sin(a)
      for (const [offset, col] of [
        [0.05, '#3185c8a1'],
        [0, '#efffffe1'],
      ]) {
        ctx.beginPath()
        ctx.moveTo(x, z + offset)
        ctx.lineTo(xx, zz + offset)
        ctx.strokeStyle = col
        ctx.lineWidth = 0.056 * size
        ctx.stroke()
      }
      if (size > 0.7 && j % 3 === 0) crack(xx, zz, a + rnd(0.56, 1.55), size * 0.48, 4)
      x = xx
      z = zz
      a += rnd(-1, 1)
    }
  }
  for (let i = 0; i < 11; i++) crack(rnd(-8, 8), rnd(-5, 5), rnd(0, TAU), 1, 7)
  ctx.restore()
  // Weathered, hand-set stone rings with bronze inlays at the ruined shrine.
  ctx.save()
  ctx.translate(34, -19)
  dab(0, 0, 8.2, 8.2, '#4c6161')
  for (let i = 0; i < 8; i++) {
    const n = 8 + i * 5
    for (let j = 0; j < n; j++) {
      const a = ((j + i * 0.37) * Math.PI * 2) / n
      ctx.beginPath()
      ctx.arc(0, 0, i + 1.07, a, a + (2 * Math.PI) / n - 0.009)
      ctx.arc(0, 0, i + 0.16, a + (2 * Math.PI) / n - 0.009, a, true)
      ctx.fillStyle = ['#879997', '#8b9e9b', '#879d9c', '#819497', '#909d97'][Math.floor(rnd(0, 5))]
      ctx.fill()
    }
  }
  for (const r of [2.3, 2.56, 5.86, 6.08, 7.81]) {
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, 2 * Math.PI)
    ctx.strokeStyle = '#e7cb8dad'
    ctx.lineWidth = 0.095
    ctx.stroke()
  }
  ctx.lineWidth = 0.108
  for (let i = 0; i < 12; i++) {
    ctx.rotate(Math.PI / 6)
    ctx.beginPath()
    ctx.moveTo(0, 2.66)
    ctx.lineTo(0.58, 4.48)
    ctx.lineTo(0, 5.58)
    ctx.lineTo(-0.58, 4.48)
    ctx.closePath()
    ctx.stroke()
    dab(0, 6.95, 0.19, 0.53, '#f9dfa1')
  }
  ctx.restore()
  for (let i = 0; i < 2200; i++) {
    const a = rnd(0, 6.28),
      r = rnd(1.4, 8.6)
    dab(
      34 + r * Math.cos(a),
      -19 + r * Math.sin(a),
      rnd(0.03, 0.33),
      rnd(0.02, 0.17),
      random() > 0.54 ? '#c0c6b631' : '#55686826',
      a,
    )
  }
  // The path through the autumn forest gathers leaves along its verges.
  for (let i = 0; i < 820; i++) {
    const xx = rnd(-6.9, 19),
      zz = rnd(-26, -2.4)
    const r = rnd(0.042, 0.16)
    dab(xx, zz, r, r * 0.58, random() > 0.5 ? '#fb8d61b0' : '#ffc19ada', rnd(0, Math.PI))
  }
  // Raised, irregular garden beds. The green shoots are separate 3D tufts.
  for (let row = 0; row < 5; row++) {
    const x = -22.53 + row * 1.15
    for (let j = 0; j < 84; j++) {
      const z = 23.71 + j * 0.063
      dab(x, z, rnd(0.43, 0.54), rnd(0.09, 0.24), '#735239')
      dab(x - 0.06, z, rnd(0.31, 0.4), rnd(0.08, 0.2), '#9a6444')
    }
    for (let j = 0; j < 112; j++)
      dab(x + rnd(-0.45, 0.45), rnd(23.72, 28.93), 0.056, 0.042, random() > 0.52 ? '#533527' : '#bd8056')
  }
  grain(ctx, random)
}

export function buildGround(group, random, density = 24) {
  const land = paintTexture(LAND_W * density, LAND_H * density, (ctx) => paintLand(ctx, random))
  const water = paintTexture(256, 512, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 256, 0)
    ;['#8cd1c6', '#52b6b2', '#3584a7', '#499fb0', '#95d1c0'].forEach((col, i) => g.addColorStop(i / 4, col))
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 256, 512)
    // Braided reflections in moving water.
    for (let i = 0; i < 86; i++) {
      const x = random() * 256,
        y = random() * 512
      ctx.lineWidth = 1.7 + random() * 3
      ctx.strokeStyle = random() < 0.5 ? '#0866bb28' : '#caffff3a'
      ctx.beginPath()
      ctx.moveTo(x - 18, y - 4)
      ctx.bezierCurveTo(x - 3, y + 14, x + 12, y - 16, x + 34, y + 5)
      ctx.stroke()
    }
    for (let i = 0; i < 330; i++) {
      ctx.fillStyle = random() > 0.24 ? '#c9fff12f' : '#e0ffede0'
      ctx.beginPath()
      ctx.ellipse(
        random() * 256,
        random() * 512,
        1 + random() * 11,
        0.4 + random() * 1.55,
        random() * 0.12,
        0,
        Math.PI * 2,
      )
      ctx.fill()
    }
  })
  water.wrapT = THREE.RepeatWrapping
  water.repeat.y = 12
  const plane = (x, y, z, w, h, map) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map }))
    m.rotation.x = -Math.PI / 2
    m.position.set(x, y, z)
    m.receiveShadow = true
    group.add(m)
  }
  plane(0, -0.055, 0, LAND_W, LAND_H, land)
  plane(-10, -0.035, 0, 5, LAND_H, water)
  return water
}
