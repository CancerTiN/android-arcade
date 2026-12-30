import * as THREE from 'three'

// All sizes are full dimensions. Scatter batches are split spatially so that the
// camera and the shadow pass can independently cull distant parts of the valley.
export function createPalette(group, random, obstacles) {
  const rnd = (lo, hi) => lo + (hi - lo) * random()
  const pick = (colors) => colors[Math.floor(random() * colors.length)]
  const chimneys = []
  const playerPos = new THREE.Vector2()
  const opaque = new THREE.MeshLambertMaterial({ vertexColors: true })
  const cover = opaque.clone()
  // A small, repeating greyscale texture gives walls, old planks and tiled
  // roofs a common grain. Its seed is independent of obstacle placement.
  let seed = 3341
  const data = Uint8Array.from(
    { length: 128 * 128 },
    () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) >>> 24,
  )
  const grain = new THREE.DataTexture(data, 128, 128, THREE.RedFormat)
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping
  grain.magFilter = THREE.LinearFilter
  grain.minFilter = THREE.LinearMipmapLinearFilter
  grain.generateMipmaps = grain.needsUpdate = true
  // Dither only the small ellipse that would hide the player behind a roof or
  // canopy. No transparency sorting or re-batching when walking among trees.
  cover.onBeforeCompile = (shader) => {
    shader.uniforms.grain = { value: grain }
    shader.uniforms.traveller = { value: playerPos }
    shader.vertexShader =
      'varying vec3 spot;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
      spot = (modelMatrix * instanceMatrix * vec4(transformed, 1.)).xyz;
      #include <project_vertex>
    `,
      )
    shader.fragmentShader =
      'varying vec3 spot; uniform vec2 traveller; uniform sampler2D grain;\n' +
      shader.fragmentShader.replace(
        '#include <clipping_planes_fragment>',
        `
        #include <clipping_planes_fragment>
        float dz = spot.z - traveller.y;
        if (dz > .36) {
          vec2 delta = vec2(spot.x - traveller.x, .784 * dz - .621 * (spot.y - 1.));
          float radius = length(delta * vec2(1., .84));
          float grid = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715))));
          if (grid < .89 * (1. - smoothstep(.9,1.65,radius))) discard;
        }
      `,
      )
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <color_fragment>',
      `
        #include <color_fragment>
        vec2 grainUV = (spot.xz+spot.y*vec2(.47,.86))*.143;
        float patina=texture2D(grain,grainUV).r*.52+texture2D(grain,grainUV*.215).r*.22;
        diffuseColor.rgb*=.60+patina;
    `,
    )
  }
  const tuft = new THREE.BufferGeometry()
  tuft.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      [
        -0.44, 0, 0, -0.17, 0, 0.03, -0.68, 0.68, 0.07, -0.18, 0, 0.05, 0.13, 0, 0.03, 0.05, 1, 0.13, 0.11, 0,
        -0.11, 0.29, 0, -0.05, 0.6, 0.73, -0.18, 0, 0, -0.4, 0.06, 0, -0.09, -0.15, 0.55, -0.61,
      ],
      3,
    ),
  )
  tuft.computeVertexNormals()
  const groundShadow = document.createElement('canvas')
  groundShadow.width = groundShadow.height = 64
  const shadowCtx = groundShadow.getContext('2d')
  const grad = shadowCtx.createRadialGradient(32, 32, 0, 32, 32, 32)
  grad.addColorStop(0, '#271a14ab')
  grad.addColorStop(0.5, '#2c201659')
  grad.addColorStop(1, '#372a2200')
  shadowCtx.fillStyle = grad
  shadowCtx.fillRect(0, 0, 64, 64)
  const shadeMap = new THREE.CanvasTexture(groundShadow)
  const shade = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: shadeMap })
  const luminous = new THREE.MeshBasicMaterial({ vertexColors: true })
  const grass = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })
  const breeze = { value: 0 }
  grass.onBeforeCompile = (shader) => {
    shader.uniforms.breeze = breeze
    shader.vertexShader =
      'uniform float breeze;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      float wave = sin(dot(instanceMatrix[3].xz, vec2(.71,.38)) - breeze * 2.2);
      transformed.x += .14 * position.y * position.y * wave;
    `,
      )
  }
  const rock = new THREE.DodecahedronGeometry(0.55)
  const geometries = {
    box: new THREE.BoxGeometry(),
    cylinder: new THREE.CylinderGeometry(0.5, 0.5, 1, 9),
    ball: new THREE.IcosahedronGeometry(0.53, 0),
    rock,
    tuft,
    lantern: new THREE.SphereGeometry(0.5, 10, 6),
    taper: new THREE.CylinderGeometry(0.31, 0.5, 1, 8),
    cone: new THREE.ConeGeometry(0.5, 1, 8),
    crystal: new THREE.OctahedronGeometry(0.5),
    shadow: new THREE.PlaneGeometry(),
  }
  for (const [type, geo] of Object.entries(geometries)) {
    if (type === 'shadow') continue
    const colors = []
    const pos = geo.getAttribute('position')
    for (let i = 0; i < pos.count; i++) {
      let t = 1
      if (type === 'ball' || type === 'rock') t = 0.86 + pos.getY(i) * 0.52 + pos.getX(i) * 0.11
      if (type === 'tuft') t = 0.58 + pos.getY(i) * 0.61
      colors.push(t, t, t)
    }
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  }
  const batches = new Map()
  const matrix = new THREE.Matrix4()
  const pos = new THREE.Vector3(),
    scale = new THREE.Vector3(),
    rot = new THREE.Quaternion()
  const euler = new THREE.Euler()
  const color = new THREE.Color()
  function piece(type, col, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0, mode = 'solid') {
    if (type === 'shadow' || type === 'tuft') mode = type
    if (mode === 'solid' && y + h * 0.5 > 0.7) mode = 'cover'
    // Small vegetation batches reduce the amount of offscreen geometry, while
    // larger batches keep entire houses and rare decorations in one draw call.
    const chunk = type === 'tuft' || type === 'rock' || type === 'ball' || type === 'taper' ? 13 : 36
    const key = [type, mode, Math.floor((x + 10) / chunk), Math.floor((z + 1) / chunk)].join(':')
    if (!batches.has(key)) batches.set(key, { type, mode, transforms: [], colors: [] })
    const b = batches.get(key)
    matrix.compose(pos.set(x, y, z), rot.setFromEuler(euler.set(rx, ry, rz, 'YXZ')), scale.set(w, h, d))
    matrix.toArray(b.transforms, b.transforms.length)
    color.set(col).toArray(b.colors, b.colors.length)
  }
  const box = (...args) => piece('box', ...args)
  const cyl = (...args) => piece('cylinder', ...args)
  const shadow = (x, z, w, d) => piece('shadow', 0xffffff, x, -0.017, z, w, d, 1, 0, -Math.PI / 2)
  const block = (x, z, r) => obstacles.push({ x, z, r })
  const glow = (x, y, z, w, h, d, col = 0xffdc80) => piece('lantern', col, x, y, z, w, h, d, 0, 0, 0, 'light')
  function bake() {
    const mats = { cover, solid: opaque, shadow: shade, light: luminous, tuft: grass }
    for (const [key, { type, mode, transforms, colors }] of batches) {
      const mesh = new THREE.InstancedMesh(geometries[type], mats[mode], colors.length / 3)
      mesh.name = key
      mesh.castShadow = mode === 'cover' || mode === 'solid'
      mesh.receiveShadow = mode !== 'shadow' && mode !== 'light'
      mesh.instanceMatrix.array.set(transforms)
      mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(colors), 3)
      mesh.computeBoundingSphere()
      group.add(mesh)
    }
    batches.clear()
  }
  return { piece, box, cyl, shadow, block, glow, bake, rnd, pick, playerPos, breeze, chimneys, shade }
}
