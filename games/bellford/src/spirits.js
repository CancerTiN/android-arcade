import * as T from 'three'

const tau = 2 * Math.PI
const geometry = {
  box: new T.BoxGeometry(),
  round: new T.SphereGeometry(0.5, 10, 7),
  point: new T.OctahedronGeometry(0.5),
  leaf: new T.IcosahedronGeometry(0.5),
  taper: new T.CylinderGeometry(0.28, 0.5, 1, 8),
  pennant: new T.ConeGeometry(0.5, 1, 4),
}
const stone = new T.MeshLambertMaterial()
const silk = new T.MeshBasicMaterial()

// Batch the small ornaments by shape. Only the spirit fire and dust move.
function ornaments(root) {
  const batches = new Map()
  const transform = new T.Object3D()
  function part(shape, color, x, y, z, w, h, d, angle = 0, bright = false) {
    const key = shape + (bright ? 'Lit' : '')
    if (!batches.has(key)) batches.set(key, { shape, bright, items: [] })
    transform.position.set(x, y, z)
    transform.scale.set(w, h, d)
    transform.rotation.z = angle
    transform.updateMatrix()
    batches.get(key).items.push([transform.matrix.clone(), new T.Color(color)])
  }
  function bake() {
    for (const { shape, bright, items } of batches.values()) {
      const m = new T.InstancedMesh(geometry[shape], bright ? silk : stone, items.length)
      items.forEach(([matrix, color], i) => {
        m.setMatrixAt(i, matrix)
        m.setColorAt(i, color)
      })
      m.castShadow = m.receiveShadow = !bright
      root.add(m)
    }
  }
  return { part, bake }
}

let glowMap
function halo(color, size) {
  if (!glowMap) {
    const bytes = new Uint8Array(64 * 64 * 4)
    for (let y = 0; y < 64; y++)
      for (let x = 0; x < 64; x++) {
        const falloff = Math.max(0, 1 - Math.hypot(x - 31.5, y - 31.5) / 32)
        bytes.set([255, 255, 255, Math.round(255 * falloff ** 2)], (x + y * 64) * 4)
      }
    glowMap = new T.DataTexture(bytes, 64, 64)
    glowMap.magFilter = T.LinearFilter
    glowMap.needsUpdate = true
  }
  const light = new T.Sprite(
    new T.SpriteMaterial({
      color,
      map: glowMap,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  light.scale.set(size, size, 1)
  return light
}

function dust(root, n, color, radius, baseY, height) {
  const motes = new T.InstancedMesh(geometry.point, new T.MeshBasicMaterial({ color }), n)
  motes.frustumCulled = false
  const matrix = new T.Matrix4()
  root.add(motes)
  return (time) => {
    for (let i = 0; i < n; i++) {
      const phase = (i * 0.618 + time * (0.42 + 0.065 * (i % 4))) % 1
      const a = i * 2.39996 + phase * 0.66 + time * 0.27
      const s = 0.021 + 0.061 * Math.sin(phase * Math.PI)
      const r = radius * (0.72 + 0.22 * Math.cos(i * 23.1 + phase))
      matrix.makeScale(s, 2.3 * s, s)
      matrix.setPosition(r * Math.cos(a), baseY + height * phase, r * Math.sin(a))
      motes.setMatrixAt(i, matrix)
    }
    motes.instanceMatrix.needsUpdate = true
  }
}

function lantern(root) {
  const { part, bake } = ornaments(root)
  const slate = 0x334351,
    gray = 0x859a9b,
    gold = 0xffc55c,
    vermilion = 0xdb422a
  for (const [y, w, h, col] of [
    [0.095, 1.15, 0.19, slate],
    [0.245, 0.94, 0.15, gray],
    [0.38, 0.73, 0.13, slate],
    [0.92, 0.84, 0.17, slate],
    [1.03, 1.11, 0.12, gray],
    [1.12, 0.96, 0.07, gold],
    [1.82, 1.21, 0.12, slate],
    [1.91, 1.52, 0.09, gold],
    [1.99, 1.6, 0.12, slate],
    [2.09, 1.28, 0.11, 0x476275],
    [2.19, 0.86, 0.12, 0x415566],
    [2.29, 0.54, 0.1, slate],
  ])
    part('box', col, 0, y, 0, w, h, w)
  part('taper', gray, 0, 0.65, 0, 0.74, 0.57, 0.74)
  part('point', gold, 0, 2.44, 0, 0.31, 0.39, 0.31, 0, true)
  for (const side of [-1, 1]) {
    for (const back of [-1, 1]) {
      part('box', slate, side * 0.41, 1.5, back * 0.41, 0.105, 0.84, 0.105)
      part('box', slate, side * 0.69, 2.07, back * 0.67, 0.36, 0.15, 0.21, side * 0.47)
      part('round', gold, side * 0.78, 2.13, back * 0.7, 0.14, 0.19, 0.14)
    }
    const x = side * 0.65
    part('box', vermilion, x, 1.68, 0.62, 0.042, 0.55, 0.042)
    part('box', vermilion, x, 1.44, 0.62, 0.235, 0.235, 0.092, Math.PI / 4)
    part('box', gold, x, 1.44, 0.68, 0.124, 0.124, 0.05, Math.PI / 4, true)
    part('taper', vermilion, x, 1.15, 0.62, 0.157, 0.36, 0.157)
    part('round', gold, x, 1.32, 0.62, 0.105, 0.11, 0.105)
  }
  // A white fox mask under the sill remains legible while the fire is out.
  part('point', 0xffeed5, 0, 0.72, 0.454, 0.57, 0.62, 0.29)
  for (const s of [-1, 1]) {
    part('point', 0xffeed5, s * 0.19, 0.88, 0.464, 0.18, 0.36, 0.15, s * 0.44)
    part('box', vermilion, s * 0.1, 0.74, 0.548, 0.12, 0.039, 0.06, s * 0.38)
  }
  bake()
  const flame = new T.Group()
  const cold = new T.MeshBasicMaterial({ color: 0xffb953 })
  const core = new T.Mesh(geometry.point, cold)
  core.scale.set(0.42, 0.73, 0.42)
  flame.add(core)
  const aura = halo(0xffb938, 1.8)
  aura.position.z = 0.43
  flame.add(aura)
  for (const side of [-1, 1]) {
    const tongue = new T.Mesh(geometry.point, cold)
    tongue.scale.set(0.14, 0.32, 0.16)
    tongue.position.set(side * 0.166, 0.08, 0)
    tongue.rotation.z = -side * 0.46
    flame.add(tongue)
  }
  const fire = new T.Group()
  const crown = halo(0x70fff1, 2.55)
  crown.position.set(0, 2.43, 0.1)
  fire.add(crown)
  const rise = dust(fire, 15, 0xaffff0, 0.86, 1.23, 1.92)
  root.add(flame, fire)
  return (time, dt, state) => {
    const lit = !!state?.lit
    const pulse = Math.sin(time * 4)
    fire.visible = lit
    cold.color.setHex(lit ? 0x7cfff6 : 0xffaa48)
    flame.position.y = 1.465 + 0.041 * pulse
    flame.rotation.y = time * 1.9
    aura.material.color.setHex(lit ? 0x51ffe0 : 0xff944c)
    aura.material.opacity = lit ? 1 : 0.48 + 0.12 * pulse
    aura.scale.setScalar(lit ? 2.33 + 0.19 * pulse : 1.36)
    if (lit) {
      rise(time)
      crown.material.opacity = 0.68 + 0.19 * pulse
    }
  }
}

function seal(root) {
  const radius = 1.65
  // The outer rim meets the actual standing radius. The spokes and chevrons
  // are drawn as triangles so their width is independent of WebGL line limits.
  const verts = [],
    colors = []
  const tint = new T.Color()
  const xy = (a, r) => [Math.cos(a) * r, Math.sin(a) * r]
  function quad(a, b, c, d, color) {
    tint.set(color)
    for (const [x, z] of [a, b, c, a, c, d]) {
      verts.push(x, 0, z)
      colors.push(tint.r, tint.g, tint.b)
    }
  }
  const arc = (r, w, a, b, col) => {
    const n = Math.ceil((b - a) * 19)
    for (let i = 0; i < n; i++) {
      const u = a + ((b - a) * i) / n,
        v = a + ((b - a) * (i + 1)) / n
      quad(xy(u, r), xy(u, r - w), xy(v, r - w), xy(v, r), col)
    }
  }
  arc(radius, 0.097, 0, tau, 0xf7951d)
  arc(radius - 0.016, 0.04, 0, tau, 0xfff8b4)
  arc(1.325, 0.042, 0, tau, 0xffcb4b)
  arc(0.565, 0.059, 0, tau, 0xffd148)
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8
    quad(xy(a, 1.29), xy(a + 0.18, 0.88), xy(a, 0.54), xy(a - 0.18, 0.88), 0xffcf55)
    quad(xy(a, 1.16), xy(a + 0.085, 0.88), xy(a, 0.66), xy(a - 0.085, 0.88), 0xfffaac)
    arc(1.485, 0.068, a + 0.12, a + 0.67, 0xffdf78)
    quad(xy(a, 1.58), xy(a + 0.081, 1.444), xy(a, 1.31), xy(a - 0.081, 1.444), 0xfffaac)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const glyph = new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }))
  glyph.position.y = 0.055
  const disk = new T.Mesh(
    new T.CircleGeometry(radius, 80),
    new T.MeshBasicMaterial({
      color: 0xffb527,
      transparent: true,
      depthWrite: false,
      opacity: 0.36,
    }),
  )
  disk.rotation.x = -Math.PI / 2
  disk.position.y = 0.027
  const columnGeo = new T.CylinderGeometry(radius * 0.97, radius, 1.52, 72, 1, true)
  const light = []
  const pos = columnGeo.getAttribute('position')
  for (let i = 0; i < pos.count; i++) light.push(1, 0.77, 0.23, pos.getY(i) > 0 ? 0 : 0.52)
  columnGeo.setAttribute('color', new T.Float32BufferAttribute(light, 4))
  const column = new T.Mesh(
    columnGeo,
    new T.MeshBasicMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  column.position.y = 0.76
  const rise = dust(root, 26, 0xffef8e, 1.66, 0.095, 1.83)
  root.add(disk, column, glyph)
  return (time) => {
    const pulse = Math.sin(time * 3.8)
    glyph.rotation.y = time * 0.33
    disk.material.opacity = 0.32 + 0.07 * pulse
    column.material.opacity = 0.62 + 0.19 * pulse
    rise(time)
  }
}

function garden(root) {
  const { part, bake } = ornaments(root)
  // The sign is the local origin. Keep the approach from the square open.
  const palette = [0xff5744, 0x42c6b0, 0xffd574, 0xff839d, 0x75cee2]
  const cord = (t) => 3.66 - 0.56 * Math.sin(Math.PI * t)
  for (let i = 0; i < 16; i++) {
    const t = (i + 0.5) / 16,
      x = -7.86 + 6.7 * t
    const angle = Math.atan2(cord(t + 0.03125) - cord(t - 0.03125), 0.42)
    part('box', 0x793725, x, cord(t), 1.23, 0.46, 0.042, 0.042, angle)
    part('pennant', palette[i % 5], x, cord(t) - 0.22, 1.25, 0.43, 0.448, 0.132, Math.PI + angle, true)
  }
  for (const x of [-7.86, -1.16]) {
    part('box', 0x723a29, x, 1.87, 1.18, 0.082, 3.8, 0.082)
    part('point', 0xffbd4d, x, 3.86, 1.18, 0.22, 0.34, 0.22)
    for (let j = 0; j < 2; j++) {
      const y = 2.11 + j * 0.79
      part('round', 0xf35739, x, y, 1.3, 0.49, 0.65, 0.51, 0, true)
      for (const s of [-1, 1]) part('box', 0xffcb50, x, y + s * 0.26, 1.3, 0.29, 0.1, 0.32)
      part('box', 0xffb939, x, y - 0.43, 1.32, 0.061, 0.26, 0.061)
    }
  }
  for (const [cx, cz] of [
    [-1.97, 0.84],
    [-0.94, 1.24],
    [-0.41, 1.68],
    [0.56, 1.59],
    [1.52, 1.37],
    [-6.94, 2.32],
  ]) {
    for (let j = 0; j < 8; j++) {
      const a = j * 2.4,
        r = 0.17 + 0.045 * j
      const x = cx + r * Math.cos(a),
        z = cz + r * Math.sin(a)
      const h = 0.29 + 0.124 * Math.sin(a)
      part('leaf', 0x7ba43a, x, 0.11, z, 0.47, 0.27, 0.39, 0.45 * Math.sin(a))
      part('leaf', palette[(j * 3) % 5], x, h, z, 0.24, 0.21, 0.25)
      part('leaf', 0xffeb82, x, h + 0.091, z, 0.092, 0.082, 0.099)
    }
  }
  bake()
  const float = dust(root, 9, 0xffdf63, 1.5, 0.16, 1.32)
  return (time) => float(time * 0.57)
}

export function createSpirit(kind) {
  const root = new T.Group()
  root.name = kind
  const update = { lantern, seal, garden }[kind](root)
  return { root, update }
}
