import * as THREE from 'three'

// Brushes are supplied by actors.js. Paint a joint once, then move the whole
// painted surface together. Only the changing pose belongs in update().
const ink = 0x29243f,
  ivory = 0xfff4cc,
  gold = 0xffc445,
  snow = 0xfffcf5,
  jade = 0x54fbe2
const pair = [-1, 1],
  tau = Math.PI * 2

function iris({ blob }, x, y, z, r) {
  blob(ink, x, y, z, r, r * 1.22, r * 0.74)
  blob(snow, x - r * 0.21, y + r * 0.46, z + r * 0.63, r * 0.31)
  blob(0x8fd6ff, x + r * 0.31, y - r * 0.48, z + r * 0.576, r * 0.132)
}

// Polygon fans let the vein, rim and coloured inserts lie along the same
// folded wing surface. Both faces have colour when a wing tips toward the lens.
function wingPatch(brush, side, tint, points, layer = 0) {
  const center = [0, 0]
  for (const [x, z] of points) {
    center[0] += x / points.length
    center[1] += z / points.length
  }
  const coords = [],
    indices = []
  for (const face of [1, -1]) {
    const first = coords.length / 3
    for (const [x, z] of [center, ...points]) {
      const y = 0.123 * x - 0.028 * z + face * (0.011 + 0.006 * layer)
      coords.push(side * x, y, z)
    }
    for (let i = 0; i < points.length; i++) {
      const a = first + 1 + i,
        b = first + 1 + ((i + 1) % points.length)
      const ax = coords[a * 3] - coords[first * 3],
        az = coords[a * 3 + 2] - coords[first * 3 + 2]
      const bx = coords[b * 3] - coords[first * 3],
        bz = coords[b * 3 + 2] - coords[first * 3 + 2]
      if ((az * bx - ax * bz) * face > 0) indices.push(first, a, b)
      else indices.push(first, b, a)
    }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(coords, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  brush.stamp(geo, tint, 0, 0, 0)
}

function butterfly(part, alt) {
  const rose = alt ? 0xff8b60 : 0xff74a3,
    blush = alt ? 0xffd48f : 0xffc9d8
  const sky = alt ? 0x56ebd1 : 0x6ce7ff,
    blue = alt ? 0x246e74 : 0x3569ab
  const body = part('silk', 0, 1.09, 0, (b) => {
    const { blob, line, gem } = b
    blob(ink, 0, 0, -0.178, 0.129, 0.138, 0.433)
    for (let k = 0; k < 3; k++)
      blob(k === 1 ? sky : rose, 0, 0, -0.248 - 0.109 * k, 0.133 - 0.016 * k, 0.149 - 0.016 * k, 0.052)
    blob(0x562759, 0, 0.045, 0.081, 0.189, 0.181, 0.259)
    blob(0xffcf86, 0, 0.025, 0.162, 0.201, 0.184, 0.133)
    blob(ink, 0, 0.114, 0.331, 0.223, 0.217, 0.203)
    gem(rose, 0, 0.272, 0.404, 0.059, 0.111, 0.052, -0.671)
    for (const s of pair) {
      line(
        ink,
        [0.021, 0.013],
        [
          [0.067 * s, 0.244, 0.37],
          [0.185 * s, 0.394, 0.505],
          [0.329 * s, 0.387, 0.594],
        ],
      )
      blob(gold, 0.329 * s, 0.387, 0.594, 0.052)
      blob(sky, 0.099 * s, 0.152, 0.489, 0.063, 0.079, 0.04, 0, s * 0.324)
      blob(snow, 0.096 * s, 0.175, 0.522, 0.023)
      line(
        ink,
        [0.021, 0.008],
        [
          [0.083 * s, -0.012, 0.106],
          [0.179 * s, -0.15, 0.138],
          [0.17 * s, -0.231, 0.317],
        ],
      )
    }
  })
  const wings = pair.map((s) =>
    part(
      'fan' + s,
      0.097 * s,
      0,
      0,
      (b) => {
        const patch = (color, p, layer) => wingPatch(b, s, color, p, layer)
        // Long teardrop hindwing with a swallowtail point.
        patch(ink, [
          [0.018, 0.01],
          [0.379, 0.08],
          [0.748, -0.077],
          [0.851, -0.281],
          [0.761, -0.448],
          [0.673, -0.485],
          [0.712, -0.762],
          [0.675, -0.906],
          [0.545, -0.588],
          [0.365, -0.614],
          [0.167, -0.42],
        ])
        patch(
          blue,
          [
            [0.082, -0.031],
            [0.371, 0.029],
            [0.726, -0.132],
            [0.76, -0.291],
            [0.661, -0.419],
            [0.556, -0.486],
            [0.358, -0.523],
            [0.206, -0.328],
          ],
          1,
        )
        patch(
          sky,
          [
            [0.114, -0.044],
            [0.625, -0.151],
            [0.694, -0.29],
            [0.541, -0.425],
            [0.361, -0.44],
          ],
          2,
        )
        patch(
          blush,
          [
            [0.187, -0.071],
            [0.526, -0.151],
            [0.488, -0.312],
            [0.358, -0.328],
          ],
          3,
        )
        // Scalloped navy edging and three separate petal-like panes.
        patch(ink, [
          [0.01, 0.025],
          [0.14, 0.285],
          [0.395, 0.558],
          [0.832, 0.731],
          [1.111, 0.735],
          [1.176, 0.678],
          [1.11, 0.448],
          [1.131, 0.313],
          [1.026, 0.196],
          [1.033, 0.105],
          [0.914, 0.032],
          [0.849, -0.062],
          [0.565, -0.092],
          [0.284, -0.029],
        ])
        patch(
          rose,
          [
            [0.064, 0.043],
            [0.206, 0.277],
            [0.425, 0.495],
            [0.839, 0.647],
            [1.066, 0.659],
            [0.937, 0.352],
            [0.935, 0.216],
            [0.771, 0.052],
            [0.63, -0.026],
            [0.369, -0.029],
          ],
          2,
        )
        patch(
          blush,
          [
            [0.137, 0.113],
            [0.298, 0.314],
            [0.55, 0.464],
            [0.83, 0.547],
            [0.728, 0.392],
          ],
          3,
        )
        patch(
          sky,
          [
            [0.157, 0.073],
            [0.685, 0.296],
            [0.827, 0.257],
            [0.724, 0.131],
            [0.48, 0.075],
          ],
          3,
        )
        patch(
          ivory,
          [
            [0.159, 0.032],
            [0.478, 0.034],
            [0.64, 0.088],
            [0.413, 0.005],
          ],
          4,
        )
        const spot = (x, z, r, color, layer = 0.047) => {
          const y = 0.123 * x - 0.028 * z + layer
          b.blob(color, x * s, y, z, r, 0.013, r)
        }
        for (const [x, z, r] of [
          [1.04, 0.48, 0.052],
          [1.046, 0.332, 0.046],
          [0.955, 0.176, 0.043],
          [0.84, 0.068, 0.033],
          [0.721, -0.348, 0.035],
          [0.547, -0.499, 0.032],
        ])
          spot(x, z, r, ivory)
        spot(0.859, 0.5, 0.133, ink, 0.052)
        spot(0.859, 0.5, 0.092, sky, 0.065)
        spot(0.829, 0.53, 0.047, snow, 0.077)
        spot(0.48, -0.327, 0.116, ink, 0.05)
        spot(0.48, -0.327, 0.076, rose, 0.065)
        spot(0.46, -0.34, 0.034, gold, 0.077)
      },
      body,
    ),
  )
  return ({ t, run, swing, lift }) => {
    body.position.y = 1.162 + 0.119 * Math.sin(3.75 * t) + 0.166 * lift - 0.35 * swing
    body.position.x = 0.085 * Math.sin(2.63 * t)
    body.rotation.set(0.193 + 0.214 * swing, 0.063 * Math.cos(3.6 * t), 0.082 * Math.sin(2.45 * t))
    const stroke = Math.sin(12.8 * t + 0.33 * Math.sin(4.4 * t))
    wings.forEach((w, i) => {
      w.rotation.z = pair[i] * (0.338 + (0.514 + 0.146 * run) * stroke + 0.215 * lift)
      w.rotation.y = pair[i] * 0.096 * Math.cos(12.8 * t)
    })
  }
}

function gecko(part, alt) {
  const pine = 0x174944,
    leaf = alt ? 0x31bbb0 : 0x65bb47,
    lime = alt ? 0x9effcf : 0xc8ef5c
  const orange = alt ? 0xff6556 : 0xff8f26
  const body = part('moss', 0, 0.383, -0.056, ({ blob, gem }) => {
    blob(pine, 0, 0.038, 0, 0.379, 0.318, 0.665)
    blob(leaf, 0, 0.112, -0.008, 0.359, 0.312, 0.662)
    blob(lime, 0, -0.044, 0.083, 0.344, 0.21, 0.601)
    for (let i = 0; i < 5; i++) {
      const z = 0.31 - i * 0.2,
        y = 0.379 - 0.21 * z * z
      gem(0x9c3924, 0, y, z, 0.119, 0.263 - i * 0.017, 0.174, -0.34)
      gem(orange, 0, y + 0.034, z, 0.095, 0.236 - i * 0.017, 0.155, -0.34)
      for (const s of pair) {
        blob(i % 2 ? pine : lime, s * (0.287 - 0.17 * z * z), 0.253, z, 0.056, 0.067, 0.093, 0.085, 0, s * 0.29)
      }
    }
  })
  const head = part(
    'snout',
    0,
    0.195,
    0.544,
    (b) => {
      const { blob, gem, line } = b
      blob(pine, 0, 0.064, 0, 0.481, 0.326, 0.413)
      blob(leaf, 0, 0.095, 0.02, 0.477, 0.324, 0.414)
      blob(0xc4ec6f, 0, 0.024, 0.193, 0.422, 0.201, 0.319)
      blob(ivory, 0, -0.049, 0.233, 0.401, 0.142, 0.28)
      blob(leaf, 0, 0.091, 0.222, 0.39, 0.154, 0.311)
      line(
        pine,
        [0.012],
        [
          [-0.285, 0.04, 0.436],
          [0, 0.009, 0.5],
          [0.285, 0.04, 0.436],
        ],
      )
      for (const s of pair) {
        blob(pine, s * 0.303, 0.268, 0.135, 0.193, 0.196, 0.191)
        blob(gold, s * 0.297, 0.293, 0.201, 0.174, 0.176, 0.149)
        iris(b, s * 0.306, 0.306, 0.314, 0.094)
        blob(orange, s * 0.378, 0.061, 0.253, 0.065, 0.036, 0.041)
        blob(pine, s * 0.093, 0.158, 0.502, 0.021)
        gem(lime, s * 0.132, 0.355, -0.039, 0.087, 0.113, 0.104)
      }
      gem(orange, 0, 0.482, -0.181, 0.109, 0.177, 0.127, -0.382)
      gem(gold, 0, 0.409, 0.143, 0.064, 0.072, 0.081, -0.449)
    },
    body,
  )
  const tail = part(
    'curl',
    0,
    0.056,
    -0.487,
    ({ line, blob }) => {
      const p = [
        [0, 0, 0],
        [0.045, 0.067, -0.337],
        [0.195, 0.248, -0.611],
        [0.487, 0.438, -0.7],
        [0.748, 0.524, -0.633],
        [0.841, 0.58, -0.427],
        [0.711, 0.596, -0.261],
        [0.525, 0.575, -0.343],
        [0.576, 0.559, -0.471],
      ]
      line(pine, [0.234, 0.16, 0.119, 0.05], p, 9)
      line(
        leaf,
        [0.215, 0.151, 0.103, 0.044],
        p.map(([x, y, z]) => [x, y + 0.041, z]),
        9,
      )
      line(
        lime,
        [0.035, 0.044, 0.024, 0.003],
        p.map(([x, y, z], i) => [x, y + 0.264 - 0.022 * i, z]),
        6,
      )
      for (let i = 1; i <= 6; i++)
        blob(i % 2 ? lime : orange, p[i][0], p[i][1] + 0.236 - i * 0.018, p[i][2], 0.092 - i * 0.007)
    },
    body,
  )
  const legs = []
  for (const s of pair)
    for (const f of pair) {
      const joint = part(
        'foot' + s + f,
        0.209 * s,
        0,
        0.342 * f,
        ({ line, blob }) => {
          line(
            pine,
            [0.124, 0.089, 0.056],
            [
              [0, 0.034, 0],
              [0.254 * s, -0.06, -0.085 * f],
              [0.312 * s, -0.273, 0.108 * f],
            ],
          )
          blob(leaf, 0.17 * s, 0.023, -0.033 * f, 0.204, 0.084, 0.1, 0, 0.267 * s * f, -0.302 * s)
          for (const j of [-1, 0, 1]) {
            const x = s * (0.359 + 0.102 * j),
              z = 0.159 * f + 0.115 - 0.021 * Math.abs(j)
            line(
              lime,
              [0.036, 0.016],
              [
                [0.316 * s, -0.277, 0.114 * f],
                [x, -0.327, z],
              ],
            )
            blob(gold, x, -0.323, z, 0.046, 0.031, 0.051)
          }
        },
        body,
      )
      legs.push({ joint, sign: s * f })
    }
  return ({ t, run, cycle, swing, lift }) => {
    const stride = run * Math.sin(cycle * 1.4)
    body.position.y = 0.375 + 0.021 * Math.cos(4.8 * t) + 0.059 * lift
    body.rotation.y = 0.129 * stride
    head.rotation.set(
      -0.221 - 0.11 * Math.cos(t * 3.25) + 0.281 * swing,
      0.167 * Math.sin(t * 2.61) - 0.164 * stride,
      0.07 * Math.sin(t * 4),
    )
    head.position.z = 0.544 + 0.164 * swing
    tail.rotation.set(
      0.124 * Math.sin(t * 4.15),
      0.297 * Math.sin(t * 3.5) + 0.31 * stride,
      0.077 * Math.cos(t * 3),
    )
    for (const { joint, sign } of legs) {
      joint.position.y = Math.max(0, sign * stride) * 0.143
      joint.rotation.x = 0.591 * sign * run * Math.cos(cycle * 1.4)
    }
  }
}

function hare(part, alt) {
  const blue = alt ? 0x695bbb : 0x347bb9,
    ice = alt ? 0x9cbfff : 0x70e9ff
  const frost = 0xb0cdeb,
    ear = alt ? 0xbcabff : 0xf699b7
  const rump = part('snow', 0, 0.46, -0.067, ({ blob, line, gem }) => {
    blob(frost, 0, 0.059, -0.019, 0.422, 0.476, 0.516)
    blob(snow, 0, 0.11, 0.008, 0.404, 0.473, 0.513)
    blob(frost, 0, 0.192, -0.548, 0.216)
    blob(snow, 0, 0.244, -0.558, 0.201)
    for (const s of pair) {
      blob(frost, s * 0.19, -0.16, 0.282, 0.106, 0.192, 0.124, -0.45, 0, -0.09 * s)
      blob(snow, s * 0.193, -0.138, 0.303, 0.102, 0.179, 0.136, -0.45, 0, -0.09 * s)
    }
    line(
      blue,
      [0.062],
      [
        [-0.368, 0.211, 0.222],
        [-0.251, 0.178, 0.447],
        [0, 0.127, 0.539],
        [0.251, 0.178, 0.447],
        [0.368, 0.211, 0.222],
      ],
    )
    line(
      gold,
      [0.019],
      [
        [-0.331, 0.233, 0.374],
        [0, 0.145, 0.591],
        [0.331, 0.233, 0.374],
      ],
    )
    gem(blue, 0, 0.035, 0.583, 0.144, 0.198, 0.113)
    gem(ice, 0, 0.031, 0.617, 0.112, 0.162, 0.105)
    gem(snow, 0, 0.089, 0.693, 0.046, 0.082, 0.033)
    blob(gold, 0, -0.152, 0.583, 0.052)
  })
  const face = part(
    'cheeks',
    0,
    0.514,
    0.253,
    (b) => {
      const { blob, line, gem } = b
      blob(frost, 0, -0.019, 0, 0.49, 0.407, 0.459)
      blob(snow, 0, 0.037, 0.027, 0.485, 0.401, 0.45)
      for (const s of pair) {
        blob(snow, s * 0.198, -0.084, 0.221, 0.23, 0.18, 0.2)
        iris(b, s * 0.189, 0.024, 0.423, 0.069)
        blob(0xf7afac, s * 0.294, -0.054, 0.376, 0.066, 0.034, 0.028, 0, 0.59 * s)
        line(
          0x826277,
          [0.011],
          [
            [0, -0.082, 0.482],
            [s * 0.041, -0.137, 0.459],
            [s * 0.088, -0.123, 0.441],
          ],
        )
      }
      gem(0xb64b69, 0, -0.077, 0.482, 0.056, 0.048, 0.054)
      gem(ice, 0, 0.264, 0.372, 0.07, 0.116, 0.033, -0.475)
    },
    rump,
  )
  const ears = pair.map((s) =>
    part(
      'ear',
      0.207 * s,
      0.268,
      -0.063,
      ({ blob }) => {
        blob(blue, 0, 0.372, 0, 0.143, 0.433, 0.108)
        blob(snow, 0, 0.361, 0.016, 0.135, 0.412, 0.108)
        blob(ear, 0, 0.396, 0.078, 0.084, 0.307, 0.057)
        blob(0xffeced, -0.031, 0.481, 0.122, 0.026, 0.164, 0.016)
        blob(ice, 0, 0.704, 0.015, 0.107, 0.108, 0.086)
      },
      face,
    ),
  )
  const feet = pair.map((s) =>
    part(
      'paw',
      0.284 * s,
      0.019,
      -0.182,
      ({ blob }) => {
        blob(frost, 0, -0.113, 0, 0.183, 0.314, 0.237)
        blob(snow, 0, -0.092, 0.02, 0.181, 0.298, 0.234)
        blob(frost, 0, -0.357, 0.132, 0.165, 0.111, 0.262)
        blob(snow, 0, -0.324, 0.149, 0.149, 0.107, 0.248)
      },
      rump,
    ),
  )
  return ({ t, run, cycle, swing, lift }) => {
    const phase = ((cycle * 0.717) % tau) / tau,
      air = Math.max(0, 1 - ((phase - 0.413) / 0.41) ** 2) * run
    const crouch = (1 - air) * run * 0.088 + 0.092 * lift
    rump.position.y = 0.46 + air * 0.428 + 0.233 * swing - 0.52 * crouch + 0.014 * Math.sin(4.9 * t)
    rump.scale.y = 1 - crouch
    rump.rotation.x = 0.117 * run + 0.167 * swing
    face.rotation.set(
      -0.362 - 0.147 * run + 0.127 * swing,
      0.118 * Math.sin(t * 2.61),
      0.088 * Math.sin(t * 2.02),
    )
    for (let i = 0; i < 2; i++) {
      const twitch = Math.max(0, Math.sin(t * 3.6 + i * 2.25)) ** 10
      ears[i].rotation.set(
        -0.09 - 0.236 * i - 0.539 * air - 0.276 * twitch,
        0,
        -pair[i] * (0.233 + 0.165 * twitch + 0.189 * i),
      )
      feet[i].rotation.x = 0.844 * air - 0.216 * run
    }
  }
}

function crab(part, alt) {
  const edge = 0x86283e,
    red = alt ? 0xda304e : 0xdb3a1d,
    orange = alt ? 0xff6852 : 0xff7427
  const body = part('shell', 0, 0.49, 0, (b) => {
    const { blob, gem, line } = b
    blob(edge, 0, 0, 0, 0.684, 0.327, 0.492)
    blob(ivory, 0, -0.085, 0.064, 0.594, 0.253, 0.46)
    blob(red, 0, 0.06, 0, 0.689, 0.338, 0.504)
    blob(orange, 0, 0.098, 0, 0.65, 0.322, 0.478)
    for (const s of pair) {
      for (let i = 0; i < 3; i++) {
        gem(red, s * (0.585 - 0.07 * i), 0.13, -0.244 + 0.184 * i, 0.175, 0.14, 0.142, 0, 0, 0.3 * s)
        blob(0xffcc6d, s * (0.452 - 0.103 * i), 0.294 + 0.023 * i, 0.027 + 0.125 * i, 0.065, 0.043, 0.077)
      }
      line(
        edge,
        [0.065, 0.085],
        [
          [0.22 * s, 0.123, 0.343],
          [0.253 * s, 0.364, 0.407],
        ],
      )
      blob(ivory, 0.26 * s, 0.382, 0.418, 0.147, 0.154, 0.119)
      iris(b, 0.26 * s, 0.395, 0.483, 0.104)
      line(
        edge,
        [0.019],
        [
          [0, -0.045, 0.515],
          [0.092 * s, -0.041, 0.512],
          [0.135 * s, 0.007, 0.498],
        ],
      )
      blob(0xf9814e, 0.294 * s, -0.022, 0.456, 0.072, 0.035, 0.03, 0, 0.577 * s)
    }
  })
  const reed = part(
    'rushes',
    0,
    0.372,
    -0.071,
    ({ line, blob }) => {
      for (const s of pair) {
        const tip = 0.4 + s * 0.089
        line(
          0x4c691f,
          [0.028],
          [
            [0, -0.119, 0],
            [0.085 * s, 0.17, -0.057],
            [0.195 * s, tip, -0.104],
          ],
        )
        line(
          0xa75221,
          [0.056, 0.068, 0.012],
          [
            [0.174 * s, tip - 0.05, -0.094],
            [0.25 * s, tip + 0.12, -0.135],
            [0.312 * s, tip + 0.193, -0.166],
          ],
        )
        blob(0xffdc86, 0.23 * s, tip + 0.101, -0.078, 0.025, 0.098, 0.015, 0, 0, -0.39 * s)
        line(
          0x82b12f,
          [0.024, 0.103, 0.002],
          [
            [0, 0, 0],
            [s * 0.241, 0.17, -0.067],
            [s * 0.448, 0.243, -0.198],
          ],
          4,
        )
        line(
          0xa5c72a,
          [0.025, 0.074, 0.002],
          [
            [0, 0, 0],
            [s * 0.123, 0.185, 0.03],
            [s * 0.076, 0.435, 0.06],
          ],
          4,
        )
      }
    },
    body,
  )
  const pincers = pair.map((s) =>
    part(
      'pincer' + s,
      0.478 * s,
      0,
      0.23,
      ({ blob, line }) => {
        line(
          edge,
          [0.102, 0.14, 0.093],
          [
            [0, 0, 0],
            [0.26 * s, -0.017, 0.121],
            [s * 0.396, 0.178, 0.35],
          ],
        )
        blob(orange, 0.237 * s, 0.004, 0.165, 0.129, 0.138, 0.182)
        blob(edge, s * 0.415, 0.167, 0.49, 0.267, 0.261, 0.247)
        blob(red, s * 0.415, 0.199, 0.506, 0.256, 0.247, 0.25)
        line(
          red,
          [0.165, 0.137, 0.033],
          [
            [s * 0.49, 0.234, 0.571],
            [s * 0.623, 0.508, 0.517],
            [s * 0.581, 0.657, 0.496],
          ],
        )
        line(
          ivory,
          [0.096, 0.01],
          [
            [s * 0.604, 0.593, 0.503],
            [s * 0.493, 0.75, 0.465],
          ],
        )
        blob(0xffad56, s * 0.47, 0.239, 0.724, 0.099, 0.057, 0.028, -0.25, 0, 0.43 * s)
      },
      body,
    ),
  )
  const thumbs = pair.map((s, i) =>
    part(
      'thumb' + s,
      0.269 * s,
      0.247,
      0.536,
      ({ line, blob }) => {
        line(
          orange,
          [0.139, 0.106, 0.033],
          [
            [0, 0, 0],
            [-s * 0.078, 0.221, -0.018],
            [-s * 0.015, 0.354, -0.037],
          ],
        )
        line(
          ivory,
          [0.056, 0.009],
          [
            [-0.049 * s, 0.311, -0.03],
            [0.026 * s, 0.414, -0.05],
          ],
        )
        blob(0xffd478, -0.086 * s, 0.172, 0.083, 0.04, 0.083, 0.024)
      },
      pincers[i],
    ),
  )
  const legs = pair.map((d) =>
    part(
      'stride' + d,
      0,
      0,
      0,
      ({ line, blob }) => {
        for (const s of pair)
          for (let j = -1; j <= 1; j++) {
            if (s * (j === 0 ? -1 : 1) !== d) continue
            line(
              edge,
              [0.094, 0.074, 0.021],
              [
                [s * 0.318, -0.117, j * 0.216],
                [s * 0.864, -0.009, j * 0.362 - 0.132],
                [s * 1.052, -0.49, j * 0.48 - 0.171],
              ],
            )
            line(
              orange,
              [0.067, 0.092, 0.039],
              [
                [s * 0.365, -0.093, j * 0.216],
                [s * 0.865, 0.022, j * 0.362 - 0.132],
                [s * 1.003, -0.334, j * 0.461 - 0.162],
              ],
            )
            blob(red, 0.864 * s, 0.012, j * 0.362 - 0.132, 0.112)
          }
      },
      body,
    ),
  )
  return ({ t, run, step, swing, lift }) => {
    body.rotation.set(-0.056 - 0.174 * lift, 1.31 * run * (1 - swing), 0.078 * step)
    body.position.y = 0.49 + 0.019 * Math.sin(t * 4.7) + 0.078 * lift
    reed.rotation.z = 0.122 * Math.sin(t * 4.3) - 0.214 * step
    for (let i = 0; i < 2; i++) {
      const s = pair[i]
      legs[i].position.set(0.137 * step * s, 0.092 * Math.max(0, step * s), 0)
      thumbs[i].rotation.z = -s * (0.073 * Math.sin(t * 6.3 + i) + 0.675 * swing - 0.209 * lift)
      pincers[i].rotation.set(
        -0.248 + 0.157 * Math.sin(t * 4.9 + i * 2) + 0.433 * swing - 0.561 * lift,
        -s * 0.635 * swing,
        s * 0.11 * Math.cos(5 * t),
      )
    }
  }
}

export const fauna = { butterfly, gecko, hare, crab }

// Extras are attached to the moving joint and built only for elite creatures.
export function eliteDetails(part, kind, pose) {
  if (kind === 'fox') {
    const tails = part('plumes', 0, 0.823, -0.506, ({ line, gem }) => {
      for (const s of pair)
        for (let i = 0; i < 2; i++) {
          const x = (1.14 - i * 0.41) * s,
            y = 0.79 + i * 0.56
          line(
            i ? 0xfd7223 : 0xbd1737,
            [0.134, 0.246, 0.229, 0.154],
            [
              [0, 0, 0],
              [x * 0.457, 0.269, -0.39],
              [x * 0.928, y * 0.643, -0.644],
              [x, y * 0.901, -0.661],
            ],
          )
          line(
            i ? ivory : gold,
            [0.186, 0.162, 0.004],
            [
              [x * 0.971, y * 0.786, -0.657],
              [x, y, -0.658],
              [x * 0.853, y + 0.324, -0.61],
            ],
          )
          gem(ivory, x * 0.935, y * 0.722, -0.448, 0.076, 0.147, 0.06, 0, 0, -s * 0.39)
        }
    })
    const diadem = part(
      'diadem',
      0,
      0.219,
      0.37,
      ({ gem }) => {
        gem(gold, 0, 0, 0, 0.13, 0.216, 0.08)
        gem(0xe51144, 0, 0.01, 0.038, 0.082, 0.123, 0.078)
        for (const s of pair) gem(ivory, 0.139 * s, 0.053, -0.02, 0.052, 0.177, 0.048, 0, 0, -s * 0.84)
      },
      pose.getObjectByName('head'),
    )
    return (visible, t, swing) => {
      tails.visible = diadem.visible = visible
      tails.rotation.set(
        0.13 * Math.sin(t * 3.52) + 0.29 * swing,
        0.087 * Math.cos(t * 2.75),
        0.064 * Math.sin(t * 3.1),
      )
    }
  }
  if (kind === 'golem') {
    const crest = part(
      'crown',
      0,
      0.638,
      -0.21,
      ({ gem, line }) => {
        for (const s of pair) {
          for (let i = 0; i < 3; i++) {
            const x = s * (0.665 + 0.313 * i),
              y = 0.573 - 0.178 * i
            gem(0x263c8b, x, y, 0, 0.212, 0.627 - 0.081 * i, 0.202, 0, 0, -s * (0.39 + i * 0.277))
            gem(0x45cdff, x, y + 0.091, 0.079, 0.152, 0.527 - 0.067 * i, 0.163, 0, 0, -s * (0.39 + i * 0.277))
            gem(jade, x, y + 0.113, 0.192, 0.073, 0.363 - 0.055 * i, 0.108, 0, 0, -s * (0.39 + i * 0.277))
            gem(gold, x, y - 0.055, 0.278, 0.073, 0.109, 0.051)
          }
          line(
            gold,
            [0.033],
            [
              [0, 0.72, 0.45],
              [s * 0.185, 0.979, 0.45],
              [0, 1.263, 0.45],
            ],
          )
        }
        gem(jade, 0, 0.978, 0.45, 0.109, 0.16, 0.121)
      },
      pose.getObjectByName('core'),
    )
    return (visible, t, swing) => {
      crest.visible = visible
      crest.position.y = 0.64 + 0.072 * Math.sin(3.2 * t) + 0.18 * swing
    }
  }
  if (kind === 'guardian') {
    const gate = part('sun', 0, 2.607, -0.45, ({ stamp, gem, line }) => {
      stamp(new THREE.TorusGeometry(1.814, 0.034, 5, 48), gold, 0, 0, 0)
      stamp(new THREE.TorusGeometry(1.701, 0.018, 5, 48), ivory, 0, 0, 0)
      for (let i = 0; i < 16; i++) {
        const a = (i * tau) / 16,
          x = Math.sin(a),
          y = Math.cos(a)
        gem(i % 4 ? ivory : gold, x * 1.822, y * 1.822, 0, 0.091, i % 4 ? 0.142 : 0.309, 0.079, 0, 0, -a)
        if (i % 4 === 0) gem(jade, x * 1.846, y * 1.846, 0.08, 0.058, 0.153, 0.037, 0, 0, -a)
      }
      for (const s of pair) {
        line(
          gold,
          [0.024],
          [
            [1.68 * s, 0.109, 0],
            [s * 2, -0.426, 0],
            [s * 2, -0.913, 0],
          ],
        )
        gem(jade, s * 2, -1.081, 0, 0.139, 0.307, 0.157)
      }
    })
    return (visible, t, swing) => {
      gate.visible = visible
      gate.rotation.set(-0.34, 0.128 * Math.sin(t * 2.24), 0.118 * Math.sin(t * 1.48))
      gate.position.y = 2.607 + 0.097 * Math.sin(t * 2.8) + 0.194 * swing
    }
  }
  return () => {}
}
