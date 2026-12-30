// World-space rings are circles here. The overlay transform projects them into
// the same ground plane as the camera, with forward measured from screen down.
const PI = Math.PI,
  TAU = 2 * PI
const white = '#fff8db',
  gold = '#ffd877'
const clamp = (t) => Math.max(0, Math.min(1, t))
const ease = (t) => t * (2 - t)
const sin = Math.sin,
  cos = Math.cos

export function drawSpell(ctx, { type, x, y, r, progress, angle = 0, color = gold, seed = 0 }) {
  if (!(r > 0 && progress > 0 && progress < 1)) return
  const t = progress,
    e = ease(t),
    forward = PI / 2 - angle
  const baseAlpha = ctx.globalAlpha * Math.min(1, t * 11, (1 - t) * 3.6)
  const phase = seed * TAU
  // Indexed noise keeps each spark on its original flight path between frames.
  const noise = (i) => {
    const n = sin((i + seed * 11) * 78.233) * 43758.5453
    return n - Math.floor(n)
  }
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(r, r * 0.784)
  ctx.lineCap = ctx.lineJoin = 'round'
  ctx.shadowBlur = 0

  function stroke(c, width, alpha) {
    ctx.globalAlpha = baseAlpha * alpha
    ctx.strokeStyle = c
    ctx.lineWidth = Math.max(0.95 / r, Math.min(6 / r, width))
    ctx.stroke()
  }
  function fill(c, alpha) {
    ctx.globalAlpha = baseAlpha * alpha
    ctx.fillStyle = c
    ctx.fill()
  }
  function arc(radius, width, alpha, c = color, start = 0, span = TAU, cx = 0, cy = 0) {
    ctx.beginPath()
    ctx.arc(cx, cy, radius, start, start + span)
    stroke(c, width, alpha)
  }
  function line(ax, ay, bx, by, width, c, alpha) {
    ctx.beginPath()
    ctx.moveTo(ax, ay)
    ctx.lineTo(bx, by)
    stroke(c, width, alpha)
  }
  function star(cx, cy, size, c = white, alpha = 1) {
    ctx.beginPath()
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4
      const s = i % 2 ? size * 0.28 : size
      ctx.lineTo(cx + cos(a) * s * 0.8, cy + sin(a) * s * 1.42)
    }
    ctx.closePath()
    fill(c, alpha)
  }
  function polygon(cx, cy, radius, n, start = 0) {
    ctx.beginPath()
    for (let i = 0; i < n; i++) {
      const a = start + (TAU * i) / n
      ctx.lineTo(cx + radius * cos(a), cy + radius * sin(a))
    }
    ctx.closePath()
  }
  function sparks(n, distance, lift, size) {
    for (let i = 0; i < n; i++) {
      const a = phase + i * 2.39996,
        d = distance * (0.6 + 0.4 * noise(i))
      star(
        d * cos(a),
        d * sin(a) - t * lift * noise(i + 43),
        size * (0.42 + noise(i + 17) * 0.67),
        i % 3 ? color : white,
        0.85,
      )
    }
  }
  function sweep(a, length, radius) {
    const start = a - length
    arc(radius, 0.065, 0.2, color, start, length)
    ctx.beginPath()
    ctx.arc(0, 0, radius, start, a)
    for (let j = 0; j <= 16; j++) {
      const u = j / 16,
        d = radius - 0.13 * sin(u * PI) * (1.25 - u)
      ctx.lineTo(cos(a - u * length) * d, sin(a - u * length) * d)
    }
    fill(color, 0.76)
    arc(radius, 0.015, 0.95, white, start + length * 0.28, length * 0.72)
    star(cos(a) * radius, sin(a) * radius, 0.064)
  }
  function wheel(cx, cy, d, teeth, spin) {
    ctx.beginPath()
    for (let j = 0; j < teeth * 4; j++) {
      const a = spin + (TAU * j) / (teeth * 4)
      const h = d * (j % 4 === 0 || j % 4 === 3 ? 0.77 : 1)
      ctx.lineTo(cx + h * cos(a), cy + h * sin(a))
    }
    ctx.closePath()
    fill(color, 0.14)
    stroke(color, 0.035, 0.84)
    arc(d * 0.55, 0.017, 0.88, white, 0, TAU, cx, cy)
    polygon(cx, cy, d * 0.26, 6, spin)
    stroke(color, 0.023, 0.88)
  }

  switch (type) {
    case 'slash': {
      const head = forward - 1.05 + e * 2.1
      sweep(head, Math.min(1.68, 2.1 * e), 0.85 + e * 0.13)
      arc(0.68, 0.023, 0.65, color, forward - 1.05, e * 1.72)
      break
    }
    case 'swirl':
      for (let i = 0; i < 3; i++) {
        const a = phase + (i * TAU) / 3 + e * TAU
        sweep(a, 1.75, 0.48 + 0.49 * e)
        arc(0.4 + e * 0.31, 0.023, 0.59, white, a - 0.91, 0.79)
      }
      break
    case 'guard': {
      const d = 0.56 + 0.36 * e
      polygon(0, 0, d, 6)
      stroke(color, 0.04, 0.67)
      const h = 0.24 + sin(PI * t) * 0.33
      for (let i = 0; i < 6; i++) {
        const a = (i * PI) / 3,
          b = a + PI / 3
        const u = d * cos(a),
          v = d * sin(a),
          w = d * cos(b),
          z = d * sin(b)
        ctx.beginPath()
        ctx.moveTo(u, v)
        ctx.lineTo(w, z)
        ctx.lineTo(w, z - h)
        ctx.lineTo((u + w) / 2, (v + z) / 2 - h - 0.09)
        ctx.lineTo(u, v - h)
        ctx.closePath()
        fill(color, 0.14)
        stroke(color, 0.018, 0.85)
        star(u, v - h, 0.066)
      }
      break
    }
    case 'arrow':
    case 'card': {
      const cards = type === 'card'
      const n = cards ? 5 : 7
      for (let i = 0; i < n; i++) {
        const k = i / (n - 1) - 0.5
        const d = 0.16 + e * (0.8 - 0.22 * Math.abs(k))
        ctx.save()
        ctx.rotate(forward + k * (cards ? 1.59 : 1.23))
        line(0.13, 0, d, 0, 0.043, color, 0.3)
        line(Math.max(0.13, d - 0.34), 0, d, 0, 0.016, white, 0.83)
        ctx.translate(d, 0)
        if (cards) {
          ctx.rotate(phase + i + t * TAU)
          ctx.beginPath()
          ctx.rect(-0.082, -0.121, 0.164, 0.242)
          fill(white, 0.91)
          stroke(color, 0.017, 0.96)
          polygon(0, 0, 0.058, 4)
          fill(i % 2 ? '#cd5353' : '#27404e', 0.95)
        } else {
          ctx.beginPath()
          ctx.moveTo(0.066, 0)
          ctx.lineTo(-0.088, -0.056)
          ctx.lineTo(-0.046, 0)
          ctx.lineTo(-0.088, 0.056)
          ctx.closePath()
          fill(color, 0.94)
          stroke(white, 0.009, 0.84)
        }
        ctx.restore()
      }
      break
    }
    case 'rain':
    case 'storm': {
      const lightning = type === 'storm'
      const n = lightning ? 4 : 13
      const reach = Math.min(1, 108 / r)
      for (let i = 0; i < n; i++) {
        const u = clamp((t - (i / (n - 1)) * 0.62) / 0.38)
        if (!u || u === 1) continue
        const a = phase + i * 2.4,
          d = 0.31 + noise(i) * 0.55
        const cx = d * cos(a),
          cy = d * sin(a)
        const height = (lightning ? 1.38 : 1.12) * reach * (1 - clamp(u * 1.8))
        if (lightning) {
          ctx.beginPath()
          ctx.moveTo(cx, cy)
          for (let j = 1; j <= 7; j++) {
            ctx.lineTo(cx + (noise(i * 8 + j) - 0.5) * 0.39 * reach, cy - j * 0.21 * reach)
          }
          stroke(color, 0.065, 0.5 * (1 - u))
          stroke(white, 0.022, 1 - u)
        } else if (height > 0) {
          line(
            cx + height * 0.43,
            cy - height,
            cx + height * 0.43 + 0.18 * reach,
            cy - height - 0.44 * reach,
            0.031,
            color,
            0.68,
          )
        }
        star(cx + height * 0.43, cy - height, lightning ? 0.13 : 0.084)
        if (lightning || !height) arc(0.19 * u, 0.026, 1 - u, color, 0, TAU, cx, cy)
      }
      break
    }
    case 'pulse':
      arc(e, 0.074, 0.25)
      arc(e, 0.018, 0.94, white)
      for (let j = 0; j < 12; j++) {
        const a = phase + (j * PI) / 6 + t * 0.82
        arc(e * 0.86, 0.044, 0.85, color, a, 0.34)
        line(cos(a) * e * 0.8, sin(a) * e * 0.8, cos(a) * e, sin(a) * e, 0.016, white, 0.64)
      }
      break
    case 'beam': {
      ctx.rotate(forward)
      const d = Math.min(1, 4 * t),
        width = 0.077 * sin(t * PI)
      line(0.08, 0, d, 0, width * 2, color, 0.42)
      line(0.08, 0, d, 0, width * 0.32, white, 0.93)
      for (const s of [-1, 1]) {
        line(0.09, s * width, d, s * width * 0.4, 0.01, color, 0.85)
      }
      star(d, 0, 0.095)
      break
    }
    case 'frost':
    case 'fire': {
      const ice = type === 'frost'
      arc(e * 0.94, 0.04, 0.58)
      for (let i = 0; i < 11; i++) {
        const a = phase + (i * TAU) / 11
        const d = (ice ? 0.55 + 0.25 * e : e) * (0.64 + 0.35 * noise(i))
        const h = sin(PI * t) * (0.19 + noise(i + 16) * 0.42)
        const w = 0.044 + 0.071 * noise(i)
        ctx.save()
        ctx.translate(cos(a) * d, sin(a) * d)
        ctx.rotate(cos(a) * 0.62)
        ctx.beginPath()
        ctx.moveTo(0, 0.061)
        if (ice) {
          ctx.lineTo(-w, -h * 0.43)
          ctx.lineTo(0, -h)
          ctx.lineTo(w, -h * 0.43)
        } else {
          ctx.bezierCurveTo(-w * 2, 0, -w, -h * 0.63, w, -h)
          ctx.bezierCurveTo(0, -h * 0.52, w * 2.3, -h * 0.22, 0, 0.061)
        }
        ctx.closePath()
        fill(color, 0.74)
        stroke(ice ? white : gold, 0.012, 0.86)
        line(0, 0, 0, -h * 0.72, 0.018, ice ? white : '#ffe198', 0.85)
        ctx.restore()
      }
      sparks(11, e, 0.41, 0.05)
      break
    }
    case 'poison':
    case 'heal': {
      const heal = type === 'heal'
      for (let i = 0; i < 12; i++) {
        const a = phase + i * 2.4 + t * 1.42
        const d = 0.47 + noise(i) * 0.4,
          u = (noise(i + 15) + t) % 1
        const s = (0.065 + noise(i + 4) * 0.08) * sin(PI * u)
        const cx = cos(a) * d,
          cy = sin(a) * d - u * 0.79
        if (heal) {
          ctx.save()
          ctx.translate(cx, cy)
          ctx.rotate(a + u * PI)
          ctx.beginPath()
          ctx.moveTo(0, -s)
          ctx.quadraticCurveTo(-s, 0, 0, s)
          ctx.quadraticCurveTo(s, 0, 0, -s)
          fill(color, 0.83)
          line(0, -s * 0.4, 0, s, 0.012, white, 0.85)
          ctx.restore()
        } else {
          arc(s, 0.014, 0.86, color, 0, TAU, cx, cy)
          fill(color, 0.32)
          arc(s * 0.72, 0.013, 0.92, white, PI, 1.1, cx, cy)
        }
      }
      arc(0.68 + e * 0.31, 0.02, 0.68)
      if (heal) sparks(8, 0.92, 1, 0.078)
      break
    }
    case 'trap':
      for (const s of [-1, 1]) {
        polygon(0, 0, 0.8 + 0.15 * e, 4, s * ((e * PI) / 2 + PI / 8))
        stroke(s < 0 ? color : white, 0.022, 0.85)
      }
      for (let i = 0; i < 8; i++) {
        const a = (i * PI) / 4
        polygon(0.87 * cos(a), 0.87 * sin(a), 0.087, 3, a + PI)
        fill(color, 0.94)
      }
      break
    case 'grid':
      ctx.rotate(0.24 * (1 - e))
      for (let i = -2; i <= 2; i++) {
        const d = i * 0.32
        line(-0.64, d, 0.64, d, 0.017, color, 0.74)
        line(d, -0.64, d, 0.64, 0.017, color, 0.74)
      }
      for (let i = 0; i < 8; i++) {
        const s = clamp(t * 10 - i)
        const a = (i * PI) / 4
        arc(0.103 * s, 0.013, s, color, 0, TAU, Math.round(cos(a)) * 0.64, Math.round(sin(a)) * 0.64)
        fill(i % 2 ? white : '#233343', s * 0.88)
      }
      break
    case 'craft':
      wheel(-0.46, 0.16, 0.46, 9, t * PI)
      wheel(0.28, -0.39, 0.55, 11, (-t * PI * 9) / 11)
      sparks(9, 0.91, 0.45, 0.06)
      break
    case 'level':
      for (let i = 0; i < 12; i++) {
        const a = (i * PI) / 6 + e * 0.89
        const cx = 0.83 * cos(a),
          cy = 0.83 * sin(a)
        const h = (0.53 + noise(i) * 0.98) * e
        line(cx, cy, cx, cy - h, 0.026, gold, 0.36)
        star(cx, cy - h, 0.052 + 0.062 * sin(t * PI), i % 3 ? white : color)
        const q = a + PI / 12
        ctx.beginPath()
        ctx.moveTo(0.47 * cos(a), 0.47 * sin(a))
        ctx.quadraticCurveTo(cos(q), sin(q), cx * 1.19, cy * 1.19)
        ctx.quadraticCurveTo(cos(q - PI / 6), sin(q - PI / 6), 0.47 * cos(a), 0.47 * sin(a))
        fill(gold, 0.19)
        stroke(white, 0.012, 0.66)
      }
      arc(1, 0.026, 0.81, gold)
      arc(0.89, 0.019, 0.94, white)
      sparks(15, 0.92, 1.64, 0.065)
      break
  }
  ctx.restore()
}
