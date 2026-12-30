import { maxHP } from './abilities.js'
import { drawSpell } from './spells.js'
import * as T from 'three'
import { createActor } from './actors.js'
import { createSpirit } from './spirits.js'
import { buildWorld } from './world.js'
import { pt, dist, clamp } from './nav.js'
import { chapter } from './content.js'

const h = {
  hero: 2.45,
  butterfly: 2.24,
  crab: 1.55,
  hare: 2.04,
  gecko: 1.34,
  villager: 2.3,
  slime: 1.45,
  fox: 1.93,
  boar: 1.57,
  moth: 2.21,
  golem: 2.57,
  wisp: 2.06,
  guardian: 4.34,
}
const yRatio = 24 / Math.hypot(24, 19),
  zRatio = 19 / Math.hypot(24, 19)
const PI = Math.PI
const qualityKey = 'bellford.adventure.v1.quality'
const profiles = {
  low: { dpr: 1, pixels: 650000, shadow: 0 },
  medium: { dpr: 1.4, pixels: 1100000, shadow: 1024 },
  high: { dpr: 2, pixels: 2100000, shadow: 1536 },
}

// Broken gold arcs frame the selected enemy without hiding ice or other effects.
function lockOn(g, x, y, r, t) {
  g.save()
  g.translate(x, y)
  g.scale(1, yRatio)
  g.lineCap = 'round'
  g.beginPath()
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2 + 0.25
    g.moveTo(Math.cos(a) * r, Math.sin(a) * r)
    g.arc(0, 0, r, a, a + PI / 2 - 0.5)
  }
  g.strokeStyle = '#542412'
  g.lineWidth = 5
  g.stroke()
  g.strokeStyle = '#ffe276'
  g.lineWidth = 2.6
  g.stroke()
  const edge = r + 1 + 1.5 * Math.sin(t * 5)
  g.fillStyle = '#fff6b1'
  g.strokeStyle = '#703314'
  g.lineWidth = 1.7
  for (const side of [-1, 1]) {
    g.beginPath()
    g.moveTo(edge * side, 0)
    g.lineTo((edge + 7) * side, -6)
    g.lineTo((edge + 7) * side, 6)
    g.closePath()
    g.stroke()
    g.fill()
  }
  g.restore()
}

// A dark outer stroke keeps the true boundary visible on snow and through spells.
function groundTimer(g, x, y, r, progress, rim, fill) {
  g.beginPath()
  g.ellipse(x, y, r, r * yRatio, 0, 0, PI * 2)
  g.strokeStyle = '#41150eda'
  g.lineWidth = 5.5
  g.stroke()
  g.strokeStyle = rim
  g.lineWidth = 3.5
  g.stroke()
  if (progress <= 0) return
  g.beginPath()
  g.ellipse(x, y, r, r * yRatio, 0, -PI / 2, PI * (2 * progress - 0.5))
  g.strokeStyle = fill
  g.lineWidth = 2
  g.stroke()
}

function object(kind) {
  const root = new T.Group()
  const box = new T.BoxGeometry(1, 1, 1),
    crystal = new T.OctahedronGeometry(0.5),
    leaf = new T.IcosahedronGeometry(0.5)
  function part(geo, color, x, y, z, w, h, d, rz = 0) {
    const m = new T.Mesh(geo, new T.MeshLambertMaterial({ color }))
    m.scale.set(w, h, d)
    m.rotation.z = rz
    m.position.set(x, y, z)
    m.castShadow = true
    root.add(m)
    return m
  }
  if (kind === 'chest') {
    part(box, 0x983b22, 0, 0.45, 0, 1.4, 0.84, 1)
    part(box, 0xe39132, 0, 0.58, 0, 1.46, 0.09, 1.04)
    for (const x of [-0.55, 0.55]) part(box, 0xe9b655, x, 0.44, 0, 0.13, 0.93, 1.085)
    part(box, 0xffd757, 0, 0.53, 0.56, 0.31, 0.33, 0.13)
    part(crystal, 0x81fbfa, 0, 0.56, 0.64, 0.21, 0.24, 0.1)
    root.rotation.y = 0.27
  } else if (kind === 'ore' || kind === 'herb') {
    for (let i = -1; i <= 1; i++) {
      const herb = kind === 'herb'
      part(
        herb ? leaf : crystal,
        herb ? (i ? 0x50cb69 : 0xb7ed66) : i ? 0x388abc : 0x5ff9fb,
        0.25 * i,
        0.35,
        i * 0.15,
        0.38,
        i ? 0.79 : 1.17,
        0.46,
        -i * 0.73,
      )
      if (herb) part(leaf, 0xfff2c8, i * 0.36, i ? 0.64 : 1, 0, 0.26, 0.22, 0.27)
    }
  } else {
    part(box, 0x633624, 0, 0.83, 0, 0.13, 1.66, 0.16)
    part(box, 0xc98448, 0, 1.4, 0, 1.08, 0.63, 0.2)
    for (const s of [-1, 1]) part(box, 0xffdd7d, 0, 1.4 + s * 0.27, 0.11, 1.18, 0.075, 0.19)
    part(crystal, 0xaffff8, 0, 1.43, 0.18, 0.38, 0.4, 0.16)
  }
  return { root, update() {} }
}
export class View {
  constructor(canvas, overlay) {
    this.mobile = document.body.classList.contains('mobile')
    this.quality = 'medium'
    if (this.mobile) {
      try {
        const saved = localStorage.getItem(qualityKey)
        if (Object.hasOwn(profiles, saved)) this.quality = saved
      } catch {}
    }
    this.scene = new T.Scene()
    this.scene.background = new T.Color(0x96c5bc)
    this.renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    })
    this.renderer.shadowMap.type = T.PCFSoftShadowMap
    this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 145)
    this.overlay = overlay
    this.g = overlay.getContext('2d')
    const sky = new T.HemisphereLight(0xfff5e5, 0xb3badb, 1.85)
    this.sun = new T.DirectionalLight(0xffebc5, 2.12)
    Object.assign(this.sun.shadow.camera, { left: -27, right: 27, top: 27, bottom: -27, near: 1, far: 115 })
    this.sun.shadow.bias = -0.00024
    this.sun.shadow.normalBias = 0.036
    this.scene.add(sky, this.sun, this.sun.target)
    this.world = buildWorld(this.scene, this.mobile)
    this.entities = new Map()
    this.seal = createSpirit('seal')
    this.garden = createSpirit('garden')
    this.garden.root.position.set(-30, 0, 21)
    this.scene.add(this.garden.root, this.seal.root)
    this.configureShadows()
    if (this.mobile) {
      // The terrain and buildings never move. Update only visible actors and
      // lights below, instead of walking all animated joints on every frame.
      this.scene.updateMatrixWorld(true)
      this.scene.matrixWorldAutoUpdate = false
      this.footprint = new T.Matrix4()
    }
    this.t = 0
    this.cx = -31
    this.cz = 14
    this.zoom = 1
    this.classic = true
    this.fx = []
    this.hits = []
    this.title = true
    this.resize()
    this.contextLost = false
    canvas.addEventListener('webglcontextlost', () => {
      this.contextLost = true
      // Detach Three's disposal callbacks while they still refer to the old
      // context. Typed arrays and canvas textures survive for the next draw.
      this.sun.shadow.dispose()
      this.sun.shadow.map = null
      this.scene.traverse((node) => {
        if (node.isInstancedMesh) node.dispose()
        node.geometry?.dispose()
        node.material?.map?.dispose()
        node.material?.dispose()
      })
    })
    canvas.addEventListener('webglcontextrestored', () => {
      // Three restores GL first. Rebuild the cached shadow target and redraw
      // even when a pause screen has stopped the normal animation loop.
      this.contextLost = false
      this.configureShadows()
      this.resize()
      if (this.game) this.draw(0, this.title)
    })
  }
  configureShadows() {
    const size = this.mobile ? profiles[this.quality].shadow : 2048
    const shadow = this.sun.shadow
    shadow.map?.dispose()
    shadow.map = null
    this.renderer.shadowMap.enabled = this.sun.castShadow = size > 0
    shadow.mapSize.setScalar(size)
    shadow.autoUpdate = !this.mobile || this.quality === 'high'
    shadow.needsUpdate = size > 0
  }
  setQuality(value) {
    if (!this.mobile || !Object.hasOwn(profiles, value) || value === this.quality) return
    this.quality = value
    try {
      localStorage.setItem(qualityKey, value)
    } catch {}
    if (this.contextLost) return
    this.configureShadows()
    this.resize()
    if (this.game) this.draw(0, this.title)
  }
  resize() {
    if (this.contextLost || !innerWidth || !innerHeight) return
    const w = (this.w = innerWidth),
      ht = (this.ht = innerHeight)
    const profile = this.mobile ? profiles[this.quality] : { dpr: 1.65, pixels: 2800000 }
    const ratio = Math.min(devicePixelRatio, profile.dpr, Math.sqrt(profile.pixels / w / ht))
    this.renderer.setDrawingBufferSize(w, ht, ratio)
    // Canvas labels need a finer grid than the 3D pass on small screens.
    const d = this.mobile
      ? Math.min(devicePixelRatio, this.quality === 'low' ? 1.5 : 2, Math.sqrt(2100000 / w / ht))
      : Math.min(devicePixelRatio, 1.65)
    this.overlay.width = Math.round(w * d)
    this.overlay.height = Math.round(ht * d)
    this.g.setTransform(d, 0, 0, d, 0, 0)
  }
  attach(game) {
    const mats = new Set()
    for (const m of this.entities.values()) {
      this.scene.remove(m.root)
      m.root.traverse((node) => {
        if (node.isInstancedMesh) node.dispose()
        if (!node.isMesh && !node.isSprite) return
        mats.add(node.material)
        if (m.prop && !node.isInstancedMesh && !node.isSprite) node.geometry.dispose()
      })
    }
    for (const mat of mats) mat.dispose()
    this.entities.clear()
    this.fx = []
    this.game = game
    for (const n of [game.p, ...game.npcs, ...game.walkers, ...game.points, ...game.enemies]) {
      const model = h[n.kind]
        ? createActor(n.kind, n.variant)
        : n.kind === 'lantern'
          ? createSpirit('lantern')
          : n.kind === 'cart'
            ? { root: new T.Group() }
            : object(n.kind)
      model.prop = !h[n.kind]
      if (n.id === 'reed') model.root.scale.setScalar(0.76)
      this.scene.add(model.root)
      this.entities.set(n, model)
    }
    if (this.mobile && (!this.contacts || this.contacts.instanceMatrix.count < this.entities.size)) {
      if (this.contacts) {
        this.scene.remove(this.contacts)
        this.contacts.geometry.dispose()
        this.contacts.dispose()
      }
      const plane = new T.PlaneGeometry().rotateX(-PI / 2)
      this.contacts = new T.InstancedMesh(plane, this.world.shade, this.entities.size)
      this.contacts.frustumCulled = false
      this.contacts.instanceMatrix.setUsage(T.DynamicDrawUsage)
      this.scene.add(this.contacts)
    }
  }
  portrait(job, kind = 'hero', elite = false) {
    // Use the in-game model, lights and equipment palette, without replacing
    // the paused world in the on-screen framebuffer.
    this.portraits ??= new Map()
    if (this.portraits.has(job)) return this.portraits.get(job)
    const size = 304,
      canvas = document.createElement('canvas')
    canvas.width = canvas.height = size
    const target = new T.WebGLRenderTarget(size, size, { samples: 4 })
    target.texture.colorSpace = T.SRGBColorSpace
    const scene = new T.Scene(),
      light = new T.DirectionalLight(0xffeed1, 2.3)
    light.position.set(-3, 6, 4)
    const hero = createActor(kind)
    hero.update(1, 0.016, { job, gear: 1, elite })
    hero.root.rotation.y = -0.31
    const h = job === 'baby' ? 1.32 : 1.72
    const cam = new T.OrthographicCamera(-h, h, h, -h, 0.1, 30)
    cam.position.set(0, 3.25, 8)
    cam.lookAt(0, h * 0.87, 0)
    if (kind !== 'hero') {
      hero.root.rotation.y = -0.62
      const bounds = new T.Box3().setFromObject(hero.root, true),
        size = bounds.getSize(new T.Vector3())
      const center = bounds.getCenter(new T.Vector3())
      const extent = Math.max(size.x, size.y + size.z * 0.2) * 0.57
      Object.assign(cam, { left: -extent, right: extent, top: extent, bottom: -extent })
      cam.position.copy(center).add(new T.Vector3(0, 2, 10))
      cam.lookAt(center)
      cam.updateProjectionMatrix()
    }
    scene.add(hero.root, new T.HemisphereLight(0xfff7ed, 0xbacbcc, 2.05), light)
    const r = this.renderer,
      prior = r.getRenderTarget(),
      alpha = r.getClearAlpha()
    const pixels = new Uint8Array(size * size * 4)
    r.setRenderTarget(target)
    r.setClearAlpha(0)
    r.render(scene, cam)
    r.readRenderTargetPixels(target, 0, 0, size, size, pixels)
    r.setRenderTarget(prior)
    r.setClearAlpha(alpha)
    target.dispose()
    const materials = new Set()
    hero.root.traverse((n) => {
      if (n.isMesh) materials.add(n.material)
    })
    for (const m of materials) m.dispose()
    const c = canvas.getContext('2d'),
      image = c.createImageData(size, size)
    for (let y = 0; y < size; y++)
      image.data.set(pixels.subarray(y * size * 4, (y + 1) * size * 4), (size - 1 - y) * size * 4)
    c.putImageData(image, 0, 0)
    const url = canvas.toDataURL()
    this.portraits.set(job, url)
    return url
  }
  project(p, y = 0) {
    return [
      this.w / 2 + (p.x - this.cx) * this.unit,
      this.ht / 2 + ((p.z - this.cz) * yRatio - y * zRatio) * this.unit,
    ]
  }
  ground(x, y) {
    return pt(this.cx + (x - this.w / 2) / this.unit, this.cz + (y - this.ht / 2) / this.unit / yRatio)
  }
  pick(x, y) {
    let best = null,
      score = Infinity
    for (const [n, a, b, r] of this.hits) {
      const d = Math.hypot(x - a, y - b)
      if (d < r && d < score) {
        score = d
        best = n
      }
    }
    return best
  }
  effect(type, data) {
    if (type === 'float' && data.player && !data.text.includes('+') && !data.text.startsWith('−')) {
      this.fx = this.fx.filter(
        (f) => !(f.type === 'float' && f.player && f.color === data.color && f.text === data.text),
      )
    }
    if (type === 'float' && /^\d+$/.test(data.text)) {
      const previous = this.fx.find(
        (f) => f.type === 'float' && f.enemy === data.enemy && f.age < 0.16 && /^\d+$/.test(f.text),
      )
      if (previous) {
        previous.text = String(+previous.text + Number(data.text))
        return
      }
    }
    this.fx.push({
      ...data,
      type,
      age: 0,
      time: data.time || (this.game?.training?.damage ? 0.73 : 0.94),
      seed: Math.random(),
    })
  }
  draw(dt, title) {
    if (this.contextLost) return
    const game = this.game,
      p = game.p
    this.t += dt
    const t = this.t,
      w = this.w,
      ht = this.ht
    // On phones frame the player's body in the clear strip between the HUD
    // and thumb controls. Pinch, picking and labels all use the same camera.
    const width = title
      ? Math.max(23, (20 * w) / ht) * 1.07
      : this.mobile
        ? clamp(13.5 + ht / 72, 17, 27) * w / ht * this.zoom * (this.classic ? 1 : 0.735)
        : clamp((21 * w) / ht, 26, 45) * this.zoom * (this.classic ? 1.43 : 1)
    const height = (width * ht) / w
    this.unit = w / width
    const offset = this.mobile ? -height * 0.05 / yRatio : this.classic ? 1.85 * this.zoom : 0
    const focusX = title ? -31 + 0.8 * Math.sin(t * 0.11) : p.x,
      focusZ = title ? 13.5 + 0.6 * Math.sin(t * 0.19) : p.z + offset
    const smooth = 1 - Math.exp(-dt * (this.mobile ? 17 : 11))
    const snap = dist(p, { x: this.cx, z: this.cz }) > (this.mobile ? 7 : 24) || (!title && this.title)
    this.title = title
    this.cx += (focusX - this.cx) * (snap ? 1 : smooth)
    this.cz += (focusZ - this.cz) * (snap ? 1 : smooth)
    const shake = game.flash * Math.sin(t * 91) * 0.17
    this.cx += shake
    const cam = this.cam
    Object.assign(cam, { left: -width / 2, right: width / 2, top: height / 2, bottom: -height / 2 })
    cam.position.set(this.cx, 48, this.cz + 38)
    cam.lookAt(this.cx, 0, this.cz)
    cam.updateProjectionMatrix()
    const shadow = this.sun.shadow,
      center = this.sun.target.position
    if (!this.mobile || shadow.needsUpdate || Math.abs(this.cx - center.x) > 3 || Math.abs(this.cz - center.z) > 3) {
      center.set(Math.round(this.cx), 0, Math.round(this.cz))
      this.sun.position.set(center.x - 22, 36, center.z + 15)
      if (this.mobile) {
        this.sun.updateMatrixWorld()
        this.sun.target.updateMatrixWorld()
        shadow.needsUpdate = this.sun.castShadow
      }
    }
    this.world.update(t, dt, p)
    this.seal.root.visible = !!game.seal
    if (game.seal) {
      this.seal.root.position.set(game.seal.x, 0.1, game.seal.z)
      this.seal.update(t, dt, game.seal)
    }
    this.garden.root.visible = p.house
    if (p.house) this.garden.update(t, dt, p)
    if (this.mobile) {
      if (game.seal) this.seal.root.updateMatrixWorld()
      if (p.house) this.garden.root.updateMatrixWorld()
      this.contacts.visible = this.quality !== 'high'
      this.contacts.count = 0
    }
    this.hits = []
    for (const [n, m] of this.entities) {
      const a = m.root
      if (!n.dead) m.fall = 0
      else m.fall = (m.fall ?? 1) + dt
      a.visible =
        m.fall < 0.32 &&
        !(n.home && !n.boss && game.dormant(n)) &&
        Math.abs(n.x - this.cx) < width / 2 + 3 &&
        Math.abs(n.z - this.cz) < height / 2 / yRatio + 6 &&
        game.visible(n)
      if (!a.visible) continue
      a.position.set(n.x, Math.abs(n.x + 10) < 3 ? 0.23 : 0, n.z)
      if (this.mobile && n === p) a.scale.setScalar(p.job === 'baby' ? 1.12 : 1)
      if (n.home) a.scale.setScalar(n.boss ? 1 : n.elite ? 1.35 : this.classic ? 0.78 : 1)
      if (h[n.kind]) {
        const d = n.angle - a.rotation.y
        a.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 19)
        n.classic = this.classic
        n.gear = n === p ? p.staff : 0
        m.update(t, dt, n)
      }
      if (n.kind === 'lantern') m.update(t, dt, { lit: game.lit(n) })
      if (this.mobile) {
        a.updateMatrixWorld()
        if (this.contacts.visible && h[n.kind]) {
          const r = n.boss ? 4.2 : n.elite ? 2.6 : 1.62 * a.scale.y
          this.footprint.makeScale(r, 1, r * 0.8).setPosition(n.x, a.position.y + 0.025, n.z)
          this.contacts.setMatrixAt(this.contacts.count++, this.footprint)
        }
      }
      if (n !== p && !n.dead && !game.lit(n)) {
        const tall = (h[n.kind] || (n.kind === 'lantern' ? 2.6 : 1.3)) * a.scale.y
        this.hits.push([
          n,
          ...this.project(n, tall * 0.51),
          Math.max(this.mobile ? 22 : 19, this.unit * (n.boss ? 1.76 : n.elite ? 1.2 : 0.8)),
        ])
      }
    }
    if (this.contacts?.visible) this.contacts.instanceMatrix.needsUpdate = true
    if (this.mobile && this.quality === 'medium' && shadow.needsUpdate) {
      // Cache static scenery only. Moving actors share one contact-shadow draw
      // instead of leaving stale silhouettes between shadow map updates.
      const casters = []
      const skip = (node) => {
        if (node.castShadow) {
          node.castShadow = false
          casters.push(node)
        }
      }
      for (const m of this.entities.values()) m.root.traverseVisible(skip)
      this.seal.root.traverseVisible(skip)
      this.garden.root.traverseVisible(skip)
      try {
        this.renderer.render(this.scene, cam)
      } finally {
        for (const mesh of casters) mesh.castShadow = true
      }
    } else this.renderer.render(this.scene, cam)
    const g = this.g
    g.clearRect(0, 0, w, ht)
    this.motes(t)
    if (title) return
    this.overlayWorld(t, dt)
  }
  motes(t) {
    const g = this.g
    const petals = this.game.zone === 'woods' || this.game.zone === 'field'
    const snow = this.game.zone === 'lake'
    for (const chimney of this.world.chimneys) {
      const [sx, sy] = this.project(chimney, chimney.y)
      if (sx > -120 && sx < this.w && sy > 0 && sy < this.ht + 120) {
        g.save()
        for (let i = 0; i < 17; i++) {
          const k = (t * 0.38 + Math.abs(chimney.x) + i / 17) % 1,
            r = this.unit * (0.12 + 0.74 * k),
            x = sx + (k * k * 2.3 + Math.sin(t * 3 + i * 5) * k * 0.2) * this.unit,
            y = sy - 2.95 * k * this.unit
          const plume = g.createRadialGradient(x, y, 0, x, y, r)
          plume.addColorStop(0, 'rgba(248,246,229,' + 0.49 * (1 - k) + ')')
          plume.addColorStop(1, 'rgba(247,244,229,0)')
          g.fillStyle = plume
          g.fillRect(x - r, y - r, r * 2, r * 2)
        }
        g.restore()
      }
    }
    for (let i = 0; i < (snow ? 165 : petals ? 68 : 30); i++) {
      const x = (this.w * ((i * 0.618) % 1) + t * 5 + 15 * Math.sin(t + i)) % this.w
      const y = (this.ht * ((i * 0.3924) % 1) + t * (snow ? 33 + (i % 30) : 2 + (i % 5))) % this.ht
      g.fillStyle =
        (snow ? 'rgba(255,255,255,' : petals ? 'rgba(255,195,197,' : 'rgba(255,249,182,') +
        (0.37 + 0.32 * Math.sin(i * 45 + t * 1.2)) +
        ')'
      g.beginPath()
      g.ellipse(x, y, petals ? 2.75 : 1.75, 1.25, i + t, 0, PI * 2)
      g.fill()
    }
  }
  overlayWorld(t, dt) {
    const game = this.game,
      g = this.g,
      p = game.p,
      u = this.unit
    const ellipse = (x, y, r, c, l = 2, fill = '') => {
      g.beginPath()
      g.ellipse(x, y, r, r * yRatio, 0, 0, PI * 2)
      if (fill) {
        g.fillStyle = fill
        g.fill()
      }
      g.strokeStyle = c
      g.lineWidth = l
      g.stroke()
    }
    const label = (str, x, y, color, size = 13) => {
      if (this.classic) size = Math.max(11, size - 2)
      g.font = '600 ' + size + 'px system-ui, sans-serif'
      g.textAlign = 'center'
      g.lineJoin = 'round'
      g.lineWidth = this.classic ? 2.9 : 3.6
      g.strokeStyle = 'rgba(18,28,29,.82)'
      g.strokeText(str, x, y)
      g.fillStyle = color
      g.fillText(str, x, y)
    }
    const spark = (x, y, r, c) => {
      g.save()
      g.translate(x, y)
      g.fillStyle = c
      g.shadowColor = c
      g.shadowBlur = r * 0.7
      g.beginPath()
      g.moveTo(0, -r)
      g.lineTo(r * 0.2, -r * 0.24)
      g.lineTo(0.74 * r, 0)
      g.lineTo(r * 0.2, r * 0.24)
      g.lineTo(0, r)
      g.lineTo(-r * 0.2, r * 0.24)
      g.lineTo(-0.74 * r, 0)
      g.lineTo(-r * 0.2, -r * 0.24)
      g.fill()
      g.restore()
    }
    if (this.classic) {
      const [x, y] = this.project(p)
      // On phones the name would sit directly across a nearby enemy's health bar.
      if (!this.mobile || (!game.combat && !game.focus)) label(p.name, x, y + 14, '#dcf6ff', 14)
      if (game.combat) {
        g.fillStyle = '#221618'
        g.fillRect(x - 16, y - u * 1.77 - 4, 32, 5)
        g.fillStyle = '#ff5037'
        g.fillRect(x - 15, y - u * 1.77 - 3, (30 * p.hp) / maxHP(p), 3)
      }
    }
    if (game.path.length) {
      let last = p
      g.fillStyle = '#fff7b4'
      for (const q of game.path) {
        const n = dist(last, q)
        for (let i = (t * 2) % 1; i < n; i += 1) {
          const [x, y] = this.project({
            x: last.x + ((q.x - last.x) * i) / n,
            z: last.z + ((q.z - last.z) * i) / n,
          })
          g.beginPath()
          g.arc(x, y, 2.4, 0, PI * 2)
          g.fill()
        }
        last = q
      }
      if (!game.focus) ellipse(...this.project(last), u * 0.39, '#ffebb4')
    }
    for (const n of game.zones) {
      const [x, y] = this.project(n)
      ellipse(x, y, u * n.r, '#ee3311', 1, '#ff321236')
      ellipse(x, y, u * n.r * (1 - n.left / n.total), '#ff6542', 2, '#ef2a1540')
    }
    const [heroX, heroY] = this.project(p)
    if (game.dashTime > 0) {
      // Trace the actual displacement. A wall can shorten or deflect a dash.
      const [x, y] = this.project(game.dashOrigin)
      const trail = g.createLinearGradient(x, y, heroX, heroY)
      trail.addColorStop(0, '#69eaff00')
      trail.addColorStop(1, '#e0ffff')
      g.strokeStyle = trail
      for (const k of [-1, 0, 1]) {
        const dx = Math.cos(game.dashAngle) * u * 0.44 * k
        const dy = -Math.sin(game.dashAngle) * u * 0.44 * yRatio * k
        g.beginPath()
        g.moveTo(x + dx, y + dy)
        g.lineTo(heroX + dx, heroY + dy)
        g.lineWidth = k ? 1.6 : 3.4
        g.stroke()
      }
    }
    const aboveHero = heroY - (p.job === 'baby' ? 1.9 : 2.35) * u - 9
    for (const [n] of this.hits) {
      const tall = (h[n.kind] || 1.6) * this.entities.get(n).root.scale.y
      const [x, labelY] = this.project(n, tall + 0.42)
      const d = dist(n, p)
      // A passer-by can walk directly across the player. Keep their name
      // clear of the character even at the narrowest landscape size.
      const nearHero = this.mobile && Math.abs(x - heroX) < 39 + u * 0.56 && labelY < heroY + 20
      const y = nearHero && n.kind === 'villager' ? Math.min(labelY, aboveHero) : labelY
      if (n.kind === 'lantern' || n.kind === 'cart') {
        label(n.name, x, y - 21, '#ffe29a', 14)
        spark(x, y - 9 + Math.sin(t * 3) * 4, 8, '#ffe498')
      } else if (n.home) {
        if (n.ice > p.time || n.slow > p.time || n.root > p.time || n.mark > p.time) {
          const tint =
            n.ice > p.time ? '#9aeaff' : n.root > p.time ? '#9df07d' : n.mark > p.time ? '#ffb357' : '#e7aaff'
          ellipse(...this.project(n), u * (n.boss ? 2 : 1.15), tint, 2.4, tint + '35')
        }
        if (n.boss && game.bossActive) continue
        const locked = game.focus === n
        if (locked || n.aggro || game.target === n || n.elite || this.hover === n || d < (this.classic ? 4 : 6.5)) {
          const name = n.boss && !p.bell ? '守岭兽 · 封印中' : locked && game.path.length ? '追击中' : n.name
          label(name, x, y - 6, locked || n.elite ? '#ffe194' : '#fff1dc')
          const r = n.elite ? 31 : this.classic ? 14 : 23
          g.fillStyle = '#271925da'
          g.fillRect(x - r - 1, y - 1, 2 * r + 2, 6)
          g.fillStyle = '#ff7053'
          g.fillRect(x - r, y, (2 * r * n.hp) / n.max, 4)
        }
      } else if (n.kind === 'villager' || n.kind === 'home' || n.kind === 'fishing') {
        const ally = n.id === p.companion
        if (!n.walker || d < 3 || ally || this.hover === n)
          label(
            ally ? '同行 · ' + n.name.slice(-2) : n.name,
            x,
            y,
            ally ? '#b6f7ff' : n.walker ? '#d7ffe2' : '#fff0b4',
          )
        if (n.id === 'elder' && [3, 5].includes(chapter(p)))
          label('!', x, y - 24 + 4 * Math.sin(t * 3), '#ffc74c', 23)
      } else {
        spark(
          x,
          y + 4 * Math.sin(t * 2 + n.x),
          this.classic ? 3 + Math.sin(t * 3 + n.z) : 6 + 3 * Math.sin(t * 3 + n.z),
          n.kind === 'ore' ? '#a6ffff' : '#fff2a6',
        )
        if (this.hover === n || d < 3) label(n.name, x, y - 14, '#fef9ce')
      }
    }
    if (game.seal) {
      const [x, y] = this.project(game.seal)
      const r = game.seal.radius * u
      ellipse(x, y, r, '#fff4bd', 3, '#ffea4d48')
      ellipse(x, y, r * game.seal.charge / game.seal.hold, '#fffcdc', 2, '#fffbac55')
      const [a, b] = this.project(game.boss, 1.6)
      ellipse(a, b, u * 2.55, '#8befff', 3, '#54f6ff42')
    }
    for (const s of game.shots) {
      const [x, y] = this.project(s, 1.05)
      const c = '#' + s.color.toString(16).padStart(6, '0')
      g.save()
      if (this.classic) {
        for (let i = 1; i <= 6; i++) {
          const a = u * i * 0.24
          g.fillStyle = c
          g.globalAlpha = 0.78 - i * 0.11
          g.beginPath()
          g.arc(
            x - a * Math.sin(s.angle) + Math.sin(i + t * 30) * 1.4,
            y - a * Math.cos(s.angle) * yRatio,
            3.65 - i * 0.38,
            0,
            PI * 2,
          )
          g.fill()
        }
        g.globalAlpha = 1
      }
      g.shadowColor = c
      g.shadowBlur = 13
      g.strokeStyle = c
      g.lineWidth = 4
      g.lineCap = 'round'
      g.beginPath()
      g.moveTo(x, y)
      g.lineTo(x - Math.sin(s.angle) * u * 0.57, y - Math.cos(s.angle) * u * 0.57 * yRatio)
      g.stroke()
      g.fillStyle = '#fffad8'
      g.beginPath()
      g.arc(x, y, Math.max(4, u * 0.13), 0, PI * 2)
      g.fill()
      g.restore()
    }
    for (const d of game.drops) spark(...this.project(d, 1 + Math.sin(d.age * 6) * 0.29), 10, '#ffe18c')
    const [px, py] = this.project(p, p.job === 'baby' ? 2.4 : 3.35)
    if (!game.combat) spark(px, py + Math.sin(t * 3) * 2 - (this.mobile ? 7 : 0), 7, '#fff0a6')
    if (p.ward > 0) ellipse(...this.project(p, 0.4), u * 1.22, '#99e8ffbc', 2, '#84ddff25')
    if (game.shield <= 0 && p.charm === 3) ellipse(...this.project(p, 1), u, '#abfeff94')
    // Put simultaneous damage, healing and loot on distinct lines. Keep each
    // lift for the remaining lifetime of the label so it never drops back down.
    const occupied = []
    this.fx = this.fx.filter((f) => {
      f.age += dt
      const a = f.age / f.time
      if (a > 1) return false
      g.globalAlpha = Math.min(1, (1 - a) * 3)
      if (f.type === 'spell') {
        const [x, y] = this.project(f, 0.36)
        drawSpell(g, {
          type: f.style,
          x,
          y,
          r: u * f.radius,
          progress: a,
          angle: f.angle,
          color: f.color,
          seed: f.seed,
        })
      } else if (f.type === 'float') {
        const [x, y] = this.project(f, f.boss ? 4.4 : 2.45)
        const offset = f.player ? (f.text.startsWith('−') ? -58 : 58) : 0
        const size = f.text.length > 5 ? 14 : 19
        const mid = x + offset + (f.seed - 0.5) * 9
        const half = 5 + f.text.length * size * (size === 14 ? 0.5 : 0.34)
        const baseline = y - 16 - 58 * a
        let top = baseline - (f.lift || 0)
        for (const line of occupied) {
          if (Math.abs(line.x - mid) < half + line.half && Math.abs(line.y - top) < 23) top = line.y - 23
        }
        occupied.push({ x: mid, y: top, half })
        occupied.sort((a, b) => b.y - a.y)
        f.lift = baseline - top
        label(f.text, mid, top, f.color, size)
      } else {
        const [x, y] = this.project(f),
          r = u * f.radius * (1 - (1 - a) ** 2)
        const c = '#' + f.color.toString(16).padStart(6, '0')
        ellipse(x, y, r, c, 3 * (1 - a) + 1, c + '21')
        for (let i = 0; i < 10; i++)
          spark(x + r * Math.sin(i * 0.628), y + r * yRatio * Math.cos(i * 0.628) - a * 16, 5 * (1 - a) + 1, c)
      }
      g.globalAlpha = 1
      return true
    })
    if (game.flash > 0) {
      const grad = g.createRadialGradient(this.w / 2, this.ht / 2, 0, this.w / 2, this.ht / 2, this.w * 0.6)
      grad.addColorStop(0, '#ff423500')
      grad.addColorStop(1, 'rgba(255,44,20,' + game.flash * 1.8 + ')')
      g.fillStyle = grad
      g.fillRect(0, 0, this.w, this.ht)
    }
    if (game.focus) {
      const n = game.focus
      lockOn(g, ...this.project(n), u * (n.boss ? 2.3 : n.elite ? 1.6 : 1.03), t)
    }
    if (game.seal) {
      const s = game.seal, [x, y] = this.project(s)
      groundTimer(g, x, y, u * s.radius, s.charge / s.hold, '#ffbf29', '#fffbe3')
      label(s.charge ? '站稳破盾' : '走入金阵', x, y - u * s.radius - 8, '#fff3a2', 15)
    }
    for (const n of game.zones) {
      const inside = dist(n, p) < n.r
      groundTimer(g, ...this.project(n), u * n.r, 1 - n.left / n.total,
        inside ? '#ff3021' : '#eb5032', inside ? '#fff1bd' : '#ffa36b')
    }
  }
}
