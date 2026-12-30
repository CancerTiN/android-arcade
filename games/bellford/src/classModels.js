import * as THREE from 'three'

// Each palette shares the same skin tone and the little bell's gold accents.
// Coat, lining, hair, collar, skin. The hats and hand props distinguish the
// professions even when the player is running away from the camera.
const skin = 0xffbf8a
export const palettes = {
  baby: [0x284d97, 0x85cded, 0x292139, 0xe73530, skin],
  warrior: [0x283852, 0xe9bd60, 0x221b29, 0xc9292e, skin],
  hunter: [0x186351, 0xabda51, 0x59352b, 0xe68c2c, skin],
  mage: [0x47399f, 0xa4c9ff, 0xd7caff, 0x9f50d5, skin],
  gunner: [0x213352, 0x5df4fb, 0xf1d6dd, 0xf3497e, skin],
  artisan: [0xa44a28, 0xf9c266, 0x472631, 0xabc9b8, skin],
  gardener: [0x77ae32, 0xfff198, 0x6d4639, 0xff604b, skin],
  billiards: [0x133734, 0xffffff, 0x332432, 0xc7224d, skin],
  chess: [0xf4ebd0, 0x6cb6b2, 0x191d32, 0x266270, skin],
  cards: [0x8b2148, 0xffcb8b, 0x512537, 0x2d1734, skin],
}
const gold = 0xffbd40,
  ivory = 0xfff1ce,
  glow = 0x61ffdc,
  ink = 0x272138
const red = 0xe63928,
  tea = 0x523138,
  lime = 0xccef59
const sides = [-1, 1],
  turn = Math.PI * 2
const boxGeometry = new THREE.BoxGeometry(1, 1, 1)
function box(brush, color, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
  brush.stamp(boxGeometry, color, x, y, z, rx, ry, rz, w, h, d)
}
function ring(brush, color, x, y, z, r, tube, rx = 0, ry = 0, rz = 0) {
  brush.stamp(new THREE.TorusGeometry(r, tube, 5, 20), color, x, y, z, rx, ry, rz)
}
function petals({ blob }, x, y, z, r) {
  for (let i = 0; i < 6; i++) {
    const a = (i * turn) / 6
    blob(
      ivory,
      x + 0.69 * r * Math.sin(a),
      y + 0.69 * r * Math.cos(a),
      z,
      r * 0.4,
      r * 0.54,
      r * 0.34,
      0,
      0,
      -a,
    )
  }
  blob(gold, x, y, z + r * 0.18, r * 0.47)
}
function star({ gem }, x, y, z, r, color = gold) {
  gem(color, x, y, z, r * 0.37, r, r * 0.24)
  gem(color, x, y, z, r, r * 0.36, r * 0.24)
}
function card(brush, x, y, z, angle, color, sign) {
  const { gem, blob } = brush
  box(brush, color, x, y, z, 0.234, 0.33, 0.034, 0, 0, angle)
  box(brush, ivory, x, y, z + 0.004, 0.219, 0.315, 0.035, 0, 0, angle)
  if (sign) {
    gem(red, x, y, z + 0.029, 0.072, 0.091, 0.014, 0, 0, angle)
  } else {
    for (const s of sides) blob(ink, x + s * 0.04, y + 0.024, z + 0.029, 0.049, 0.05, 0.016)
    gem(ink, x, y - 0.027, z + 0.029, 0.069, 0.073, 0.014)
  }
}

// Millinery painted in head-local space. The brim is open at the front to
// keep the eyes legible at the game's high camera angle.
export function crown(job, brush) {
  const { blob, gem, line, trunk } = brush
  const [coat, trim, , accent] = palettes[job]
  if (job === 'warrior') {
    blob(coat, 0, 0.215, -0.06, 0.572, 0.485, 0.569)
    trunk(gold, 0, 0.221, -0.043, 0.567, 0.578, 0.075, 0.997)
    trunk(0x5e758b, 0, 0.278, -0.043, 0.561, 0.574, 0.051)
    for (const s of sides) {
      blob(coat, s * 0.516, 0.022, -0.093, 0.102, 0.277, 0.299)
      line(
        gold,
        [0.025, 0.096, 0.003],
        [
          [0, 0.287, 0.54],
          [s * 0.29, 0.421, 0.437],
          [s * 0.53, 0.714, 0.274],
        ],
      )
      for (let i = 0; i < 3; i++) blob(gold, s * 0.606, 0.095 - i * 0.104, -0.06, 0.031)
    }
    gem(gold, 0, 0.402, 0.505, 0.161, 0.267, 0.111, 0.26)
    gem(red, 0, 0.415, 0.575, 0.081, 0.142, 0.087, 0.26)
    line(
      0xce242d,
      [0.124, 0.136, 0.104, 0.008],
      [
        [0, 0.663, -0.107],
        [0, 0.876, -0.297],
        [0, 0.749, -0.676],
        [0.035, 0.418, -0.937],
      ],
    )
    line(
      0xff7737,
      [0.029, 0.032, 0.007],
      [
        [0.029, 0.786, -0.108],
        [0.026, 0.996, -0.357],
        [0.033, 0.796, -0.745],
      ],
    )
    trunk(gold, 0, 0.663, -0.109, 0.138, 0.177, 0.081)
  } else if (job === 'hunter') {
    blob(0x267853, 0, 0.201, -0.168, 0.598, 0.5, 0.552)
    for (const s of sides) {
      blob(coat, s * 0.447, 0.042, -0.086, 0.126, 0.299, 0.283)
      gem(coat, s * 0.394, 0.553, -0.193, 0.186, 0.361, 0.181, -0.368, 0, -s * 0.418)
      gem(lime, s * 0.421, 0.614, -0.087, 0.087, 0.218, 0.118, -0.368, 0, -s * 0.418)
      for (let i = 0; i < 3; i++)
        blob(
          i === 0 ? lime : 0x6faf36,
          s * (0.115 + i * 0.141),
          0.469 - i * 0.048,
          0.314 - i * 0.041,
          0.107,
          0.245,
          0.089,
          0,
          0.211 * s,
          -s * 0.806,
        )
    }
    gem(gold, 0, 0.343, 0.465, 0.118, 0.177, 0.063, -0.112)
    gem(0x22693b, 0, 0.343, 0.502, 0.067, 0.113, 0.052)
    line(
      lime,
      [0.092, 0.105, 0.001],
      [
        [0, 0.571, -0.376],
        [0.017, 0.566, -0.667],
        [0.011, 0.281, -0.932],
      ],
    )
  } else if (job === 'mage') {
    trunk(0x8354cc, 0, 0.251, -0.074, 0.597, 0.824, 0.138)
    trunk(gold, 0, 0.201, -0.074, 0.827, 0.828, 0.042)
    line(
      coat,
      [0.551, 0.373, 0.19, 0.004],
      [
        [0, 0.255, -0.085],
        [0.023, 0.607, -0.11],
        [0.25, 0.916, -0.204],
        [0.631, 0.843, -0.267],
      ],
      14,
    )
    trunk(accent, 0, 0.41, -0.076, 0.486, 0.558, 0.131)
    trunk(gold, 0, 0.481, -0.076, 0.482, 0.5, 0.032)
    star(brush, 0.095, 0.492, 0.433, 0.167)
    star(brush, -0.18, 0.65, 0.243, 0.065, ivory)
    star(brush, 0.312, 0.762, 0.128, 0.058)
    star(brush, 0.64, 0.729, -0.257, 0.118)
    for (let i = 0; i < 8; i++) {
      const a = (i * turn) / 8
      gem(trim, 0.655 * Math.sin(a), 0.291, -0.074 + 0.655 * Math.cos(a), 0.056, 0.049, 0.056)
    }
  } else if (job === 'gunner') {
    // A pinwheel halo and two lacquered ear ornaments echo the floating orrery.
    ring(brush, glow, 0, 0.542, -0.257, 0.601, 0.027, Math.PI / 2)
    ring(brush, accent, 0, 0.566, -0.257, 0.479, 0.047, Math.PI / 2)
    for (const s of sides) {
      blob(coat, s * 0.483, 0.073, -0.04, 0.165, 0.263, 0.223)
      ring(brush, accent, s * 0.605, 0.076, -0.04, 0.137, 0.049, 0, Math.PI / 2)
      gem(trim, s * 0.632, 0.076, -0.04, 0.075, 0.124, 0.115)
      gem(coat, s * 0.496, 0.478, -0.217, 0.123, 0.412, 0.125, -0.583, 0, -s * 0.418)
      gem(trim, s * 0.534, 0.525, -0.144, 0.081, 0.284, 0.087, -0.583, 0, -s * 0.418)
      blob(0xe3a3c3, s * 0.33, -0.09, -0.441, 0.164, 0.443, 0.156, 0.728, 0, s * 0.336)
    }
    gem(accent, 0, 0.35, 0.425, 0.147, 0.164, 0.062)
    gem(glow, 0, 0.35, 0.452, 0.092, 0.098, 0.055)
  } else if (job === 'artisan') {
    blob(0xb54d2b, -0.018, 0.346, -0.055, 0.579, 0.342, 0.528)
    trunk(0xf39e27, 0, 0.238, -0.064, 0.548, 0.551, 0.154)
    trunk(tea, 0, 0.324, -0.053, 0.559, 0.562, 0.064)
    for (const s of sides) {
      blob(tea, s * 0.227, 0.361, 0.395, 0.244, 0.186, 0.101)
      ring(brush, gold, s * 0.227, 0.361, 0.458, 0.147, 0.041)
      blob(0x1c8192, s * 0.227, 0.361, 0.498, 0.137, 0.137, 0.048)
      blob(0xfffebf, s * 0.227 - 0.058, 0.421, 0.533, 0.048, 0.026, 0.022, 0, 0, 0.514)
      blob(gold, s * 0.547, 0.307, 0.007, 0.055)
    }
    line(
      0xfda02b,
      [0.094, 0.098, 0.004],
      [
        [0.406, 0.324, -0.137],
        [0.631, 0.456, -0.173],
        [0.772, 0.401, -0.149],
      ],
    )
  } else if (job === 'gardener') {
    trunk(0xe2a04e, 0, 0.267, -0.048, 0.588, 0.808, 0.109)
    trunk(0x976636, 0, 0.214, -0.048, 0.828, 0.829, 0.034)
    blob(0xf4c064, 0, 0.372, -0.054, 0.552, 0.348, 0.527)
    trunk(accent, 0, 0.409, -0.048, 0.539, 0.564, 0.116)
    for (let i = 0; i < 3; i++)
      ring(brush, 0xe5a741, 0, 0.513 + i * 0.078, -0.062, 0.493 - 0.105 * i, 0.015, Math.PI / 2)
    petals(brush, 0.302, 0.408, 0.457, 0.167)
    petals(brush, 0.488, 0.391, 0.316, 0.091)
    for (const s of sides) {
      blob(0x76b82e, 0.304 + s * 0.182, 0.451, 0.392, 0.101, 0.191, 0.067, 0, 0, -s * 0.705)
      for (let i = 0; i < 3; i++)
        blob(0x633329, s * (0.446 + i * 0.03), -0.086 - i * 0.146, -0.022, 0.101, 0.127, 0.117)
      blob(accent, s * 0.53, -0.393, -0.01, 0.114, 0.054, 0.129)
    }
  } else if (job === 'billiards') {
    blob(0x167569, 0, 0.305, -0.092, 0.541, 0.385, 0.53)
    trunk(coat, 0, 0.28, -0.048, 0.536, 0.553, 0.109)
    blob(0x145649, 0, 0.247, 0.347, 0.549, 0.049, 0.367, -0.065)
    blob(ivory, 0, 0.678, -0.047, 0.059)
    for (const s of sides)
      line(
        ivory,
        [0.013],
        [
          [0, 0.686, -0.053],
          [s * 0.311, 0.539, 0.221],
          [s * 0.4, 0.326, 0.303],
        ],
      )
    eightBall(brush, 0, 0.477, 0.387, 0.166)
  } else if (job === 'chess') {
    trunk(0x285969, 0, 0.386, -0.065, 0.28, 0.497, 0.217)
    trunk(0x20354b, 0, 0.579, -0.068, 0.243, 0.353, 0.331)
    trunk(trim, 0, 0.694, -0.062, 0.302, 0.299, 0.067)
    gem(gold, 0, 0.426, 0.394, 0.119, 0.194, 0.057)
    gem(glow, 0, 0.431, 0.432, 0.063, 0.114, 0.034)
    for (const s of sides) {
      box(brush, ink, s * 0.538, 0.465, -0.084, 0.427, 0.068, 0.138, 0, 0, s * 0.127)
      blob(trim, s * 0.747, 0.493, -0.09, 0.081, 0.063, 0.079)
      blob(ink, s * 0.274, -0.179, -0.384, 0.204, 0.58, 0.189, 0.321, 0, -s * 0.166)
      blob(gold, s * 0.421, -0.11, 0.136, 0.04, 0.09, 0.037)
    }
  } else if (job === 'cards') {
    trunk(ink, 0, 0.3, -0.072, 0.713, 0.719, 0.064)
    trunk(gold, 0, 0.275, -0.072, 0.723, 0.726, 0.021)
    trunk(0x37233c, 0, 0.539, -0.056, 0.532, 0.457, 0.426)
    trunk(0x9e2547, 0, 0.413, -0.055, 0.497, 0.479, 0.164)
    trunk(gold, 0, 0.747, -0.056, 0.529, 0.536, 0.034)
    trunk(0x411e38, 0, 0.764, -0.056, 0.491, 0.501, 0.026)
    card(brush, 0.167, 0.556, 0.48, -0.32, ink, true)
    for (const s of sides) blob(coat, s * 0.435, -0.093, -0.182, 0.14, 0.32, 0.164, 0.145)
    star(brush, -0.172, 0.418, 0.447, 0.091)
  }
}

function eightBall(brush, x, y, z, r) {
  brush.blob(0x171929, x, y, z, r)
  brush.blob(ivory, x, y + 0.15 * r, z + 0.85 * r, 0.562 * r, 0.577 * r, 0.173 * r)
  for (const s of sides) ring(brush, ink, x, y + (0.147 + s * 0.188) * r, z + 1.034 * r, 0.157 * r, 0.067 * r)
}

export function uniform(job, brush) {
  const { blob, trunk, gem, line } = brush
  if (job === 'warrior') {
    for (let i = 0; i < 3; i++) {
      trunk(i === 0 ? 0x671d30 : 0x345472, 0, 0.317 + i * 0.078, 0, 0.359, 0.384, 0.094, 0.878)
      trunk(gold, 0, 0.272 + i * 0.078, 0, 0.387, 0.389, 0.023, 0.879)
    }
    for (const s of sides) {
      for (let i = 0; i < 3; i++) {
        blob(i % 2 ? gold : 0x617387, s * (0.392 - 0.024 * i), 0.457 + i * 0.044, 0, 0.219, 0.106, 0.261)
      }
      gem(0xfec454, s * 0.465, 0.542, 0.211, 0.086, 0.116, 0.084)
    }
    gem(red, 0, 0.372, 0.328, 0.11, 0.126, 0.044)
  } else if (job === 'hunter') {
    for (const s of sides)
      for (let i = 0; i < 5; i++) {
        const a = i * 0.607
        blob(
          i % 2 ? 0x2f9055 : 0x85c032,
          s * (0.28 + 0.075 * Math.sin(a)),
          0.39,
          0.253 * Math.cos(a),
          0.111,
          0.294,
          0.121,
          0.314 * Math.cos(a),
          a,
          s * 0.597,
        )
      }
    gem(gold, 0, 0.474, 0.33, 0.112, 0.139, 0.043)
  } else if (job === 'mage' || job === 'chess') {
    const [coat, trim] = palettes[job]
    trunk(coat, 0, 0.091, 0, 0.347, 0.451, 0.531, 0.812)
    trunk(trim, 0, -0.128, 0, 0.439, 0.451, 0.077, 0.82)
    trunk(gold, 0, -0.174, 0, 0.463, 0.468, 0.023, 0.821)
    for (const s of sides) gem(gold, s * 0.185, -0.019, 0.308, 0.057, 0.14, 0.056)
  } else if (job === 'gunner') {
    for (const s of sides) {
      gem(0xff4487, s * 0.318, 0.248, -0.293, 0.161, 0.449, 0.106, 0.775, 0, s * 0.508)
      gem(glow, s * 0.365, 0.24, -0.407, 0.119, 0.419, 0.081, 0.765, 0, s * 0.524)
    }
  } else if (job === 'gardener' || job === 'artisan') {
    blob(job === 'artisan' ? tea : ivory, 0, 0.228, 0.262, 0.24, 0.327, 0.077)
    for (const s of sides) blob(gold, s * 0.167, 0.374, 0.319, 0.029)
    const fruit = job === 'gardener'
    if (fruit) petals(brush, 0, 0.257, 0.351, 0.087)
    else box(brush, 0xa65c33, 0, 0.18, 0.34, 0.279, 0.171, 0.032)
    trunk(0xaa6137, 0, 0.276, -0.403, 0.331, 0.283, 0.531)
    for (let i = 0; i < 4; i++)
      trunk(0xe29a54, 0, 0.151 + i * 0.13, -0.403, 0.319 + i * 0.012, 0.319 + i * 0.012, 0.032)
    for (let i = 0; i < 5; i++) {
      const x = 0.227 * Math.sin((i * turn) / 5),
        z = -0.423 + 0.206 * Math.cos((i * turn) / 5)
      if (fruit) blob(i % 2 ? 0xff4740 : 0xffad20, x, 0.597, z, 0.13)
      else trunk(i % 2 ? ivory : 0xd49c69, x, 0.573, z, 0.067, 0.067, 0.625 - i * 0.051, 1, 0.33, 0, -x)
    }
  } else if (job === 'billiards' || job === 'cards') {
    gem(ivory, 0, 0.386, 0.246, 0.167, 0.23, 0.056)
    for (const s of sides) {
      gem(job === 'cards' ? gold : red, 0.087 * s, 0.501, 0.303, 0.109, 0.084, 0.064)
      for (let i = 0; i < 2; i++) blob(gold, 0.113 * s, 0.274 + i * 0.082, 0.272, 0.023)
    }
  }
}

// The upgrade ribbons, gems and aura follow the focal point of each prop.
export const focusHeight = {
  baby: 0.326,
  warrior: 0.112,
  hunter: 0.373,
  mage: 0.727,
  gunner: 0.373,
  artisan: 0.48,
  gardener: 0.509,
  billiards: 0.777,
  chess: 0.435,
  cards: 0.35,
}

export function prop(job, brush) {
  const { blob, trunk, line, gem } = brush
  const y = focusHeight[job]
  if (job === 'baby') {
    trunk(tea, 0, 0.069, 0, 0.044, 0.054, 0.411)
    trunk(red, 0, 0.158, 0, 0.106, 0.074, 0.075)
    trunk(gold, 0, 0.308, 0, 0.123, 0.19, 0.186)
    blob(gold, 0, 0.395, 0, 0.136, 0.104, 0.136)
    trunk(0xffea8a, 0, 0.222, 0, 0.212, 0.212, 0.052)
    ring(brush, gold, 0, 0.495, 0, 0.06, 0.029)
    for (const s of sides) blob(red, s * 0.154, 0.143, 0, 0.157, 0.069, 0.074, 0, 0, 0.246 * s)
  } else if (job === 'warrior') {
    blob(0x9b2430, 0, 0.01, 0, 0.176, 0.169, 0.18)
    for (const s of sides) trunk(gold, 0, 0.107 * s, 0, 0.163, 0.166, 0.043)
    gem(0xff8b39, 0, 0.046, 0.169, 0.09, 0.113, 0.054)
  } else if (job === 'hunter') {
    // A cluster of leaves tightens around a luminous seed during a charge.
    for (const s of sides) {
      line(
        0x46873d,
        [0.061, 0.105, 0.005],
        [
          [0, 0, 0],
          [0.245 * s, 0.324, 0],
          [0.193 * s, 0.63, -0.063],
        ],
      )
      line(
        lime,
        [0.021, 0.033, 0.002],
        [
          [0, 0.072, 0.067],
          [0.229 * s, 0.316, 0.089],
          [0.221 * s, 0.584, 0.042],
        ],
      )
    }
    gem(0xfcf159, 0, y, 0, 0.117, 0.214, 0.119)
  } else if (job === 'mage') {
    trunk(0x463071, 0, -0.074, 0, 0.053, 0.046, 1.234)
    for (const h of [-0.65, 0.164, 0.519]) trunk(gold, 0, h, 0, 0.071, 0.079, 0.064)
    ring(brush, gold, 0, y, 0, 0.214, 0.039)
    star(brush, 0, y, 0, 0.162, ivory)
  } else if (job === 'gunner') {
    ring(brush, 0xf55897, 0, y, 0, 0.291, 0.047, 0.17)
    ring(brush, 0x42dce8, 0, y, 0, 0.335, 0.034, 1.081, -0.23)
    gem(glow, 0, y, 0, 0.188, 0.228, 0.173, 0, 0.298, 0.3)
  } else if (job === 'artisan') {
    trunk(tea, 0, 0.09, 0, 0.072, 0.059, 0.694)
    box(brush, 0x975843, 0, y, 0, 0.481, 0.293, 0.293)
    for (const s of sides) box(brush, gold, s * 0.191, y, 0, 0.058, 0.314, 0.314)
    gem(glow, 0, y, 0.156, 0.078, 0.093, 0.03)
  } else if (job === 'gardener') {
    line(
      tea,
      [0.045, 0.022],
      [
        [0, -0.217, 0],
        [0, 0.296, 0],
        [0.038, 0.688, 0],
      ],
    )
    blob(0xff912f, 0, y, 0, 0.193, 0.187, 0.195)
    for (const s of sides) blob(0x84d23d, s * 0.146, 0.644, 0, 0.096, 0.214, 0.054, 0, 0, -1.017 * s)
  } else if (job === 'billiards') {
    trunk(0xf4c17d, 0, 0.152, 0, 0.018, 0.046, 1.494)
    trunk(tea, 0, -0.265, 0, 0.034, 0.052, 0.675)
    trunk(0x43f1ff, 0, 0.879, 0, 0.025, 0.026, 0.063)
  } else if (job === 'chess') {
    for (let i = -3; i <= 3; i++) {
      const a = 0.235 * i
      box(brush, ivory, 0.395 * Math.sin(a), 0.395 * Math.cos(a), 0, 0.149, 0.418, 0.018, 0, 0, -a)
      line(
        tea,
        [0.012],
        [
          [0, 0, 0.015],
          [0.595 * Math.sin(a), 0.595 * Math.cos(a), 0.015],
        ],
      )
      blob(i % 2 ? ink : 0x4f9782, 0.504 * Math.sin(a), 0.504 * Math.cos(a), 0.022, 0.046, 0.051, 0.021)
    }
    blob(gold, 0, 0.024, 0, 0.068)
  } else if (job === 'cards') {
    for (let i = -2; i <= 2; i++)
      card(brush, 0.32 * Math.sin(i * 0.437), 0.32 * Math.cos(i * 0.437), i * 0.042, -i * 0.437, tea, i % 2)
  }
}

export function jobMotion(job, part, torso, arms, staff) {
  const shield =
    job === 'warrior' &&
    part('guard', 0.582, 0.948, 0.317, (brush) => {
      const { blob, gem, line } = brush
      blob(0x24324a, 0, 0, 0, 0.466, 0.521, 0.098)
      ring(brush, gold, 0, 0, 0.036, 0.447, 0.047)
      ring(brush, red, 0, 0, 0.093, 0.336, 0.041)
      for (let i = 0; i < 8; i++) {
        const a = (i * turn) / 8
        gem(gold, 0.249 * Math.sin(a), 0.249 * Math.cos(a), 0.124, 0.064, 0.197, 0.047, 0, 0, -a)
      }
      gem(red, 0, 0, 0.154, 0.179, 0.21, 0.082)
      gem(ivory, 0, 0, 0.213, 0.061, 0.131, 0.039)
    })
  const orbit =
    ['mage', 'gunner', 'hunter', 'chess'].includes(job) &&
    part(
      'orbit',
      0,
      focusHeight[job],
      0,
      (brush) => {
        const { blob, gem, line } = brush
        if (job === 'mage') {
          gem(0x5af9ff, 0, 0.381, 0, 0.132, 0.172, 0.101)
          line(
            0xff5729,
            [0.14, 0.093, 0.002],
            [
              [-0.358, -0.101, 0],
              [-0.43, 0.034, 0],
              [-0.404, 0.144, 0],
            ],
          )
          blob(0xffd047, -0.346, -0.087, 0.076, 0.061, 0.097, 0.051)
          line(
            0xffdd39,
            [0.043],
            [
              [0.421, 0.097, 0],
              [0.307, -0.069, 0],
              [0.437, -0.065, 0],
              [0.294, -0.259, 0],
            ],
          )
        } else if (job === 'gunner') {
          for (let i = 0; i < 5; i++) {
            const a = (i * turn) / 5
            gem(
              i % 2 ? 0xffabda : glow,
              0.419 * Math.sin(a),
              0.419 * Math.cos(a),
              0,
              0.052,
              0.091,
              0.081,
              0,
              0,
              -a,
            )
          }
        } else if (job === 'hunter') {
          ring(brush, lime, 0, 0, 0, 0.273, 0.021)
          for (const s of sides) gem(0xffe369, 0, s * 0.266, 0, 0.049, 0.086, 0.044)
        } else {
          for (const s of sides) blob(s < 0 ? ink : ivory, s * 0.377, 0, 0, 0.111, 0.111, 0.096)
        }
      },
      staff,
    )
  const ball =
    job === 'billiards' && part('billiard', 0.517, 0.935, 0.23, (b) => eightBall(b, 0, 0, 0, 0.195))
  return ({ t, step, swing, charge, attack }) => {
    if (orbit) {
      orbit.rotation.z = t * (job === 'gunner' ? 3.75 : 1.49)
      orbit.scale.setScalar(1 + swing * 0.22)
      if (job === 'hunter') {
        orbit.visible = charge > 0 || swing > 0.05
        orbit.scale.setScalar(1.58 - charge * 0.86 + swing * 0.34)
      }
    }
    if (orbit && job === 'gunner') staff.rotation.y += 0.41 * Math.sin(t * 3)
    if (shield) {
      shield.position.set(0.512 - 0.367 * swing, 0.929 + 0.159 * swing + 0.071 * step, 0.364 + 0.421 * swing)
      shield.rotation.set(-0.423 + 0.296 * swing, 0.551 - 1.08 * swing, 0.094 * step - 0.42 * swing)
      arms[1].rotation.set(-0.857 - swing, 0.651 * swing, 0.574 - 0.661 * swing)
      torso.rotation.y = 0.761 * swing
      staff.rotation.z = 1.054 * swing
    } else if (job === 'hunter') {
      arms[0].rotation.x -= 0.819 * charge
      arms[1].rotation.x -= 1.35 * charge
      torso.rotation.y += 0.476 * charge
      staff.rotation.set(0.178 + 0.94 * swing - 0.389 * charge, -0.39, 0.388 + 0.267 * charge)
    } else if (job === 'mage') {
      staff.rotation.z = 0.35 + 0.09 * Math.sin(t * 2)
    } else if (job === 'artisan') {
      staff.rotation.x += 1.212 * swing * attack
    } else if (ball) {
      staff.rotation.set(0.187 + 1.207 * swing, 0.441, 0.224 - 0.21 * swing)
      ball.position.set(0.518, 0.955 + 0.093 * Math.sin(t * 3) + 0.264 * swing, 0.27 + 0.342 * swing)
      arms[1].rotation.set(-0.83 - 0.488 * swing, 0, 0.583)
    } else if (job === 'chess' || job === 'cards') {
      staff.rotation.set(0.071 + 0.465 * swing, -0.239, 0.135 + 0.095 * Math.cos(3 * t) + 0.608 * swing)
      staff.scale.setScalar(1 + 0.173 * swing)
    }
    staff.position.set(0, -0.4, 0.026).applyQuaternion(arms[0].quaternion).add(arms[0].position)
  }
}
