// Map artwork and markers share a single north-up projection. These canvas
// dimensions are logical pixels, independent of the CSS size of each map.
import { objective, zones, stops } from './content.js'
import { mailTarget } from './chronicle.js'
import { pathLines } from './worldGround.js'

const W = 1040,
  H = 800,
  TAU = 2 * Math.PI,
  ink = '#143f3e',
  ivory = '#fff2ca',
  gilt = '#edc473'
const labels = {
  village: [256, 409],
  mine: [242, 151],
  woods: [550, 127],
  ridge: [890, 333],
  field: [589, 451],
  lake: [879, 44],
  vale: [779, 388],
  shore: [784, 675],
}
const labelWidth = (key) => zones[key].name.length * 28 + 37
const toScreen = (p) => [520 + p.x * 10, 400 + p.z * 10]
const questPins = new WeakMap()
const drawnLabels = new WeakMap()
let artwork

export function mapPos(canvas, clientX, clientY) {
  const r = canvas.getBoundingClientRect()
  const u = (W * (clientX - r.left)) / r.width,
    v = (H * (clientY - r.top)) / r.height
  // Both the object and its offset star take you within interaction range.
  for (const [sx, sy, radius, point] of questPins.get(canvas) ?? []) {
    if (Math.hypot(u - sx, v - sy) <= radius) return { x: point.x, z: point.z }
  }
  // The calligraphy sits above the landmarks so it won't cover their tokens.
  // A click on a name should take you to the landmark itself.
  for (const [key, [x, y]] of Object.entries(drawnLabels.get(canvas) ?? labels)) {
    if (Math.abs(u - x) <= labelWidth(key) / 2 && Math.abs(v - y) <= 21.5)
      return { x: zones[key].x, z: zones[key].z }
  }
  return { x: u / 10 - 52, z: v / 10 - 40 }
}

function line(c, color, width, points, fill = false) {
  c.beginPath()
  for (const [x, y] of points) c.lineTo(x, y)
  if (fill) {
    c.closePath()
    c.fillStyle = color
    c.fill()
  } else {
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke()
  }
}
function dot(c, x, y, r, color, ry = r) {
  c.beginPath()
  c.ellipse(x, y, r, ry, 0, 0, TAU)
  c.fillStyle = color
  c.fill()
}
function write(c, word, x, y, size, color) {
  c.fillStyle = color
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.font = 'bold ' + size + 'px "Songti SC","STSong","Noto Serif CJK SC",serif'
  c.fillText(word, x, y)
}

// The ice and the pools are walkable. Pale borders and hairline cracks
// distinguish them from the strong, paired banks of the main river.
function easternValleys(c, random) {
  const edge = Array.from({ length: 88 }, (_, i) => {
    const a = (i * TAU) / 88,
      d = 1.05 + 0.07 * Math.sin(a * 5) + 0.04 * Math.cos(a * 9)
    return [870 + 95 * d * Math.cos(a), 60 + 54 * d * Math.sin(a)]
  })
  const ice = c.createLinearGradient(0, 0, 0, 119)
  ice.addColorStop(0, '#6597a3')
  ice.addColorStop(1, '#b9edef')
  line(c, '#789ba3', 14, edge)
  line(c, '#fffde9', 10, edge)
  line(c, ice, 0, edge, true)
  for (let i = 0; i < 52; i++) {
    const x = 784 + 164 * random(),
      y = 17 + 72 * random()
    line(c, '#ffffff91', 1 + random() * 2, [
      [x, y],
      [x + 5 + 12 * random(), y - 2],
    ])
  }
  for (const [x, y, s] of [
    [804, 99, 1],
    [943, 103, -1],
  ]) {
    line(c, '#59969aab', 1.7, [
      [x, y],
      [x + 10 * s, y - 19],
      [x + 31 * s, y - 22],
      [x + 28 * s, y - 36],
    ])
    line(c, '#fffef4', 2, [
      [x, y],
      [x + 11 * s, y - 17],
      [x + 30 * s, y - 20],
    ])
    line(c, '#50839c98', 1.4, [
      [x + 10 * s, y - 19],
      [x - 1 * s, y - 29],
    ])
  }
  for (const [x, y, s] of [
    [742, 56, 17],
    [761, 89, 12],
    [793, 135, 18],
    [744, 124, 23],
    [770, 132, 18],
    [976, 82, 17],
    [995, 99, 27],
    [965, 120, 21],
    [1028, 113, 23],
    [1012, 133, 18],
  ]) {
    line(c, ink, 3, [
      [x, y],
      [x, y - s],
    ])
    for (const k of [0, 1, 2]) {
      const w = (0.61 - 0.104 * k) * s,
        v = y - s * (0.18 + k * 0.38)
      line(
        c,
        '#37626a',
        0,
        [
          [x - w, v],
          [x, v - s * 0.94],
          [x + w, v],
        ],
        true,
      )
      line(
        c,
        '#f6fff3',
        0,
        [
          [x - w * 0.77, v - s * 0.26],
          [x, v - s],
          [x + w * 0.59, v - s * 0.29],
          [x, v - s * 0.43],
        ],
        true,
      )
    }
  }

  // Contour rows, a split-rail fence and small haystacks at the old farm.
  c.save()
  c.translate(923, 483)
  c.rotate(-0.102)
  c.fillStyle = '#b57f42'
  c.fillRect(-56, -36, 112, 72)
  for (let i = -4; i < 5; i++) {
    const y = i * 7.7
    line(c, '#eec366', 5, [
      [-53, y],
      [52, y],
    ])
    for (let j = 0; j < 16; j++) {
      const x = j * 6.7 - 51
      line(c, random() < 0.33 ? '#9b8736' : '#fff0a3', 1.4, [
        [x, y],
        [x - 2, y - 4 - random() * 3],
      ])
    }
  }
  for (const s of [-1, 1]) {
    const y = s * 39
    line(c, '#76492e', 2.5, [
      [-57, y],
      [57, y],
    ])
    for (let x = -56; x <= 56; x += 16)
      line(c, '#623f2b', 3, [
        [x, y + 3],
        [x, y - 6],
      ])
  }
  c.restore()
  for (const [x, y] of [
    [991, 477],
    [977, 496],
    [1000, 492],
  ]) {
    dot(c, x, y, 12, '#806235', 6)
    dot(c, x, y - 7, 11, '#e19838', 11)
    dot(c, x - 1, y - 10, 8, '#ffde79', 10)
    line(c, '#97542a', 2, [
      [x - 9, y - 8],
      [x + 9, y - 8],
    ])
  }
  // Shallow tidal pools edged with cattails.
  for (const [x, y, r] of [
    [790, 570, 15],
    [860, 680, 21],
    [880, 560, 12],
    [930, 600, 26],
    [820, 720, 16],
    [960, 740, 23],
  ]) {
    dot(c, x, y, r * 1.34, '#e6c881', r * 0.65)
    dot(c, x, y, r * 1.19, '#799669', r * 0.55)
    dot(c, x, y, r, '#68acaa', r * 0.46)
    line(c, '#fff3c2', 2, [
      [x - r * 0.48, y + 1],
      [x + r * 0.27, y + 1],
    ])
    for (const s of [-1, 1]) {
      const u = x + s * r * 0.9
      for (let k = -2; k <= 2; k++) {
        const dx = k * 4,
          h = 7 + random() * 17
        line(c, k % 2 ? '#457351' : '#938728', 2.6, [
          [u + dx * 0.48, y - 2],
          [u + dx, y - h],
        ])
        if (k % 2)
          line(c, '#974227', 4, [
            [u + dx, y - h],
            [u + dx - 1, y - h - 5],
          ])
      }
    }
  }
  for (const [width, color] of [
    [47, '#e3ab64'],
    [41, '#fff2c1'],
    [35, '#67aba8'],
  ]) {
    line(
      c,
      color,
      width,
      Array.from({ length: 35 }, (_, i) => [1046 + 6 * Math.sin(i * 0.55), 557 + i * 8]),
    )
  }
}

function village(c) {
  const rect = (x, y, w, h, color) => {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  // Brick church tower, brass clock face and a gilded weather vane.
  const wood = '#733c2d',
    brick = '#a34832'
  dot(c, 121, 500, 36, '#79522966', 8)
  rect(96, 465, 46, 34, wood)
  rect(99, 465, 40, 31, ivory)
  line(
    c,
    brick,
    0,
    [
      [90, 467],
      [109, 439],
      [134, 442],
      [148, 467],
    ],
    true,
  )
  rect(106, 437, 26, 62, wood)
  rect(109, 437, 20, 59, '#fbe4ac')
  line(
    c,
    ink,
    0,
    [
      [98, 439],
      [110, 419],
      [119, 386],
      [127, 418],
      [140, 439],
    ],
    true,
  )
  line(
    c,
    '#4c7972',
    0,
    [
      [101, 437],
      [111, 419],
      [119, 386],
      [119, 437],
    ],
    true,
  )
  line(c, wood, 2, [
    [119, 398],
    [119, 377],
  ])
  line(
    c,
    brick,
    0,
    [
      [119, 377],
      [136, 382],
      [119, 387],
    ],
    true,
  )
  dot(c, 119, 394, 3.8, '#f8bd39')
  rect(104, 460, 30, 3, wood)
  dot(c, 119, 450, 10.5, ink)
  dot(c, 119, 450, 8.3, gilt)
  dot(c, 119, 450, 7.2, ivory)
  line(c, ink, 1.8, [
    [119, 444],
    [119, 450],
    [123, 452],
  ])
  dot(c, 119, 486, 6.5, wood)
  rect(112.5, 486, 13, 12, wood)
  rect(117, 468, 4, 8, ink)

  function house(x, y, roof) {
    rect(x - 21, y - 23, 42, 23, wood)
    rect(x - 18, y - 24, 36, 21, ivory)
    rect(x - 5, y - 16, 10, 15, wood)
    for (const s of [-1, 1]) {
      rect(x + s * 13 - 3, y - 15, 6, 8, ink)
      rect(x + s * 13 - 2, y - 14, 4, 6, gilt)
    }
    rect(x + 10, y - 43, 6, 13, wood)
    const gable = [
      [x - 26, y - 20],
      [x - 14, y - 36],
      [x + 15, y - 36],
      [x + 25, y - 20],
      [x - 26, y - 20],
    ]
    line(c, roof, 0, gable, true)
    line(c, wood, 2, gable)
    for (let k = -2; k <= 2; k++)
      line(c, '#ffebbd56', 1.3, [
        [x + 6 * k, y - 34],
        [x + 8 * k, y - 23],
      ])
  }
  house(205, 502, '#315461')
  house(303, 486, '#b65232')
  house(175, 617, '#608858')
  house(826, 466, '#ad5235')
  // Post box and striped market tents.
  rect(154, 536, 5, 19, wood)
  rect(143, 524, 27, 18, brick)
  rect(141, 521, 31, 4, wood)
  rect(147, 527, 19, 12, ivory)
  line(c, wood, 1.6, [
    [147, 528],
    [156.5, 534],
    [166, 528],
  ])
  for (const [x, y, tint] of [
    [105, 629, brick],
    [73, 666, '#3e6473'],
    [185, 679, '#b5772a'],
  ]) {
    rect(x - 19, y - 17, 38, 17, wood)
    rect(x - 16, y - 15, 32, 10, '#f3bc61')
    for (let i = -3; i <= 3; i++) {
      const u = x + i * 6
      const dye = i % 2 ? ivory : tint
      line(
        c,
        dye,
        0,
        [
          [u - 3, y - 15],
          [x + (i - 0.5) * 4, y - 29],
          [x + (i + 0.5) * 4, y - 29],
          [u + 3, y - 15],
        ],
        true,
      )
      dot(c, u, y - 15, 3.1, dye)
    }
  }
}

function background() {
  const tile = document.createElement('canvas')
  tile.width = W
  tile.height = H
  const c = tile.getContext('2d')
  c.lineJoin = c.lineCap = 'round'
  let seed = 6823
  const random = () => ((seed = Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const wash = (x, y, r, color) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, color)
    g.addColorStop(1, color.slice(0, 7) + '00')
    c.fillStyle = g
    c.fillRect(x - r, y - r, r * 2, r * 2)
  }
  c.fillStyle = '#eddbab'
  c.fillRect(0, 0, W, H)
  wash(237, 273, 340, '#75a6a8dc')
  wash(623, 222, 246, '#ed91699f')
  wash(212, 516, 235, '#a5bd77bd')
  wash(900, 237, 255, '#6e9c9bd9')
  wash(696, 564, 258, '#ffc25399')
  wash(871, 35, 245, '#c9e9f5ff')
  wash(920, 485, 197, '#d0b245b8')
  wash(896, 668, 223, '#75b5a2c9')
  for (let i = 0; i < 2100; i++) {
    const x = random() * W,
      y = random() * H,
      r = 5 + random() * 22
    dot(c, x, y, r, random() > 0.47 ? '#fff4d51e' : '#86985e0d', r * 0.46)
  }
  // Brush mountain ridges. The illuminated flank gets pale dry-brush lines.
  function mountain(x, y, w, h) {
    const apex = (random() - 0.5) * w * 0.48
    const ridge = []
    for (let i = -12; i <= 12; i++) {
      const t = Math.abs(i / 12),
        slope = 1 - Math.pow(t, 0.76)
      ridge.push([x + (w * i) / 12 + apex * (1 - t), y - (slope + (random() - 0.5) * 0.093) * h])
    }
    const g = c.createLinearGradient(0, y - h, 0, y + 15)
    g.addColorStop(0, '#2e6561')
    g.addColorStop(0.63, '#639081')
    g.addColorStop(1, '#9cba9400')
    line(c, g, 0, [...ridge, [x + w, y + 28], [x - w, y + 28]], true)
    line(c, '#254d4ac4', 1.6, ridge)
    for (let j = 1; j < 24; j++) {
      const [u, v] = ridge[j]
      const q = (y - v) * (0.25 + 0.52 * random())
      line(c, j <= 12 ? '#f5eabb75' : '#23474766', 1 + random() * 3, [
        [u, v + 1],
        [u - q * 0.06, v + q * 0.37],
        [u + (j < 12 ? -1 : 1) * q * 0.32, v + q],
      ])
    }
  }
  for (const [x, y, w, h] of [
    [58, 188, 154, 144],
    [186, 99, 142, 90],
    [361, 165, 59, 135],
    [45, 348, 70, 144],
    [117, 330, 90, 101],
    [241, 277, 66, 83],
    [526, 85, 99, 86],
    [719, 112, 119, 125],
    [783, 205, 110, 97],
    [974, 236, 116, 130],
    [1014, 368, 117, 158],
    [785, 384, 93, 68],
    [105, 699, 145, 103],
    [26, 651, 102, 121],
    [1002, 406, 69, 84],
    [722, 766, 182, 103],
    [338, 785, 82, 77],
  ])
    mountain(x, y, w, h)

  function tree(x, y, size, pink) {
    const a = pink ? '#ab4939' : '#305b4e',
      b = pink ? '#e07760' : '#699758'
    line(c, a, 1.5, [
      [x, y],
      [x, y - size],
    ])
    dot(c, x, y, size * 0.65, '#4560443a', size * 0.128)
    for (const k of [-1, 1, 0]) {
      const xx = x + size * k * 0.33,
        yy = y - size * (k ? 0.59 : 0.89)
      dot(c, xx, yy, size * 0.48, a)
      dot(c, xx - 1, yy - size * 0.12, size * 0.443, b)
      dot(c, xx - 1, yy - size * 0.22, size * 0.295, pink ? '#ffb58c' : '#a9bd68')
    }
  }
  for (const [x, y, r, pink] of [
    [111, 413, 102],
    [335, 325, 57],
    [336, 653, 67],
    [50, 543, 48],
    [513, 347, 78, true],
    [679, 333, 89, true],
    [563, 216, 96, true],
    [672, 145, 61, true],
    [486, 676, 53],
    [745, 489, 64],
    [984, 545, 34],
    [866, 368, 49],
    [933, 202, 56],
  ]) {
    wash(x, y, r * 1.35, pink ? '#d5754566' : '#47774faa')
    const trees = []
    for (let i = 0; i < r * 0.51; i++) {
      const angle = random() * TAU,
        d = Math.sqrt(random()) * r
      trees.push([x + Math.cos(angle) * d, y + Math.sin(angle) * d * 0.82, 6 + random() * 9])
    }
    trees.sort((a, b) => a[1] - b[1]).forEach(([u, v, s]) => tree(u, v, s, pink))
  }
  easternValleys(c, random)
  // River edges follow the river's collision strip, with shallow ink ripples.
  const banks = [-1, 1].map((side) =>
    Array.from({ length: 165 }, (_, i) => [
      420 + side * (25 + Math.sin(i * 0.617) * 1.75 + random() * 3.1),
      i * 5 - 5,
    ]),
  )
  const water = [...banks[0], ...banks[1].slice().reverse()]
  line(c, '#e9c685', 14, water)
  line(c, '#547763', 6, water)
  line(c, '#66aaa9', 0, water, true)
  for (const edge of banks) line(c, '#fbf7d8', 2, edge)
  for (let i = 0; i < 287; i++) {
    const x = 401 + random() * 34,
      y = random() * H
    line(c, random() > 0.27 ? '#fffdce92' : '#155f6659', 1 + random() * 1.5, [
      [x, y],
      [x + 3, y + 2],
      [x + 8, y],
    ])
  }
  for (const [x, z, u, v, w] of pathLines) {
    const points = Array.from({ length: 27 }, (_, i) => {
      const t = i / 26,
        d = Math.sin(t * Math.PI) * Math.sin(t * 12) * 3.8
      return [520 + (x + t * (u - x)) * 10 + d, 400 + (z + t * (v - z)) * 10 + d]
    })
    line(c, '#966539cc', w * 3.85, points)
    line(c, '#fff1c8', w * 2.7, points)
  }
  for (const y of [260, 560]) {
    for (let i = -5; i <= 5; i++)
      line(c, '#b87442', 5.5, [
        [420 + i * 6, y - 9],
        [420 + i * 6, y + 9],
      ])
    for (const s of [-1, 1]) {
      line(c, '#75452b', 4, [
        [386, y + s * 10],
        [454, y + s * 10],
      ])
      for (const x of [386, 454]) dot(c, x, y + s * 10, 3.7, ink)
    }
  }

  function pavilion(x, y, w) {
    c.fillStyle = '#fff2cd'
    c.fillRect(x - w * 0.38, y - w * 0.49, w * 0.76, w * 0.49)
    for (const a of [-0.36, -0.09, 0.09, 0.36])
      line(c, '#813d2f', w * 0.061, [
        [x + w * a, y],
        [x + w * a, y - w * 0.47],
      ])
    line(
      c,
      ink,
      0,
      [
        [-0.58, -0.5],
        [-0.4, -0.44],
        [-0.21, -0.7],
        [0.21, -0.7],
        [0.4, -0.44],
        [0.58, -0.5],
        [0.38, -0.34],
        [-0.38, -0.34],
      ].map(([a, b]) => [x + a * w, y + b * w]),
      true,
    )
    line(c, '#8f432c', 3, [
      [x - w * 0.49, y + 1],
      [x + w * 0.49, y + 1],
    ])
  }
  // Mine entrance and rails above the old cart.
  dot(c, 283, 216, 29, '#54736e', 22)
  dot(c, 283, 216, 19, ink, 19)
  c.fillStyle = ink
  c.fillRect(264, 213, 38, 13)
  for (const d of [-1, 1]) {
    line(c, '#693c24', 7, [
      [283 + d * 19, 227],
      [283 + d * 19, 194],
    ])
    line(c, '#b38d55', 3, [
      [282 + d * 19, 227],
      [282 + d * 19, 194],
    ])
    line(c, '#745f45', 2, [
      [283 + d * 9, 219],
      [252 + d * 12, 256],
    ])
  }
  line(c, '#643e2d', 7, [
    [259, 196],
    [307, 196],
  ])
  line(c, '#dcaf65', 2, [
    [259, 194],
    [307, 194],
  ])
  for (let k = 0; k < 6; k++)
    line(c, '#57392b', 2, [
      [272 - k * 5, 222 + 6 * k],
      [293 - k * 5, 222 + 6 * k],
    ])
  // Low flower drifts keep the crossroads and mission star clear.
  for (const [x, y] of [
    [505, 606],
    [553, 664],
    [620, 521],
    [685, 555],
    [660, 642],
    [493, 477],
  ]) {
    for (let i = 0; i < 22; i++) {
      const a = random() * TAU,
        r = random() * 38,
        u = x + r * Math.cos(a),
        v = y + r * Math.sin(a) * 0.63
      dot(c, u, v, 3 + random() * 4, '#8aa24b9b', 2.8)
      dot(c, u, v - 3, 2.3, ['#ffeb81', '#fff7de', '#de6840'][i % 3])
    }
  }
  village(c)
  pavilion(352, 503, 36)
  pavilion(860, 212, 74)
  pavilion(860, 171, 53)
  for (let i = 0; i < 23; i++) {
    const x = 10 + random() * W,
      y = 20 + random() * H
    for (let k = 0; k < 3; k++) {
      const u = x + (random() - 0.5) * 64,
        v = y + 11 * k
      line(c, '#ffffe08a', 2 + random() * 3, [
        [u - 38, v],
        [u + 35, v],
      ])
    }
  }
  const paper = c.getImageData(0, 0, W, H)
  for (let i = 0; i < paper.data.length; i += 4) {
    const tone = (random() - 0.5) * 18
    for (let channel = 0; channel < 3; channel++) paper.data[i + channel] += tone
  }
  c.putImageData(paper, 0, 0)
  return tile
}

function badge(c, x, y, w, h, text, size) {
  c.save()
  c.translate(x, y)
  c.beginPath()
  c.roundRect(-w / 2, -h / 2, w, h, 7)
  c.fillStyle = '#133f3df0'
  c.fill()
  c.strokeStyle = gilt
  c.lineWidth = 2
  c.stroke()
  if (text) {
    write(c, text, 0, 1, size, ivory)
    for (const a of [-1, 1]) dot(c, a * (w / 2 - 10), 0, 2.4, gilt)
  }
  c.restore()
}

function token(c, x, y, type, scale = 1, angle = 0) {
  c.save()
  c.translate(x, y)
  c.scale(scale, scale)
  dot(c, 0, 1, 15, '#1e362b50')
  dot(c, 0, 0, 14.6, ivory)
  dot(c, 0, 0, 13.2, type === 'enemy' ? '#9d322f' : type === 'hero' ? '#007b80' : ink)
  if (type === 'hero') {
    c.rotate(Math.PI - angle)
    line(
      c,
      ivory,
      0,
      [
        [0, -12],
        [9, 9],
        [0, 5],
        [-9, 9],
      ],
      true,
    )
  } else if (type === 'goal') {
    line(
      c,
      '#ffda52',
      0,
      Array.from({ length: 10 }, (_, i) => {
        const r = i % 2 ? 5.2 : 11.9
        return [Math.sin((i * TAU) / 10) * r, -Math.cos((i * TAU) / 10) * r]
      }),
      true,
    )
  } else if (type === 'mail') {
    dot(c, 0, 0, 14.6, '#062c4b')
    dot(c, 0, 0, 13.1, '#347bcb')
    c.fillStyle = '#edffff'
    c.fillRect(-9, -6.4, 18, 12.8)
    line(c, '#204982', 1.8, [[-9, -4.5], [0, 1.5], [9, -4.5]])
    dot(c, 0, 1, 2.3, '#d54838')
  } else if (type === 'chest') {
    c.fillStyle = gilt
    c.fillRect(-8, -6, 16, 12)
    c.fillStyle = '#7e411a'
    c.fillRect(-8, -2, 16, 2)
    c.fillStyle = ivory
    c.fillRect(-2, -3, 4, 5)
  } else if (type === 'lantern') {
    dot(c, 0, -1, 8.5, '#ff7441', 7.4)
    dot(c, 0, -1, 4.3, '#ffcb50', 7.4)
    line(c, ivory, 2.7, [
      [-4, -8],
      [4, -8],
    ])
    line(c, ivory, 2.7, [
      [-4, 6],
      [4, 6],
    ])
    line(c, '#ffbd42', 2.7, [
      [0, 7],
      [0, 10],
    ])
  } else if (type === 'cart') {
    line(
      c,
      '#77e5e4',
      0,
      [
        [-7, -4],
        [-3, -9],
        [0, -6],
        [3, -9],
        [7, -4],
      ],
      true,
    )
    line(
      c,
      ivory,
      0,
      [
        [-10, -4],
        [10, -4],
        [6, 4],
        [-6, 4],
      ],
      true,
    )
    for (const s of [-1, 1]) dot(c, s * 5, 7, 2.5, gilt)
  } else if (type === 'enemy') {
    line(
      c,
      ivory,
      0,
      [
        [-9, -8],
        [0, -3],
        [9, -8],
        [6, 4],
        [0, 9],
        [-6, 4],
      ],
      true,
    )
    for (const s of [-1, 1]) dot(c, s * 3, 0, 1.7, '#732921')
  } else if (type === 'post') {
    c.fillStyle = ivory
    c.fillRect(-9, -6, 18, 13)
    line(c, ink, 1.9, [
      [-9, -5],
      [0, 1],
      [9, -5],
    ])
    dot(c, 0, 1, 2.4, '#cf4a29')
  } else if (type === 'market') {
    c.fillStyle = gilt
    c.fillRect(-7, -1, 14, 8)
    c.fillStyle = ink
    c.fillRect(-5, 1, 10, 4)
    line(
      c,
      ivory,
      0,
      [
        [-10, -2],
        [-6, -8],
        [6, -8],
        [10, -2],
      ],
      true,
    )
    for (let i = -2; i <= 2; i++) dot(c, i * 3.86, -2, 2.05, i % 2 ? '#e1663d' : ivory)
  } else if (type === 'stop') {
    line(c, ivory, 2.5, [
      [-5, 8],
      [-5, -9],
    ])
    line(
      c,
      gilt,
      0,
      [
        [-4, -8],
        [9, -8],
        [5, -3],
        [9, 2],
        [-4, 2],
      ],
      true,
    )
  } else if (type === 'doctor') {
    line(c, ivory, 5, [
      [-7, 0],
      [7, 0],
    ])
    line(c, ivory, 5, [
      [0, -7],
      [0, 7],
    ])
  } else if (type === 'smith') {
    c.rotate(0.65)
    line(c, gilt, 6, [
      [-7, -4],
      [7, -4],
    ])
    line(c, ivory, 4, [
      [0, -2],
      [0, 7],
    ])
  } else if (type === 'elder') {
    line(
      c,
      gilt,
      0,
      [
        [0, -9],
        [5, -6],
        [6, 0],
        [9, 4],
        [-9, 4],
        [-6, 0],
        [-5, -6],
      ],
      true,
    )
    dot(c, 0, 6, 2.7, ivory)
  } else if (type === 'home') {
    line(
      c,
      ivory,
      0,
      [
        [-10, 0],
        [0, -9],
        [10, 0],
        [7, 0],
        [7, 7],
        [-7, 7],
        [-7, 0],
      ],
      true,
    )
  } else if (type === 'fishing') {
    dot(c, -2, 0, 7, ivory, 5)
    line(
      c,
      gilt,
      0,
      [
        [2, 0],
        [9, -5],
        [9, 5],
      ],
      true,
    )
    dot(c, -5, -1, 1.6, ink)
  } else {
    write(c, type, 0, 0.7, 18, '#ffe5a0')
  }
  c.restore()
}

function decor(c) {
  // North is fixed for both camera and map.
  dot(c, 74, 74, 39, ink)
  dot(c, 74, 74, 37, gilt)
  dot(c, 74, 74, 35, ink)
  write(c, '北', 74, 60, 18, ivory)
  line(
    c,
    gilt,
    0,
    [
      [74, 73],
      [84, 96],
      [74, 91],
      [64, 96],
    ],
    true,
  )
  badge(c, 520, 753, 947, 49)
  for (const [i, [type, text]] of [
    ['hero', '自己'],
    ['goal', '目标'],
    ['lantern', '石灯'],
    ['cart', '矿车'],
    ['chest', '遗箱'],
    ['enemy', '精英'],
    ['stop', '驿车'],
    ['药', '村中设施'],
  ].entries()) {
    const x = 82 + i * 111
    token(c, x, 753, type)
    write(c, text, x + 23 + text.length * 11, 754, 22, ivory)
  }
}

export function drawMap(canvas, game, mini = false) {
  artwork ??= background()
  const c = canvas.getContext('2d')
  const w = mini ? 320 : W,
    h = mini ? 320 : H
  const p = game.p,
    scale = mini ? w / 540 : 1,
    [x, y] = toScreen(p)
  const left = mini ? 160 - x * scale : 0,
    top = mini ? 160 - y * scale : 0
  const xy = (unit) => [left + (unit.x + 52) * 10 * scale, top + (unit.z + 40) * 10 * scale]
  c.save()
  c.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0)
  c.lineCap = c.lineJoin = 'round'
  const square = mini && document.body.classList.contains('classic')
  if (mini) {
    c.clearRect(0, 0, w, h)
    if (!square) {
      c.beginPath()
      c.arc(160, 160, 160, 0, TAU)
      c.clip()
    }
    c.fillStyle = '#304e47'
    c.fillRect(0, 0, w, h)
  }
  c.drawImage(artwork, left, top, W * scale, H * scale)
  if (!mini) decor(c)
  if (game.path.length) {
    const trail = [p, ...game.path].map(xy)
    line(c, '#fff6c6', mini ? 5 : 7, trail)
    c.setLineDash([5, 7])
    line(c, '#146067', mini ? 3 : 4, trail)
    c.setLineDash([])
    dot(c, ...trail.at(-1), 6, ink)
    dot(c, ...trail.at(-1), 3, gilt)
  }
  // Keep the hero and current objective readable even while standing on
  // another marker. Displaced tokens get a leader and retain their world point.
  const occupied = [[...xy(p), mini ? 16 : 21]]
  const pins = []
  const reach = (u, v) =>
    square ? Math.max(Math.abs(u - 160), Math.abs(v - 160)) : Math.hypot(u - 160, v - 160)
  function place(point, r, projected = xy(point)) {
    const [a, b] = projected
    const blocked = (u, v) => occupied.find(([x, y, d]) => (x - u) ** 2 + (y - v) ** 2 < (r + d + 1) ** 2)
    let u = a,
      v = b
    const source = blocked(a, b)
    if (source) {
      const [otherX, otherY] = source
      const start = Math.atan2(v - otherY, u - otherX)
      seek: for (let d = mini ? 6 : 9; d < 100; d += mini ? 6 : 9) {
        for (let k = 0; k < 12; k++) {
          const theta = start + ((k % 2 ? 1 : -1) * Math.ceil(k / 2) * TAU) / 12
          const x = a + d * Math.cos(theta),
            y = b + d * Math.sin(theta)
          if (mini ? reach(x, y) > 160 - r : x < r || x > W - r || y < r || y > H - r) continue
          if (blocked(x, y)) continue
          u = x
          v = y
          break seek
        }
      }
      // Stop short of both token faces to keep their glyphs intact.
      const length = Math.hypot(u - a, v - b)
      if (length > r + 12) {
        const dx = (u - a) / length,
          dy = (v - b) / length
        const from = occupied.find(([x, y, d]) => Math.hypot(a - x, b - y) < d)
        const cut = from ? from[2] : 0
        if (length > cut + r) {
          line(c, ink, 2, [
            [a + dx * cut, b + dy * cut],
            [u - dx * r, v - dy * r],
          ])
          if (!from) dot(c, a, b, 2.5, ink)
        }
      }
      if (!mini) pins.push([u, v, r, point])
    }
    occupied.push([u, v, r])
    return [u, v]
  }

  const target = p.clear ? null : (game.seal ?? objective(p))
  const active = game.points.filter(
    (n) => (n.kind === 'lantern' && !p.lamps.includes(n.id)) || (n.kind === 'cart' && !p.cart),
  )
  const objectivePoint = active.find((n) => n.id === target?.id)
  const enemies = game.enemies.filter((n) => !n.dead && (!game.dormant(n) || n.boss))
  const names = {
    doctor: '药',
    smith: '匠',
    elder: '翁',
    home: '家',
    fishing: '渔',
    post: '驿',
    market: '集',
    reed: '苇',
  }
  const npcSymbol = (n) => (mini && n.id !== 'reed' ? n.id : names[n.id])
  // Use the same gold-star treatment when a quest leads back to the village.
  const atGoal = (n) => target && Math.hypot(target.x - n.x, target.z - n.z) < 1.3
  const targetNPC = game.npcs.find(atGoal)
  const targetEnemy = enemies.find((n) => n.elite && atGoal(n))

  if (mini) {
    for (const n of enemies) {
      if (n.elite) continue
      const [u, v] = xy(n)
      dot(c, u, v, 5, ivory)
      dot(c, u, v, 3.8, '#b32b2e')
    }
  }
  if (target) {
    const point = objectivePoint ?? target
    const type = objectivePoint?.kind ?? (targetNPC ? npcSymbol(targetNPC) : targetEnemy ? 'enemy' : 'goal')
    const r = mini ? 16 : 22
    let [u, v] = xy(point)
    const extent = reach(u, v)
    const clipped = mini && extent > 135
    if (clipped) {
      const distance = Math.hypot(u - 160, v - 160)
      const dx = (u - 160) / distance,
        dy = (v - 160) / distance
      u = 160 + ((u - 160) * 135) / extent
      v = 160 + ((v - 160) * 135) / extent
      line(
        c,
        '#ffc941',
        0,
        [
          [u + 23 * dx, v + 23 * dy],
          [u + 9 * dx - 11 * dy, v + 9 * dy + 11 * dx],
          [u + 9 * dx + 11 * dy, v + 9 * dy - 11 * dx],
        ],
        true,
      )
      occupied.push([u, v, r + 6])
    } else {
      ;[u, v] = place(point, r + 6)
    }
    dot(c, u, v, r + 6, '#4c311daa')
    dot(c, u, v, r + 4, '#ffd653')
    token(c, u, v, clipped ? 'goal' : type, r / 14)
    if (!mini) pins.unshift([u, v, r + 4, point])
    if (!clipped && type !== 'goal') {
      const orbit = r * 0.84
      const options = [
        [u + orbit, v - orbit],
        [u - orbit, v - orbit],
        [u + orbit, v + orbit],
        [u - orbit, v + orbit],
      ]
      const [hx, hy, hr] = occupied[0]
      const star =
        options.find(
          ([sx, sy]) =>
            Math.hypot(sx - hx, sy - hy) > hr + r * 0.64 && (!mini || reach(sx, sy) < 160 - r * 0.64),
        ) ?? options[0]
      token(c, ...star, 'goal', r / 24)
      occupied.push([...star, r * 0.64])
      if (!mini) pins.unshift([...star, 14, point])
    }
  }
  const mail = mailTarget(game)
  if (mail) {
    // Reserve the main objective first, even when both lie in the same direction.
    const [x, y] = xy(mail)
    const extent = reach(x, y)
    const clipped = mini && extent > 131
    const edge = clipped ? [160 + ((x - 160) * 131) / extent, 160 + ((y - 160) * 131) / extent] : [x, y]
    const [u, v] = place(mail, 24, edge)
    if (clipped) {
      c.save()
      c.translate(u, v)
      c.rotate(Math.atan2(y - v, x - u))
      line(c, '#174a78', 0, [[29, 0], [14, -16], [14, 16]], true)
      line(c, '#88f5ff', 0, [[27, 0], [13, -13], [13, 13]], true)
      c.restore()
    }
    dot(c, u, v, 24, '#aaf7ff')
    token(c, u, v, 'mail', 1.5)
    if (!mini) pins.push([u, v, 26, mail])
  }
  function mark(n, type, size) {
    if (mini && reach(...xy(n)) > 172) return
    const [u, v] = place(n, 15 * size)
    token(c, u, v, type, size)
    if (!mini && (type === 'lantern' || type === 'cart')) pins.push([u, v, 20, n])
  }
  for (const npc of game.npcs)
    if (npc !== targetNPC && game.visible(npc)) mark(npc, npcSymbol(npc), mini ? 0.72 : 1.09)
  for (const n of active) if (n !== objectivePoint) mark(n, n.kind, mini ? 0.97 : 1.31)
  for (const n of enemies) if (n.elite && n !== targetEnemy) mark(n, 'enemy', mini ? 0.78 : 1.1)
  for (const n of game.points) if (n.kind === 'chest' && game.visible(n)) mark(n, 'chest', mini ? 0.78 : 1.11)

  if (!mini) {
    // The village stop shares the post office's marker.
    for (const [id, [x, z]] of Object.entries(stops)) {
      if (id !== 'village') mark({ x, z }, 'stop', 0.83)
    }
    const positions = {}
    for (const [key, [x, y]] of Object.entries(labels)) {
      const w = labelWidth(key)
      const choices = [
        [x, y],
        [x, y - 53],
        [x, y + 53],
        [x - 92, y],
        [x + 92, y],
        [x, y - 106],
        [x, y + 106],
      ]
      const [u, v] =
        choices.find(
          ([a, b]) =>
            a > w / 2 &&
            a < W - w / 2 &&
            b > 24 &&
            b < 703 &&
            occupied.every(([i, j, r]) => Math.abs(i - a) > w / 2 + r + 2 || Math.abs(j - b) > 24 + r) &&
            Object.entries(positions).every(
              ([id, [i, j]]) => Math.abs(i - a) > (labelWidth(id) + w) / 2 + 7 || Math.abs(j - b) > 53,
            ),
        ) ?? choices[0]
      positions[key] = [u, v]
      badge(c, u, v, w, 43, zones[key].name, 27)
    }
    drawnLabels.set(canvas, positions)
    questPins.set(canvas, pins)
  }
  token(c, ...xy(p), 'hero', mini ? 1.12 : 1.38, p.angle)
  c.restore()
}
