import { pt } from './nav.js'

export const zones = {
  village: { name: '铃渡村', sub: '风铃垂檐，炊烟未晚', x: -26, z: 16, color: '#f3cf87' },
  field: { name: '东坡花野', sub: '浅草中藏着逐风的小兽', x: 6, z: 16, color: '#ecd674' },
  woods: { name: '绯叶林', sub: '绯尾守着失落的铃舌', x: 6, z: -14, color: '#ffaba0' },
  mine: { name: '青石矿场', sub: '石缝间传来低沉的回响', x: -26, z: -14, color: '#89daca' },
  vale: { name: '旧垦谷', sub: '麦穗拂过矮篱，山屋升起第一缕烟', x: 32, z: 7, color: '#e0c37d' },
  shore: { name: '南芦湾', sub: '涨潮前，芦苇间传来盖邮戳的声音', x: 32, z: 23, color: '#84dacd' },
  lake: { name: '白汀冰湖', sub: '雪落无声，冰层下有人回应', x: 35, z: -31, color: '#b6eaff' },
  ridge: { name: '雾岭古庭', sub: '旧日的守岭兽在此沉睡', x: 34, z: -19, color: '#a9c5ff' },
}
export const zoneOf = ({ x, z }) =>
  x > 21
    ? z < -24
      ? 'lake'
      : z <= 1
        ? 'ridge'
        : z < 15
          ? 'vale'
          : 'shore'
    : z > 1
      ? x < -10
        ? 'village'
        : 'field'
      : x < -10
        ? 'mine'
        : 'woods'
export const stops = {
  village: [-31.5, 16],
  field: [-4, 12],
  woods: [5, -3],
  mine: [-27, -6],
  ridge: [24, -15],
  vale: [28, 8],
  shore: [29, 22],
  lake: [29, -30],
}
export const villagers = [
  ['doctor', '药师 · 阿蘅', -30, 14, '药铺', 'herb'],
  ['smith', '匠人 · 鲁七', -24, 12, '工坊', 'staff'],
  ['elder', '村长 · 槐翁', -21, 17, '风铃旧事', 'bell'],
  ['home', '我的小院', -30, 21, '回家', 'house'],
  ['fishing', '渡口钓台', -16, 19, '垂钓', 'fish'],
  ['post', '邮差 · 小满', -33, 16.5, '驿车与信件', 'book'],
  ['market', '摊主 · 冬青', -38, 25.5, '百戏市集', 'coin'],
  ['reed', '阿苇', -14, 20, '道别', 'book'],
].map(([id, name, x, z, action, icon], i) => ({
  id,
  name,
  x,
  z,
  action,
  icon,
  kind: i < 3 || i > 4 ? 'villager' : id,
  variant: i,
}))
export const travelers = [
  {
    id: 'river',
    name: '采药人 · 阿笙',
    variant: 3,
    pace: 1.55,
    route: [
      [-28, 18],
      [-23, 14],
      [-19, 16],
      [-16, 20],
      [-30, 15],
    ],
  },
  {
    id: 'sun',
    name: '行者 · 初阳',
    variant: 4,
    pace: 3.25,
    route: [
      [-18, 15],
      [-5, 16],
      [4, 19],
      [10, 13],
      [3, 15],
      [-24, 16],
    ],
  },
  {
    id: 'cloud',
    name: '行者 · 云岫',
    variant: 5,
    pace: 2.6,
    route: [
      [-28, 10],
      [-26, -11],
      [-20, -15],
      [2, -14],
      [7, 7],
      [4, 16],
      [-25, 17],
    ],
  },
]
export const resources = {
  herb: '百露草',
  ore: '青晶',
  potion: '回春露',
  coin: '铜钱',
  fish: '月鳞鱼',
  shard: '灵砂',
}
export const charms = [
  ['wind', '逐风玉', '每第三发灵弹分裂为三道。'],
  ['heart', '暖玉', '击败敌人时恢复 15 点生命。'],
  ['fire', '赤霄石', '鸣响的威力提高 60%，范围扩大。'],
  ['drop', '云水佩', '每 8 秒获得一次抵挡伤害的护盾。'],
]
export const locations = [
  ['chest', 3, 21, 0],
  ['chest', 12, -17, 2],
  ['chest', -32, -17, 3],
  ['chest', 37, -13, 1],
  ...[
    [-19, 12],
    [-15, 22],
    [-2, 19],
    [9, 12],
    [14, 22],
    [10, 1],
    [1, -12],
    [15, -21],
    [-22, -3],
    [-29, 4],
    [26, -14],
    [39, -25],
  ].map((p) => ['herb', ...p]),
  ...[
    [-22, -10],
    [-30, -11],
    [-32, -21],
    [-19, -19],
    [-22, -24],
    [-14, -11],
    [4, -18],
    [17, -11],
    [23, -20],
    [33, -11],
    [-2, 11],
    [11, 23],
  ].map((p) => ['ore', ...p]),
].map(([kind, x, z, reward], i) => ({
  id: 'point' + i,
  kind,
  x,
  z,
  reward,
  name: resources[kind] || '旅人遗箱',
  action: kind === 'chest' ? '开箱' : kind === 'ore' ? '采矿' : '采药',
}))

// Health, attack, pursuit speed, XP and the minimum time between attacks.
export const beasts = {
  slime: ['露团', 40, 7, 1.7, 12, 2.2],
  boar: ['栗鬃猪', 69, 11, 2.5, 18, 2.7],
  moth: ['花灯蛾', 72, 10, 2, 21, 2.1],
  fox: ['赤耳狐', 92, 13, 3.4, 24, 2.2],
  golem: ['晶岩灵', 120, 17, 1.9, 31, 2.75],
  wisp: ['雾灯', 92, 14, 2.2, 25, 2],
  butterfly: ['绢粉蝶', 35, 6, 1.5, 11, 2.8],
  gecko: ['苔背蜥', 102, 13, 3.6, 28, 2.25],
  hare: ['霜铃兔', 168, 19, 3.1, 40, 3.2],
  crab: ['苇甲蟹', 133, 16, 1.9, 33, 2.6],
  guardian: ['缄默的守岭兽', 1510, 36, 2.75, 175, 2.65],
}
export const spawns = []
function pack(kind, points) {
  for (const [x, z] of points) spawns.push({ kind, x, z })
}
pack('slime', [
  [-3, 15],
  [1, 18],
  [4, 13],
  [9, 19],
  [14, 15],
  [0, 24],
  [7, 27],
  [13, 7],
  [24, 16],
])
pack('boar', [
  [9, 11],
  [18, 18],
  [7, 5],
  [23, 10],
  [13, 25],
  [29, 20],
  [34, 9],
])
pack('moth', [
  [5, -2],
  [1, -10],
  [12, -9],
  [-2, -20],
  [8, -24],
  [17, -17],
])
pack('fox', [
  [9, -6],
  [2, -20],
  [17, -24],
  [-3, -9],
  [15, -12],
])
pack('golem', [
  [-16, -14],
  [-26, -7],
  [-21, -20],
  [-33, -12],
  [-35, -22],
  [-25, -24],
])
pack('wisp', [
  [-26, -2],
  [-31, -20],
  [19, -15],
  [25, -17],
  [31, -9],
  [36, -28],
  [41, -16],
  [28, -26],
])
pack('butterfly', [
  [-2, 11],
  [4, 20],
  [10, 16],
  [17, 13],
  [10, 25],
  [2, 4],
  [9, -5],
])
pack('gecko', [
  [25, 6],
  [32, 5],
  [37, 10],
  [41, 3],
  [30, 11],
  [46, 8],
])
pack('crab', [
  [24, 23],
  [32, 20],
  [35, 26],
  [41, 20],
  [44, 29],
  [30, 31],
])
pack('hare', [
  [26, -34],
  [33, -32],
  [38, -27],
  [43, -34],
  [37, -37],
])
for (const [i, e] of spawns.entries())
  if (['butterfly', 'gecko', 'crab', 'hare'].includes(e.kind)) e.variant = i % 2
spawns.push(
  { kind: 'fox', x: 6, z: -14, elite: 'fox', name: '绯尾', max: 420 },
  { kind: 'golem', x: -26, z: -14, elite: 'rock', name: '苍晶岩灵', max: 680 },
  { kind: 'guardian', x: 34, z: -19, elite: 'boss' },
)
export const acts = [
  [
    '渡口来信',
    '往东过桥，击败花野小兽',
    '风铃失声后，夜雾漫进了渡口。先去东坡花野，从露团、绢粉蝶和栗鬃猪身上收集三缕清风。',
    pt(3, 16),
  ],
  [
    '林间的铃舌',
    '在林地中心击败绯尾',
    '从花野沿小路向北，追踪绯叶林中央的巨狐。它扑来时，向侧面闪避。',
    pt(6, -14),
  ],
  [
    '石中的回声',
    '前往青石矿场，击败苍晶岩灵',
    '从绯叶林过西桥，或从村子向北。岩灵即将重击时，离开红圈。',
    pt(-26, -14),
  ],
  [
    '重铸风铃',
    '回铃渡村，找槐翁合铃',
    '清风、铃舌与铃身都已齐备。带回村里交给槐翁。脱离战斗可从菜单直接回村。',
    pt(-21, 17),
  ],
  [
    '雾岭之巅',
    '到古庭唤醒并击败守岭兽',
    '穿过绯叶林向东，到古庭靠近守岭兽。守岭兽结盾时，走进金色符阵破盾。避开红圈和灵火。出发前记得补药、强化装备。',
    pt(34, -19),
  ],
  ['风归铃渡', '回村向槐翁报平安', '雾已散去。回到老槐树下，让风铃再响一次。', pt(-21, 17)],
  [
    '山野余音',
    '自由探索，或向槐翁发起试炼',
    '修复小院、钓鱼、收集四枚护符。也可以找槐翁再次唤醒更强的守岭兽。',
    pt(-21, 17),
  ],
]
export function chapter(p) {
  if (p.clear) return 6
  if (p.victory) return 5
  if (p.bell) return 4
  if (p.wind < 3) return 0
  if (!p.fox) return 1
  if (!p.rock) return 2
  return 3
}

// Ring the two landscape bells in either order. The third lantern is a detour.
const lanterns = [
  [14, -6],
  [-3, -19],
  [14, -26],
].map(([x, z], i) => ({
  id: 'lamp' + i,
  kind: 'lantern',
  name: ['南岚灯', '西涧灯', '北辰灯'][i],
  action: '点灯',
  x,
  z,
}))
export const cart = { id: 'cart', kind: 'cart', name: '旧矿车', action: '敲响矿铃', x: -29.8, z: -17.05 }
locations.push(...lanterns, cart)

export function objective(p) {
  const c = chapter(p)
  if (c === 1 && p.lamps.length < 2) return lanterns.find((n) => !p.lamps.includes(n.id))
  if (c === 2 && !p.cart) return cart
  return acts[c][3]
}
export function mission(p) {
  const c = chapter(p)
  if (c === 1 && p.lamps.length < 2)
    return [
      '点亮绯叶林的石灯　' + p.lamps.length + '/2',
      '林中有三盏石灯。沿金星找到任意两盏，靠近交互点亮，绯尾就会现身。若三盏都点亮，还能得到额外的灵砂与铜钱。',
    ]
  if (c === 2 && !p.cart)
    return [
      '到矿车旁互动敲响矿铃',
      '青石矿场的轨道上停着一辆旧矿车。敲响矿铃，留在矿车附近击退两波山怪，唤出苍晶岩灵。',
    ]
  return acts[c].slice(1, 3)
}
export const sentries = [
  ['golem', -35, -17],
  ['wisp', -26, -22],
  ['golem', -25, -14],
  ['golem', -30, -23],
  ['golem', -33, -12],
  ['wisp', -23, -15],
  ['wisp', -35, -21],
].map(([kind, x, z], i) => ({
  kind,
  x,
  z,
  wave: i < 3 ? 1 : 2,
  name: kind === 'golem' ? '守矿石灵' : '矿道游火',
}))
spawns.splice(-1, 0, ...sentries)
