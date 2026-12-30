import * as THREE from 'three'

// Fixed orthographic view: paint the fine branches, gaps, and individual
// highlights into a small reusable atlas, then batch the upright cutouts.
// Keep these seeds separate from the map generator and its collision data.
const W = 300,
  H = 392,
  COLS = 4
const types = ['ash', 'oak', 'rowan', 'peach', 'pine', 'snow', 'bare', 'sparse']
const foliage = {
  ash: ['#17220f', '#283314', '#3f501c', '#5b7027', '#88963c', '#b4b968'],
  oak: ['#21200c', '#333713', '#454e14', '#5d6818', '#848e29', '#b1ac43'],
  rowan: ['#311917', '#552618', '#78381e', '#a64d25', '#c77431', '#efad59'],
  peach: ['#412032', '#733e4f', '#a95668', '#ce7580', '#e69e9c', '#ffcfb9'],
  pine: ['#101a19', '#1b3022', '#2b472e', '#416142', '#6e8357', '#8f9e6e'],
  snow: ['#12222e', '#1b393a', '#3f6771', '#91abaf', '#c6d4cf', '#ecf1ea'],
  sparse: ['#30260f', '#3e4016', '#5e652a', '#818441', '#9fa643', '#cac477'],
}
const tau = Math.PI * 2

function paintTree(ctx, kind, variant) {
  let seed = (types.indexOf(kind) + 2) * 83379 + variant * 7733
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const rnd = (a, b) => a + random() * (b - a)
  const pine = kind === 'pine' || kind === 'snow'
  const bare = kind === 'bare'
  const lean = rnd(-0.1, 0.1)
  const wood =
    kind === 'sparse' && variant === 1
      ? ['#443932', '#635441', '#908063', '#ae9977']
      : ['#1f1513', '#32241c', '#533b2a', '#7a5932']
  const leaves = foliage[kind]
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  function stroke(x, y, u, v, width, col) {
    ctx.strokeStyle = col
    ctx.lineWidth = width
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(u, v)
    ctx.stroke()
  }
  // Split bark into a dark core, warm flank and a weak sunlit edge.
  function bark(x, y, u, v, w) {
    stroke(x, y, u, v, w, wood[0])
    if (w > 2.3) {
      stroke(x - w * 0.14, y, u - w * 0.14, v, w * 0.61, wood[1])
      stroke(x - w * 0.29, y, u - w * 0.29, v, w * 0.24, wood[2])
      if (w > 5) stroke(x - w * 0.36, y, u - w * 0.36, v, w * 0.067, wood[3])
    }
  }
  const clusters = []
  const crown = (x, y, w, h, sun) => clusters.push({ x, y, w, h, sun })
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4,
      r = rnd(12, 39),
      dx = r * Math.cos(a),
      dy = r * Math.sin(a) * 0.4
    bark(150, 371, 150 + dx * 0.6, 374 + dy * 0.58, rnd(3, 8))
    bark(150 + dx * 0.6, 374 + dy * 0.58, 150 + dx, 374 + dy, rnd(1, 3))
  }
  function fork(x, y, a, length, w, depth) {
    const u = Math.max(37, Math.min(W - 37, x + Math.sin(a) * length))
    const v = Math.max(38, y - Math.cos(a) * length)
    const mx = (x + u) * 0.5 + rnd(-0.12, 0.12) * length
    const my = (y + v) * 0.5 + rnd(-0.08, 0.08) * length
    bark(x, y, mx, my, w)
    bark(mx, my, u, v, w * 0.8)
    if (!depth) {
      if (!bare && (kind !== 'sparse' || random() > 0.45)) {
        const size = kind === 'sparse' ? rnd(10, 22) : rnd(23, 36)
        crown(u, v, size, size * rnd(0.62, 1.21), rnd(-0.78, 0.79))
      }
      for (let j = 0; j < 5; j++) {
        const b = a + rnd(-1.19, 1.19)
        stroke(u, v, u + Math.sin(b) * rnd(7, 22), v - Math.cos(b) * rnd(8, 19), rnd(0.67, 1.65), wood[1])
      }
      return
    }
    const bend = rnd(-0.39, 0.39)
    fork(u, v, a * 0.72 + bend + rnd(0.14, 0.59), length * rnd(0.57, 0.85), w * 0.66, depth - 1)
    fork(u, v, a * 0.67 + bend - rnd(0.17, 0.89), length * rnd(0.57, 0.84), w * 0.61, depth - 1)
  }
  if (pine) {
    let last = 150
    for (let i = 0; i < 17; i++) {
      const y = 370 - i * 19
      const x = 150 + lean * i * 9
      bark(last, y, x, y - 19, 15 - i * 0.77)
      last = x
      if (i < 3) continue
      const width = (18 - i) * 7.45
      for (const side of [-1, 1]) {
        const span = rnd(0.69, 1.04) * width
        bark(x, y, x + span * side, y + span * 0.37, 3)
        for (let j = 0; j <= 5; j++) {
          const d = j / 5
          crown(
            x + d * side * span,
            y + span * 0.38 * d + rnd(-4, 4),
            rnd(16, 28) * (1.22 - d * 0.56),
            rnd(11, 19),
            rnd(-0.3, 0.62),
          )
        }
      }
    }
    crown(last, 42, 13, 30, 0.67)
  } else {
    let x = 150,
      y = 370
    for (let i = 0; i < 7; i++) {
      const u = x + lean * 34 + rnd(-6.6, 6.6),
        v = y - 37
      bark(x, y, u, v, 17 - i * 1.98)
      if (i >= 1)
        for (const side of [-1, 1]) {
          const a = side * rnd(0.73, 1.3)
          fork(u, v, a, Math.min(40, 41 - i * 3) * rnd(0.87, 1.18), 8 - i * 0.76, 3)
        }
      x = u
      y = v
    }
    fork(x, y, rnd(-0.44, 0.44), 26, 3.7, 3)
  }
  // Dappled leaf masses: dark, irregular interiors and clusters of dots and
  // narrow blade strokes at the tips. No contiguous opaque silhouette.
  for (let pass = 0; pass < 2; pass++) {
    for (const { x, y, w, h, sun } of clusters) {
      const n = pass ? (pine ? 38 : 79) : pine ? 11 : 21
      for (let i = 0; i < n; i++) {
        const a = rnd(0, tau),
          d = Math.sqrt(random())
        const u = Math.cos(a) * d,
          v = Math.sin(a) * d
        const xx = x + w * u,
          yy = y + h * v
        const lit = 1.62 + sun - 0.81 * u - 1.39 * v + (pine && kind === 'snow' ? 0.64 : 0)
        const tone = Math.min(5, Math.max(0, Math.floor(lit + rnd(-1.4, 1.65) + (pass ? 0.84 : -0.44))))
        const s = pass ? rnd(0.75, 2.86) : rnd(2, 6.1)
        ctx.fillStyle = leaves[tone]
        ctx.beginPath()
        ctx.ellipse(
          xx,
          yy,
          s * 1.32,
          s * rnd(0.49, 0.89),
          pine ? (xx < 150 ? -0.46 : 0.46) : rnd(-1.4, 1.4),
          0,
          tau,
        )
        ctx.fill()
      }
    }
  }
}

function treeAtlas() {
  const canvas = document.createElement('canvas')
  canvas.width = W * COLS
  canvas.height = H * types.length
  const ctx = canvas.getContext('2d')
  types.forEach((kind, row) => {
    for (let j = 0; j < COLS; j++) {
      ctx.save()
      ctx.translate(j * W, row * H)
      ctx.beginPath()
      ctx.rect(2, 2, W - 4, H - 4)
      ctx.clip()
      paintTree(ctx, kind, j)
      ctx.restore()
    }
  })
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function grove(group, playerPos) {
  const uv = [],
    verts = [],
    shadows = [],
    faces = [],
    colors = []
  function plant(kind, x, z, s, variant) {
    const i = verts.length / 3
    const col = variant % COLS,
      row = types.indexOf(kind)
    const u = col / COLS,
      v = 1 - (row + 1) / types.length
    const w = (kind === 'snow' || kind === 'pine' ? 1.92 : 2.82) * s
    const h = (kind === 'bare' ? 7.4 : kind === 'snow' ? 9.86 : 8.86) * s
    const tint = 0.78 + 0.07 * variant
    for (const [dx, dy] of [
      [-1, 0],
      [1, 0],
      [1, 1],
      [-1, 1],
    ]) {
      const y = (dy - 0.012) * h
      verts.push(x + dx * w, y, z)
      shadows.push(x + dx * w + y * 0.39, -0.023, z - y * 0.28)
      uv.push(u + ((dx + 1) * 0.5) / COLS, v + dy / types.length)
      colors.push(tint, tint, tint)
    }
    faces.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  function bake() {
    const texture = treeAtlas()
    const corona = new THREE.MeshBasicMaterial({
      map: texture,
      vertexColors: true,
      alphaTest: 0.29,
      alphaToCoverage: true,
    })
    corona.onBeforeCompile = (shader) => {
      shader.uniforms.traveller = { value: playerPos }
      shader.vertexShader =
        'varying vec3 treePos;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntreePos=position;')
      shader.fragmentShader =
        'varying vec3 treePos; uniform vec2 traveller;\n' +
        shader.fragmentShader.replace(
          '#include <alphatest_fragment>',
          `
          float dz=treePos.z-traveller.y;
          if(dz>.12) {
            float r=length(vec2(treePos.x-traveller.x,.784*dz-.621*(treePos.y-.95)));
            float pixel=fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
            if(pixel>.14+.86*smoothstep(.83,2.06,r)) discard;
          }
          #include <alphatest_fragment>
        `,
        )
    }
    const silhouette = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      opacity: 0.43,
      depthWrite: false,
      color: 0x14130b,
    })
    for (const [positions, mat] of [
      [verts, corona],
      [shadows, silhouette],
    ]) {
      const geo = new THREE.BufferGeometry()
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
      geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
      geo.setIndex(faces)
      group.add(new THREE.Mesh(geo, mat))
    }
  }
  return { plant, bake }
}
