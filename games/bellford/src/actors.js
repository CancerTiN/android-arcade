import * as THREE from 'three'
import { fauna, eliteDetails } from './fauna.js'
import { palettes, crown, prop, uniform, jobMotion, focusHeight } from './classModels.js'

// All the meshes here are made in local space. Each moving joint gets one
// vertex-coloured mesh, even when its pattern uses a dozen different colours.
const parts = new Map()
const V = THREE.Vector3
const TAU = 2 * Math.PI
const sides = [-1, 1]
const ink = 0x281f36
const pearl = 0xfff3ce
const gold = 0xffbf46
const scarlet = 0xe73530
const turquoise = 0x4bffe0

function atelier() {
  const positions = [],
    normals = [],
    colors = [],
    indices = []
  const vertex = new V(),
    normal = new V()
  const transform = new THREE.Matrix4(),
    normalMat = new THREE.Matrix3()

  function stamp(geometry, color, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    const start = positions.length / 3
    transform.makeRotationFromEuler(new THREE.Euler(rx, ry, rz))
    transform.scale(new V(sx, sy, sz)).setPosition(x, y, z)
    normalMat.getNormalMatrix(transform)
    const rgb = new THREE.Color(color)
    const { position: p, normal: n } = geometry.attributes
    for (let i = 0; i < p.count; i++) {
      vertex.fromBufferAttribute(p, i).applyMatrix4(transform)
      normal.fromBufferAttribute(n, i).applyNormalMatrix(normalMat)
      positions.push(vertex.x, vertex.y, vertex.z)
      normals.push(normal.x, normal.y, normal.z)
      const tint = 0.92 + 0.08 * normal.y
      colors.push(rgb.r * tint, rgb.g * tint, rgb.b * tint)
    }
    if (geometry.index) {
      for (const i of geometry.index.array) indices.push(start + i)
    } else {
      for (let i = 0; i < p.count; i++) indices.push(start + i)
    }
  }

  const blob = (color, x, y, z, a, b = a, c = a, rx = 0, ry = 0, rz = 0) =>
    stamp(new THREE.SphereGeometry(1, a < 0.11 ? 7 : 12, a < 0.11 ? 5 : 8), color, x, y, z, rx, ry, rz, a, b, c)

  function trunk(color, x, y, z, top, base, height, depth = 1, rx = 0, ry = 0, rz = 0, faces = 12) {
    stamp(new THREE.CylinderGeometry(top, base, height, faces), color, x, y, z, rx, ry, rz, 1, 1, depth)
  }

  function gem(color, x, y, z, a, b = a, c = a, rx = 0, ry = 0, rz = 0) {
    stamp(new THREE.OctahedronGeometry(1), color, x, y, z, rx, ry, rz, a, b, c)
  }

  // Varying-radius sweeps for hair, branches, folds, etc. The frame follows
  // the direction of the preceding ring so a curved stroke has no seam.
  function line(color, radii, path, radial = 7) {
    const points = path.map((p) => new V(...p))
    const curve = new THREE.CatmullRomCurve3(points)
    const segments = points.length === 2 ? 1 : 2 * (points.length - 1)
    const { normals: N, binormals: B } = curve.computeFrenetFrames(segments, false)
    const vertices = [],
      triangles = []
    for (let i = 0; i <= segments; i++) {
      const t = i / segments,
        origin = curve.getPointAt(t)
      const f = t * (radii.length - 1),
        k = Math.floor(f)
      const width = THREE.MathUtils.lerp(radii[k], radii[k + 1] ?? radii[k], f - k)
      for (let j = 0; j < radial; j++) {
        const angle = (j * TAU) / radial
        const point = origin
          .clone()
          .addScaledVector(N[i], Math.cos(angle) * width)
          .addScaledVector(B[i], Math.sin(angle) * width)
        vertices.push(point.x, point.y, point.z)
        if (i) {
          const a = radial * (i - 1) + j,
            b = radial * (i - 1) + ((j + 1) % radial)
          triangles.push(a, b, a + radial, b, b + radial, a + radial)
        }
      }
    }
    const stroke = new THREE.BufferGeometry()
    stroke.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
    stroke.setIndex(triangles)
    stroke.computeVertexNormals()
    stamp(stroke, color, 0, 0, 0)
  }

  function build() {
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
    geo.setIndex(indices)
    return geo
  }
  return { blob, line, trunk, gem, stamp, build }
}

const outfits = [
  // coat, trim, hair, headband, skin
  [0x216b6c, 0xc4e996, 0x3c2c42, 0xff8771, 0xffc68f],
  [0x833e32, 0xf3a343, 0x392a2a, 0x9fa9b9, 0xc77a4e],
  [0x5b4b78, 0xe8c4a1, 0xd6e3d5, 0x8f4337, 0xe2a075],
  [0x964e66, 0xf8b196, 0x493537, 0x82cac0, 0xffc68f],
  [0x467835, 0xc8e384, 0x814433, 0xe9bc61, 0xfeb785],
  [0x5a428e, 0xe1b3ed, 0xd5c6df, 0x365078, 0xffc68f],
]

function human(part, hero, variant, job) {
  const [coat, trim, hair, accent, skin] = hero ? palettes[job] : outfits[variant]
  const baby = job === 'baby'
  const focus = hero ? focusHeight[job] : 0.727
  const elder = !hero && variant === 2
  const smith = !hero && variant === 1
  const apothecary = !hero && variant === 0
  const torso = part('coat', 0, 0.52, 0, (brush) => {
    const { blob, trunk, line, gem } = brush
    trunk(coat, 0, 0.26, 0, 0.25, 0.36, 0.61, 0.83)
    trunk(trim, 0, -0.025, 0, 0.356, 0.366, 0.043, 0.84)
    trunk(hero ? 0x253160 : coat, 0, 0.015, 0, 0.35, 0.37, 0.05, 0.86)
    blob(coat, 0, 0.48, 0, 0.35, 0.205, 0.275)
    line(
      pearl,
      [0.026],
      [
        [-0.2, 0.6, 0.15],
        [0.02, 0.38, 0.239],
        [0.16, 0.57, 0.188],
      ],
    )
    line(
      trim,
      [0.038],
      [
        [0.18, 0.56, 0.186],
        [0, 0.32, 0.249],
        [-0.132, 0.19, 0.243],
      ],
    )
    trunk(0x4a282a, 0, 0.205, 0, 0.329, 0.34, 0.1, 0.85)
    trunk(gold, 0, 0.16, 0, 0.342, 0.345, 0.015, 0.855)
    gem(gold, 0, 0.208, 0.29, 0.094, 0.076, 0.028)
    if (smith || apothecary) {
      blob(smith ? 0x482924 : pearl, 0, 0.22, 0.22, 0.25, 0.329, 0.103)
      for (const s of sides) blob(gold, s * 0.167, 0.4, 0.286, 0.026)
    }
    if (hero || variant > 3) {
      line(
        0x75422b,
        [0.044],
        [
          [-0.22, 0.59, -0.12],
          [0, 0.4, -0.246],
          [0.245, 0.202, -0.15],
        ],
      )
      blob(0x925039, 0.303, 0.196, -0.121, 0.142, 0.135, 0.107)
      blob(0xc47948, 0.303, 0.249, -0.135, 0.148, 0.103, 0.111)
      blob(gold, 0.401, 0.209, -0.053, 0.039)
    }
    if (hero) uniform(job, brush)
    trunk(accent, 0, 0.588, 0, 0.342, 0.336, 0.157, 0.98, 0.05, 0, 0.09)
    blob(accent, 0.03, 0.564, 0.255, 0.271, 0.112, 0.096, 0, 0, 0.12)
  })

  const head = part('face', 0, 1.51, 0.016, (brush) => {
    const { blob, line, trunk, gem } = brush
    blob(skin, 0, -0.02, 0.025, 0.442, 0.439, 0.435)
    blob(hair, 0, 0.077, -0.058, 0.505, 0.505, 0.483)
    for (const s of sides) {
      blob(skin, s * 0.426, -0.042, 0.048, 0.089, 0.122, 0.097)
      blob(hair, s * 0.373, 0.071, 0.176, 0.09, 0.22, 0.125, -0.18, 0, s * 0.11)
      blob(ink, s * 0.17, -0.053, 0.409, 0.049, 0.087, 0.036, 0, s * 0.38)
      blob(0xfffaff, s * 0.17 - 0.011, -0.021, 0.438, 0.016)
      blob(0xf8866c, s * 0.26, -0.141, 0.34, 0.065, 0.028, 0.022, 0, s * 0.55)
      if (smith || hero) blob(hair, s * 0.178, 0.064, 0.416, 0.072, 0.023, 0.023, 0, s * 0.32, s * 0.24)
      if (apothecary || variant === 5) blob(gold, 0.454 * s, -0.13, 0.135, 0.033, 0.078, 0.035)
    }
    line(
      0x934739,
      [0.012],
      [
        [-0.049, -0.164, 0.426],
        [0, -0.18, 0.423],
        [0.046, -0.16, 0.428],
      ],
    )
    if (elder || smith) {
      blob(hair, 0, -0.274, 0.245, 0.36, elder ? 0.279 : 0.18, 0.2)
      for (const s of sides) blob(hair, 0.12 * s, -0.17, 0.394, 0.143, 0.068, 0.053, 0.1, 0, -0.3 * s)
    }
    // The fringe sweeps across the forehead toward the left ear.
    for (let i = -1; i <= 1; i++) {
      const x = i * 0.214
      line(
        hair,
        [0.15, 0.126, 0.004],
        [
          [x + 0.09, 0.31, 0.245],
          [x, 0.215, 0.347 - 0.052 * Math.abs(i)],
          [x - 0.138, 0.056 + 0.04 * i, 0.438 - 0.091 * Math.abs(i)],
        ],
      )
    }
    if (baby || smith || variant === 5) {
      trunk(accent, 0, 0.244, -0.049, 0.472, 0.501, 0.079, 0.97, 0.022, 0, 0.075)
      gem(gold, 0.102, 0.251, 0.422, 0.06, 0.072, 0.025)
    }
    if (hero && !baby) {
      crown(job, brush)
    } else if (baby || variant === 5) {
      trunk(accent, 0.062, 0.511, -0.2, 0.139, 0.153, 0.115)
      blob(hair, 0.076, 0.616, -0.227, 0.191, 0.184, 0.194)
      line(
        hair,
        [0.106, 0.089, 0.002],
        [
          [0.022, 0.56, -0.222],
          [-0.139, 0.56, -0.378],
          [-0.192, 0.332, -0.638],
        ],
      )
      line(
        gold,
        [0.024],
        [
          [-0.264, 0.54, -0.099],
          [0.297, 0.6, -0.132],
        ],
      )
      blob(turquoise, 0.292, 0.602, -0.132, 0.061)
    } else if (apothecary || variant === 3) {
      for (const s of sides) {
        blob(hair, s * 0.406, 0.301, -0.092, 0.168, 0.179, 0.18)
        for (let j = 0; j < 5; j++) {
          blob(
            accent,
            s * (0.406 + 0.084 * Math.cos((j * TAU) / 5)),
            0.313 + 0.084 * Math.sin((j * TAU) / 5),
            0.079,
            0.063,
          )
        }
        blob(gold, s * 0.406, 0.313, 0.119, 0.052)
      }
    } else if (elder || variant === 4) {
      const straw = elder ? 0xbd7339 : 0xd89b43
      trunk(straw, 0, 0.476, -0.05, 0.04, 0.717, 0.49)
      trunk(accent, 0, 0.242, -0.05, 0.717, 0.725, 0.046)
      trunk(0xe9af59, 0, 0.218, -0.05, 0.732, 0.72, 0.021)
      trunk(accent, 0, 0.586, -0.05, 0.176, 0.288, 0.076)
      for (let i = 0; i < 12; i++) {
        const a = (i * TAU) / 12
        line(
          0xdda053,
          [0.016, 0.009],
          [
            [0.711 * Math.sin(a), 0.239, 0.711 * Math.cos(a) - 0.05],
            [0.112 * Math.sin(a), 0.666, 0.112 * Math.cos(a) - 0.05],
          ],
          4,
        )
      }
      blob(gold, 0, 0.72, -0.05, 0.09, 0.068, 0.09)
    }
  })

  const brim = ['mage', 'gardener', 'billiards', 'cards'].includes(job)
  const legs = sides.map((s) =>
    part('boot', s * 0.153, 0.529, 0, ({ blob, trunk }) => {
      blob(hero ? pearl : trim, 0, -0.113, 0, 0.135, 0.21, 0.127)
      trunk(0x462c37, 0, -0.309, 0, 0.124, 0.107, 0.245)
      trunk(0xa95634, 0, -0.265, 0, 0.129, 0.127, 0.061)
      blob(0x482e33, 0, -0.412, 0.056, 0.142, 0.122, 0.19)
      blob(ink, 0, -0.485, 0.058, 0.145, 0.055, 0.193)
    }),
  )
  const arms = sides.map((s) =>
    part('arm' + s, s * 0.305, 1.024, 0.013, ({ blob, trunk, line }) => {
      blob(coat, 0, -0.04, 0, 0.149, 0.149, 0.146)
      trunk(coat, 0, -0.163, 0, 0.148, 0.124, 0.27)
      trunk(trim, 0, -0.29, 0, 0.137, 0.139, 0.062)
      blob(hero ? 0x643440 : skin, 0, -0.39, 0.014, 0.102, 0.14, 0.102)
      if (hero) {
        trunk(gold, 0, -0.35, 0, 0.108, 0.11, 0.027)
        line(
          trim,
          [0.023],
          [
            [s * 0.116, 0.026, 0.007],
            [s * 0.148, -0.049, 0],
            [s * 0.13, -0.203, 0],
          ],
        )
      }
    }),
  )

  let scarf, staff, halo
  if (hero || variant > 3) {
    scarf = part('ribbon', 0.15, 1.138, -0.21, ({ blob, line }) => {
      blob(accent, 0, 0, 0, 0.15, 0.131, 0.134)
      line(
        accent,
        [0.123, 0.132, 0.099, 0.004],
        [
          [0, 0, 0],
          [0.22, -0.067, -0.263],
          [0.28, -0.28, -0.59],
          [0.158, -0.291, -0.926],
        ],
      )
      line(
        accent,
        [0.089, 0.094, 0.058, 0.001],
        [
          [0, 0, 0],
          [0.06, -0.189, -0.217],
          [-0.03, -0.373, -0.495],
          [0.023, -0.371, -0.651],
        ],
      )
    })
    staff = part('chime', -0.58, 0.849, 0.267, (brush) => {
      if (hero) return prop(job, brush)
      const { blob, line, trunk, stamp, gem } = brush
      trunk(0x4f2433, 0, -0.104, 0, 0.049, 0.042, 1.274)
      trunk(0xc07739, 0, 0.265, 0, 0.054, 0.044, 0.531)
      for (const h of [-0.699, 0.157, 0.511]) trunk(gold, 0, h, 0, 0.07, 0.069, 0.057)
      stamp(new THREE.TorusGeometry(0.209, 0.041, 6, 16), gold, 0, 0.727, 0)
      gem(trim, 0, 0.731, 0, 0.107, 0.17, 0.104, 0, 0.65)
      blob(gold, 0, 0.977, 0, 0.069)
      line(
        accent,
        [0.036, 0.045, 0.004],
        [
          [0.19, 0.686, 0],
          [0.252, 0.524, 0],
          [0.208, 0.385, 0.042],
        ],
      )
    })
    halo = part(
      'halo',
      0,
      focus,
      0,
      ({ gem, stamp }) => {
        stamp(new THREE.TorusGeometry(0.282, 0.014, 5, 16), turquoise, 0, 0, 0)
        for (const s of sides) gem(gold, s * 0.292, 0, 0, 0.086, 0.067, 0.037)
      },
      staff,
    )
  }
  // Upgrades attach to the same joints as the underlying clothing and chime.
  // The base rig stays untouched when a save reloads or the smith upgrades it.
  const adornments = []
  if (hero) {
    for (let i = 0; i < 2; i++) {
      const s = sides[i]
      adornments.push([
        1,
        part(
          'pauldron' + s,
          0,
          0,
          0,
          ({ blob, trunk }) => {
            blob(gold, s * 0.025, -0.051, 0, 0.166, 0.161, 0.164)
            blob(0x233d77, s * 0.031, -0.031, 0, 0.161, 0.149, 0.162)
            trunk(gold, s * 0.021, -0.096, 0, 0.166, 0.15, 0.041)
          },
          arms[i],
        ),
      ])
      adornments.push([
        3,
        part(
          'plume' + s,
          0,
          0,
          0,
          ({ gem }) => {
            gem(gold, s * 0.17, 0.011, 0, 0.087, 0.177, 0.143, 0, 0, -s * 0.33)
            gem(turquoise, s * 0.207, 0.018, 0, 0.065, 0.113, 0.102, 0, 0, -s * 0.33)
          },
          arms[i],
        ),
      ])
    }
    adornments.push([
      2,
      part(
        'hem',
        0,
        0,
        0,
        ({ trunk, gem }) => {
          trunk(gold, 0, 0.042, 0, 0.358, 0.37, 0.044, 0.886)
          for (const s of sides) gem(gold, 0, 0.133, s * 0.3, 0.094, 0.145, 0.033)
        },
        torso,
      ),
    ])
    adornments.push([
      4,
      part(
        'crest',
        0,
        0,
        0,
        ({ line, gem }) => {
          for (const s of sides) {
            line(
              gold,
              [0.033],
              [
                [0, 0.147, s * 0.319],
                [-0.096, 0.1, s * 0.315],
                [-0.282, 0.121, s * 0.191],
              ],
            )
            line(
              gold,
              [0.033],
              [
                [0, 0.147, s * 0.319],
                [0.096, 0.1, s * 0.315],
                [0.282, 0.121, s * 0.191],
              ],
            )
            gem(turquoise, 0, 0.147, s * 0.324, 0.057, 0.095, 0.023)
          }
        },
        torso,
      ),
    ])
  }
  const sparks =
    hero &&
    part(
      'constellation',
      0,
      focus,
      0,
      ({ gem }) => {
        for (const s of sides) {
          gem(gold, s * 0.395, 0, 0, 0.081, 0.102, 0.066)
          gem(turquoise, 0, s * 0.395, 0, 0.055, 0.081, 0.055)
        }
      },
      staff,
    )
  const fringe =
    hero &&
    part(
      'tassels',
      0,
      focus,
      0,
      ({ line, blob }) => {
        for (const s of sides) {
          line(
            gold,
            [0.031],
            [
              [0.18 * s, 0.069, 0],
              [0.313 * s, 0.18, 0],
              [0.327 * s, 0.274, 0],
            ],
          )
          blob(gold, 0.313 * s, 0.142, 0, 0.037)
          line(
            scarlet,
            [0.033, 0.059, 0.001],
            [
              [0.313 * s, 0.152, 0],
              [0.346 * s, -0.12, -0.03],
              [0.42 * s, -0.38, -0.15],
            ],
          )
        }
      },
      staff,
    )
  let proportions
  function fit(classic) {
    if (proportions === classic) return
    proportions = classic
    torso.position.y = classic ? 0.665 : 0.52
    torso.scale.set(classic ? 0.84 : 1, classic ? 1.17 : 1, classic ? 0.86 : 1)
    head.position.y = classic ? 1.626 : 1.51
    head.scale.setScalar((baby ? 1.105 : 1) * (classic ? 0.71 : 1))
    if (scarf) scarf.position.y = classic ? 1.357 : 1.138
    for (let i = 0; i < 2; i++) {
      arms[i].position.set(sides[i] * (classic ? 0.26 : 0.305), classic ? 1.252 : 1.024, 0.013)
      arms[i].scale.set(classic ? 0.84 : 1, classic ? 1.14 : 1, classic ? 0.84 : 1)
      legs[i].position.set(sides[i] * (classic ? 0.132 : 0.153), classic ? 0.667 : 0.529, 0)
      legs[i].scale.set(classic ? 0.85 : 1, classic ? 1.25 : 1, classic ? 0.85 : 1)
    }
  }
  const perform = hero && jobMotion(job, part, torso, arms, staff)
  return (motion) => {
    const { t, step, run, swing, lift, recoil, gear, coatLevel } = motion
    fit(motion.classic)
    torso.rotation.y = -0.35 * swing + 0.105 * step
    head.rotation.set(
      (brim ? -0.468 : -0.32) + 0.05 * run + 0.06 * recoil,
      0.055 * Math.cos(t * 1.7) - 0.22 * swing,
      -0.035 * step,
    )
    for (let i = 0; i < 2; i++) {
      legs[i].rotation.x = sides[i] * 0.79 * step
      const holding = i === 0 && staff
      arms[i].rotation.set(
        holding ? -0.715 - 1.19 * swing + 0.094 * step : -sides[i] * 0.63 * step - 0.15 - lift * 0.63,
        0,
        sides[i] * (holding ? 0.603 : 0.215 + 0.074 * Math.sin(t * 3) + 0.22 * lift),
      )
    }
    if (scarf) {
      scarf.rotation.set(0.08 * Math.sin(7 * t) + 0.45 * run, 0.17 * Math.sin(6 * t), 0)
      staff.rotation.set(0.13 + 0.81 * swing - 0.5 * lift + 0.073 * step, -0.24, 0.162 + 0.141 * swing)
      if (hero) perform(motion)
      if (!hero || motion.classic) {
        // Taller sleeves move the hand and its carried prop together.
        const hand = arms[0]
        staff.position
          .set(0, -0.4, 0.026)
          .multiply(hand.scale)
          .applyQuaternion(hand.quaternion)
          .add(hand.position)
      }
      halo.visible = gear >= 1 || lift > 0.2
      halo.rotation.y = t * 2
      if (hero) {
        for (const [level, node] of adornments) node.visible = coatLevel >= level
        fringe.visible = gear >= 2
        sparks.visible = gear >= 3
        sparks.rotation.z = t * 1.61
        const ornament = baby || job === 'warrior' ? 0.68 : job === 'mage' || job === 'gunner' ? 1 : 0.81
        sparks.scale.setScalar(ornament * (gear >= 4 ? 1.27 : 0.89))
        halo.scale.set(ornament * (gear >= 4 ? 1.29 : 1), ornament, ornament)
        fringe.scale.setScalar(ornament)
      }
    }
  }
}

function eyes({ blob }, x, y, z, r, tint = ink, slant = 0) {
  for (const s of sides) {
    blob(tint, s * x, y, z, r, r * 1.41, r * 0.65, -0.25, s * 0.21, s * slant)
    blob(0xffffff, s * x - r * 0.24, y + r * 0.5, z + r * 0.49, 0.31 * r)
  }
}

function slime(part) {
  const jelly = part('jelly', 0, 0, 0, (brush) => {
    const { blob, line } = brush
    blob(0x1e96b5, 0, 0.337, 0, 0.655, 0.348, 0.555)
    blob(0x31d3df, 0, 0.512, 0, 0.624, 0.578, 0.535)
    line(
      0x26d5e4,
      [0.176, 0.098, 0.003],
      [
        [0, 0.876, 0],
        [0.106, 1.214, -0.037],
        [0.317, 1.357, -0.163],
      ],
    )
    blob(0xc5fdff, -0.227, 0.963, 0.212, 0.145, 0.061, 0.092, 0.288, 0, 0.522)
    blob(0xa1f3fe, -0.406, 0.807, 0.249, 0.049)
    eyes(brush, 0.211, 0.701, 0.472, 0.068)
    line(
      ink,
      [0.018],
      [
        [-0.055, 0.596, 0.529],
        [0, 0.566, 0.533],
        [0.055, 0.596, 0.529],
      ],
    )
    for (const s of sides) blob(0xfa9580, s * 0.337, 0.562, 0.448, 0.081, 0.05, 0.031, 0, s * 0.33)
  })
  return ({ t, step, run, swing, recoil }) => {
    const k = 0.043 * Math.sin(4 * t) + 0.124 * step + 0.18 * swing - 0.18 * recoil
    jelly.scale.set(1 - k * 0.66, 1 + k, 1 - k * 0.66)
    jelly.position.y = run * Math.max(0, step) * 0.28
  }
}

const animals = { slime, golem, moth, wisp, boar: beast, fox: beast, guardian: beast }
let nextPhase = 0

/** Times in seconds. The caller controls root's transform and visibility. */
export function createActor(kind, variant = 0) {
  const root = new THREE.Group()
  const pose = new THREE.Group()
  root.add(pose)
  const material = new THREE.MeshLambertMaterial({ vertexColors: true })
  // Keep the hero in front of nearby canopies and large beasts. Bias depth only
  // in the colour pass so the projected footprint and cast shadows stay put.
  if (kind === 'hero')
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace(
        '#include <project_vertex>',
        '#include <project_vertex>\n gl_Position.z -= .12 * gl_Position.w;',
      )
    }
  const phase = (nextPhase += 2.4) % TAU

  const species = fauna[kind]
  const skin = kind === 'villager' ? variant : species && variant === 1 ? 1 : 0
  function part(name, x, y, z, paint, parent = pose) {
    const id = kind + '/' + skin + '/' + name
    if (!parts.has(id)) {
      const brush = atelier()
      paint(brush)
      parts.set(id, brush.build())
    }
    const joint = new THREE.Mesh(parts.get(id), material)
    joint.name = name
    joint.position.set(x, y, z)
    joint.castShadow = true
    parent.add(joint)
    return joint
  }
  let animate, ornament
  let job
  if (kind === 'villager') animate = human(part, false, variant % outfits.length)
  else if (species) animate = species(part, skin)
  else if (kind !== 'hero') animate = (animals[kind] || slime)(part, kind)

  // Only build the class currently on screen. Shared geometry stays in the
  // part cache and changing class does not change the root used by the view.
  function dress(next) {
    job = next
    pose.clear()
    const model = new THREE.Group()
    model.name = job
    model.scale.setScalar(job === 'baby' ? 0.762 : 1.058)
    pose.add(model)
    const piece = (name, x, y, z, paint, parent = model) => part(job + '/' + name, x, y, z, paint, parent)
    animate = human(piece, true, 0, job)
  }

  let run = 0,
    cycle = phase,
    fall = 0
  function update(time, dt, state = {}) {
    if (kind === 'hero') {
      const next = Object.hasOwn(palettes, state.job) ? state.job : 'baby'
      if (next !== job) dress(next)
    }
    const t = time + phase
    const { attack = 0, hit = 0, moving, dead, casting, gear = state.staff ?? 0 } = state
    const recoil = hit * hit
    const swing = Math.sin(Math.PI * attack ** 1.5)
    const lift = casting ? 1 : 0
    // Quick shots compress the leaf halo in their wind-up. A held skill can
    // supply a continuous charge instead of the short automatic animation.
    const windup = attack > 0.64 ? Math.sin((Math.PI * (1 - attack)) / 0.36) : 0
    const charge = job === 'hunter' ? THREE.MathUtils.clamp(Number(state.charge) || lift || windup, 0, 1) : 0
    run += ((moving && !dead ? 1 : 0) - run) * (1 - Math.exp(-dt * 19))
    cycle += dt * (kind === 'guardian' ? 7.2 : 11.8)
    const step = Math.sin(cycle) * run
    fall += ((dead ? 1 : 0) - fall) * (1 - Math.exp(-dt * 8))
    pose.position.set(
      0,
      0.03 * (0.5 + 0.5 * Math.sin(3 * t)) + 0.093 * Math.abs(step) + 0.14 * fall,
      0.146 * swing - 0.183 * recoil,
    )
    pose.rotation.set(0.13 * run + 0.15 * swing - 0.19 * recoil, 0, 0.028 * step + 1.42 * fall)
    pose.scale.setScalar(Math.max(0.01, 1 - fall * 0.89))
    material.emissive.setRGB(
      0.97 * recoil + 0.09 * lift,
      0.28 * recoil + 0.047 * lift,
      0.11 * recoil + 0.016 * lift,
    )
    if (kind !== 'villager' && kind !== 'hero') {
      material.color.setScalar(state.classic && !state.elite ? 0.8 : 1)
    }
    if (state.elite && !ornament) ornament = eliteDetails(part, kind, pose)
    ornament?.(!!state.elite, t, swing)
    animate({
      classic: state.classic === true,
      t,
      step,
      run,
      swing,
      lift,
      recoil,
      gear,
      cycle,
      attack,
      charge,
      coatLevel: state.coat || 0,
    })
  }
  update(0, 0)
  return { root, update }
}

// Four-footed animals share a diagonal gait, but their silhouettes, turns
// and attacks come from different proportions and moving joints.
function beast(part, kind) {
  const stag = kind === 'guardian',
    boar = kind === 'boar'
  const down = stag ? 0xe6fdf3 : boar ? 0x683a39 : 0x9f2931
  const coat = stag ? 0x204269 : boar ? 0x9a5639 : 0xf65c25
  const tip = stag ? 0x34cfc6 : boar ? 0x412635 : pearl
  const hoof = stag ? 0x1b203f : 0x372239
  const height = stag ? 1.53 : boar ? 0.702 : 0.674
  const length = stag ? 1.26 : boar ? 0.876 : 0.775
  const width = stag ? 0.744 : boar ? 0.56 : 0.373
  const body = part('body', 0, height, 0, ({ blob, line, gem }) => {
    blob(coat, 0, 0.102, 0, width, width * 0.964, length)
    blob(down, 0, -0.121, 0.161, width * 0.89, width * 0.698, length * 0.83)
    if (boar) {
      for (let i = -1; i <= 2; i++) {
        gem(tip, 0, 0.564, 0.28 * i, 0.149, 0.256, 0.203, -0.665)
      }
      for (const s of sides) {
        for (let j = 0; j < 3; j++) {
          blob(0xd9914a, 0.412 * s, 0.342, 0.1 - j * 0.196, 0.065, 0.187, 0.046, -0.45, 0, 0.531 * s)
        }
      }
    } else if (stag) {
      line(
        coat,
        [0.682, 0.483, 0.412],
        [
          [0, 0.142, 0.539],
          [0, 0.47, 0.771],
          [0, 0.944, 1.05],
        ],
      )
      for (let i = 0; i < 7; i++) {
        gem(i % 2 ? tip : down, 0, 0.757 - i * 0.044, 0.688 - i * 0.25, 0.231, 0.482 - 0.024 * i, 0.327, -0.776)
      }
      for (const s of sides) {
        for (let i = 0; i < 4; i++) {
          gem(
            i % 2 ? tip : gold,
            s * (0.52 + i * 0.033),
            0.571 - i * 0.091,
            0.71 - i * 0.321,
            0.123,
            0.206,
            0.182,
            -0.65,
          )
        }
        line(
          gold,
          [0.028],
          [
            [0, 0.345, 1.321],
            [s * 0.573, 0.496, 0.809],
            [s * 0.399, 0.78, 0.511],
          ],
        )
      }
    } else {
      blob(tip, 0, 0.077, 0.511, 0.366, 0.372, 0.338)
      for (const s of sides) gem(tip, s * 0.227, 0.077, 0.584, 0.224, 0.155, 0.146, 0, 0, s * 0.61)
    }
  })
  const head = part('head', 0, stag ? 2.47 : boar ? 0.884 : 0.996, stag ? 1.124 : 0.613, (brush) => {
    const { blob, gem, line } = brush
    if (boar) {
      blob(coat, 0, 0, 0, 0.564, 0.521, 0.508)
      blob(0x6c3337, 0, -0.064, 0.401, 0.368, 0.301, 0.242)
      blob(0xf4957f, 0, -0.098, 0.525, 0.287, 0.201, 0.177)
      eyes(brush, 0.249, 0.131, 0.432, 0.062, ink, -0.41)
      for (const s of sides) {
        blob(0x532037, 0.11 * s, -0.072, 0.677, 0.052, 0.08, 0.029)
        line(
          pearl,
          [0.087, 0.065, 0.003],
          [
            [s * 0.293, -0.19, 0.398],
            [s * 0.421, -0.102, 0.522],
            [s * 0.482, 0.104, 0.592],
          ],
        )
        gem(tip, s * 0.432, 0.342, -0.066, 0.176, 0.246, 0.149, -0.632, 0, -s * 0.619)
        gem(0xff967a, s * 0.451, 0.371, 0.007, 0.101, 0.129, 0.099, -0.632, 0, -s * 0.619)
        blob(tip, s * 0.26, 0.202, 0.392, 0.181, 0.043, 0.067, 0.135, s * 0.285, 0.294 * s)
      }
    } else if (stag) {
      blob(down, 0, 0, 0, 0.629, 0.656, 0.617)
      blob(coat, 0, 0.226, -0.146, 0.677, 0.554, 0.616)
      blob(coat, 0, -0.223, 0.476, 0.309, 0.345, 0.462, -0.234)
      blob(0x172744, 0, -0.194, 0.845, 0.246, 0.152, 0.149)
      for (const s of sides) {
        blob(coat, s * 0.344, 0.02, 0.447, 0.202, 0.277, 0.184, -0.09, s * 0.594, -0.307 * s)
        blob(turquoise, s * 0.342, 0.027, 0.609, 0.127, 0.056, 0.04, -0.222, s * 0.48, 0.338 * s)
        blob(pearl, s * 0.308, 0.041, 0.625, 0.044)
        gem(down, s * 0.639, 0.302, -0.153, 0.239, 0.526, 0.163, -0.515, 0, -s * 0.845)
        gem(tip, s * 0.693, 0.334, -0.059, 0.147, 0.382, 0.126, -0.515, 0, -s * 0.845)
        // Branching antlers with bright mineral tips.
        line(
          0xe3a952,
          [0.156, 0.114, 0.104, 0.043, 0.001],
          [
            [0.314 * s, 0.373, -0.025],
            [0.547 * s, 0.835, -0.1],
            [1.095 * s, 1.069, -0.171],
            [1.426 * s, 1.361, -0.283],
            [1.474 * s, 1.677, -0.473],
          ],
        )
        line(
          gold,
          [0.104, 0.061, 0.004],
          [
            [s * 0.813, 0.983, -0.156],
            [s * 0.874, 1.323, -0.091],
            [s * 0.756, 1.624, -0.104],
          ],
        )
        line(
          gold,
          [0.088, 0.043, 0.002],
          [
            [s * 1.273, 1.215, -0.2],
            [s * 1.629, 1.251, -0.213],
            [s * 1.88, 1.513, -0.265],
          ],
        )
        gem(turquoise, s * 1.402, 1.017, -0.246, 0.077, 0.179, 0.071)
        line(
          gold,
          [0.057, 0.081, 0.007],
          [
            [0, 0.132, 0.625],
            [s * 0.367, 0.271, 0.556],
            [s * 0.592, 0.588, 0.119],
          ],
        )
        for (let i = 0; i < 3; i++) {
          gem(down, s * (0.54 - i * 0.081), -0.276 - 0.174 * i, 0.113, 0.162, 0.451, 0.201, 0.426, 0, s * 0.459)
        }
      }
      gem(gold, 0, 0.426, 0.498, 0.204, 0.401, 0.182, 0.237)
      gem(turquoise, 0, 0.426, 0.583, 0.142, 0.279, 0.161, 0.237)
      gem(gold, 0, -0.708, 0.324, 0.307, 0.332, 0.276)
      gem(turquoise, 0, -0.708, 0.423, 0.198, 0.23, 0.248)
    } else {
      blob(coat, 0, 0.04, 0, 0.479, 0.437, 0.435)
      blob(pearl, 0, -0.094, 0.248, 0.36, 0.216, 0.295)
      blob(ink, 0, -0.028, 0.531, 0.095, 0.062, 0.049)
      for (const s of sides) {
        gem(coat, 0.314 * s, 0.351, -0.048, 0.254, 0.399, 0.175, -0.109, 0, -s * 0.263)
        gem(0x862641, 0.333 * s, 0.392, 0.027, 0.161, 0.277, 0.137, -0.174, 0, -s * 0.262)
        gem(pearl, 0.36 * s, -0.099, 0.198, 0.248, 0.157, 0.136, 0, 0, -0.345 * s)
        blob(ink, 0.203 * s, 0.073, 0.385, 0.092, 0.041, 0.033, 0, s * 0.385, s * 0.288)
        blob(gold, 0.196 * s, 0.08, 0.411, 0.038, 0.024, 0.024)
        blob(pearl, 0.176 * s, 0.191, 0.367, 0.061, 0.025, 0.029, 0, s * 0.31, s * 0.284)
      }
      gem(gold, 0, 0.278, 0.366, 0.054, 0.105, 0.022, -0.45)
    }
  })
  const legs = []
  for (const s of sides)
    for (const f of sides) {
      const joint = part('leg' + f, s * width * 0.513, height, f * length * 0.594, ({ blob, trunk }) => {
        const leg = height * 0.225
        blob(coat, 0, -0.15 * height, 0, leg * 1.178, height * 0.342, leg * 1.279)
        trunk(hoof, 0, -0.64 * height, 0, leg * 0.784, leg * 0.571, height * 0.517)
        blob(hoof, 0, -height * 0.898, 0.044, leg * 0.854, height * 0.111, leg * 0.984)
        trunk(stag ? gold : down, 0, -0.576 * height, 0, leg * 0.815, leg * 0.798, height * 0.113)
      })
      legs.push({ joint, s, f })
    }
  const tail = part('tail', 0, height + 0.195, -length * 0.77, ({ line, blob }) => {
    if (boar) {
      line(
        tip,
        [0.039],
        [
          [0, 0, 0],
          [0, 0.178, -0.312],
          [0.126, 0.172, -0.342],
          [0.106, 0.062, -0.364],
          [0, 0.104, -0.344],
        ],
      )
    } else if (stag) {
      for (const s of [-1, 0, 1]) {
        line(
          s ? tip : down,
          [0.099, 0.218, 0.143, 0.001],
          [
            [0, 0, 0],
            [0.278 * s, 0.255, -0.547],
            [0.446 * s, 0.119, -1.237],
            [0.706 * s, 0.33, -1.941 + 0.384 * Math.abs(s)],
          ],
        )
      }
    } else {
      line(
        coat,
        [0.097, 0.181, 0.261, 0.302],
        [
          [0, 0, 0],
          [0.018, 0.061, -0.319],
          [0.192, 0.311, -0.651],
          [0.225, 0.555, -0.781],
        ],
      )
      line(
        pearl,
        [0.31, 0.206, 0.003],
        [
          [0.22, 0.546, -0.772],
          [0.199, 0.726, -0.784],
          [0.067, 1.031, -0.813],
        ],
      )
      blob(coat, 0.192, 0.46, -0.718, 0.287, 0.294, 0.293)
    }
  })

  return ({ step, t, swing, lift, run, cycle }) => {
    body.rotation.x = 0.056 * step
    head.rotation.set(
      -0.217 + 0.037 * Math.cos(4 * t) + 0.398 * swing - 0.279 * lift,
      0.113 * Math.sin(t * 1.71),
      0.051 * step,
    )
    head.position.y = (stag ? 2.47 : boar ? 0.884 : 0.996) + 0.063 * Math.cos(4 * t) - 0.185 * swing
    tail.rotation.set(0.115 * Math.sin(4 * t) + 0.066 * step, 0.382 * Math.sin(t * 3.5), 0)
    for (const { joint, s, f } of legs) {
      joint.rotation.x = step * s * f * 0.661
      joint.position.y = height + 0.131 * Math.max(0, run * Math.cos(cycle) * s * f)
    }
  }
}

function moth(part) {
  const shell = part('shell', 0, 1.16, 0, (brush) => {
    const { blob, line } = brush
    blob(0x682952, 0, 0, -0.241, 0.184, 0.179, 0.402)
    blob(0xf5ac78, 0, 0, -0.397, 0.172, 0.157, 0.111)
    blob(0xf7dcb0, 0, 0, 0.126, 0.267, 0.266, 0.232)
    blob(0x643168, 0, 0.083, 0.342, 0.244, 0.235, 0.216)
    eyes(brush, 0.123, 0.129, 0.514, 0.052, 0xffdc8a)
    for (const s of sides) {
      line(
        ink,
        [0.025],
        [
          [s * 0.072, 0.245, 0.318],
          [s * 0.17, 0.386, 0.523],
          [s * 0.257, 0.454, 0.512],
        ],
      )
      blob(gold, s * 0.257, 0.454, 0.512, 0.056)
    }
  })
  const wings = sides.map((s) =>
    part(
      'wing' + s,
      s * 0.125,
      0,
      0,
      ({ blob }) => {
        for (const f of sides) {
          const a = f === 1 ? 0.598 : 0.459
          const x = s * (f === 1 ? 0.496 : 0.384),
            z = f * (f === 1 ? 0.333 : 0.396)
          const angle = -f * s * 0.678
          blob(0x582962, x, 0, z, a, 0.082, 0.327, 0, angle)
          blob(f === 1 ? 0xfc68ad : 0xbe56ad, x, 0.032, z, a * 0.867, 0.076, 0.284, 0, angle)
          blob(0xffb3a8, x * 0.825, 0.067, z * 0.83, a * 0.685, 0.053, 0.178, 0, angle)
          blob(0x5b285f, x * 1.22, 0.094, z * 1.2, 0.162, 0.029, 0.14)
          blob(0xffdb73, x * 1.22, 0.106, z * 1.2, 0.107, 0.027, 0.098)
          blob(pearl, x * 1.28, 0.123, z * 1.24, 0.043, 0.025, 0.041)
        }
      },
      shell,
    ),
  )
  return ({ t, swing, lift }) => {
    shell.position.y = 1.15 + 0.147 * Math.sin(4.3 * t) + 0.387 * lift - 0.351 * swing
    shell.rotation.x = -0.224 + 0.588 * swing
    wings.forEach((w, i) => {
      w.rotation.z = sides[i] * (0.39 + 0.684 * Math.sin(t * 14) + lift * 0.476)
    })
  }
}

function wisp(part) {
  const flame = part('flame', 0, 0.994, 0, (brush) => {
    const { blob, line, gem } = brush
    blob(0x5834a1, 0, 0, 0, 0.479, 0.504, 0.457)
    line(
      0x9963f5,
      [0.318, 0.193, 0.094, 0.001],
      [
        [0, 0.247, 0],
        [-0.062, 0.531, 0],
        [0.097, 0.753, -0.073],
        [0.141, 0.996, -0.231],
      ],
    )
    blob(0x252348, 0, 0.036, 0.173, 0.364, 0.346, 0.339)
    eyes(brush, 0.132, 0.123, 0.456, 0.058, turquoise, -0.235)
    for (const s of sides) {
      line(
        0xb088fe,
        [0.112, 0.089, 0.001],
        [
          [s * 0.342, 0, 0.035],
          [s * 0.479, 0.299, -0.167],
          [s * 0.468, 0.518, -0.426],
        ],
      )
      line(
        0x6d46b7,
        [0.102, 0.097, 0.003],
        [
          [s * 0.136, -0.267, 0],
          [s * 0.132, -0.442, -0.182],
          [s * 0.037, -0.706, -0.268],
        ],
      )
    }
    gem(0xf4bbff, 0, 0.367, 0.303, 0.071, 0.119, 0.081, -0.482)
  })
  const orbit = part(
    'satellites',
    0,
    0,
    0,
    ({ gem }) => {
      for (const s of sides) gem(0x9aeeff, s * 0.617, 0.152 * s, 0, 0.087, 0.134, 0.087)
    },
    flame,
  )
  return ({ t, swing, lift }) => {
    flame.position.y = 1 + 0.15 * Math.sin(t * 4.67) + lift * 0.334 - swing * 0.26
    flame.rotation.z = 0.127 * Math.cos(t * 4.67)
    orbit.rotation.y = 2.63 * t
  }
}

function golem(part) {
  const rock = 0x4c6272,
    slate = 0x728591,
    crystal = 0x5bfce4
  const torso = part('core', 0, 1.184, 0, ({ gem, stamp, blob }) => {
    stamp(new THREE.DodecahedronGeometry(1), rock, 0, 0, 0, 0.095, 0.749, 0.12, 0.818, 0.736, 0.597)
    stamp(new THREE.DodecahedronGeometry(1), slate, 0, 0.454, 0, 0.087, 0.336, 0, 0.609, 0.443, 0.49)
    blob(ink, 0, 0.428, 0.368, 0.437, 0.147, 0.147)
    for (const s of sides) {
      gem(crystal, s * 0.167, 0.462, 0.501, 0.106, 0.038, 0.038, 0, s * 0.13, s * 0.121)
      gem(0x209caa, s * 0.303, 0.842, -0.078, 0.176, 0.263, 0.157, -0.36, 0, -s * 0.416)
      gem(0x94e9e6, s * 0.512, 0.165, 0.324, 0.19, 0.242, 0.171, 0.146, 0, -s * 0.477)
    }
    gem(crystal, 0, 0.945, -0.097, 0.194, 0.414, 0.171, -0.293)
    gem(ink, 0, -0.082, 0.504, 0.298, 0.371, 0.147)
    gem(crystal, 0, -0.081, 0.546, 0.239, 0.299, 0.147)
  })
  const hands = sides.map((s) =>
    part('boulder' + s, s * 0.767, 1.294, 0, ({ stamp, gem }) => {
      stamp(new THREE.DodecahedronGeometry(1), slate, 0, 0.094, 0, 0, 0.524, 0, 0.329, 0.36, 0.341)
      gem(0x34bfcc, s * 0.087, 0.35, 0, 0.149, 0.29, 0.166, -0.49, 0, -s * 0.352)
      stamp(new THREE.DodecahedronGeometry(1), rock, s * 0.032, -0.415, 0.127, 0, 0.162, 0, 0.368, 0.39, 0.421)
      gem(crystal, 0, -0.47, 0.465, 0.183, 0.081, 0.087)
    }),
  )
  const feet = sides.map((s) =>
    part('stone', s * 0.356, 0.354, 0, ({ stamp }) => {
      stamp(new THREE.DodecahedronGeometry(1), rock, 0, 0, 0, 0.071, 0.512, 0, 0.303, 0.39, 0.41)
    }),
  )
  return ({ step, t, swing, lift }) => {
    torso.rotation.y = 0.14 * step - 0.35 * swing
    torso.position.y = 1.184 + 0.046 * Math.cos(t * 2.264)
    hands.forEach((h, i) => {
      h.rotation.x = -0.32 + sides[i] * step * 0.65 - 1.445 * swing - 1.941 * lift
      feet[i].position.z = 0.284 * step * sides[i]
      feet[i].position.y = 0.354 + Math.max(0, 0.213 * step * sides[i])
    })
  }
}
