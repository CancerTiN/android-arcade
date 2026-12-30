// Each skill belongs to one career. Its stable id is used for shortcuts and saves.
export const jobs = {
  baby: ['宝宝', '初生', '小小的行囊，装得下每一种未来。可以一直以宝宝的身份冒险。', 'level', '#ffe291'],
  warrior: [
    '武士',
    '战斗',
    '近身挥斩能同时击中多个目标。体魄额外增加 38 生命，受伤减少 3。',
    'slash',
    '#ffb378',
  ],
  hunter: ['猎人', '战斗', '普通攻击射程更远、间隔更短。用标记和追踪对付游走的山怪。', 'arrow', '#a9f09b'],
  mage: ['法师', '战斗', '灵力额外 +4。先施冰法，再用雷法碎冰。火法可让余烬持续灼烧。', 'frost', '#93dfff'],
  gunner: ['枪手', '战斗', '又称枪客。晶铳以铃音驱动，普攻双响，五种晶核能改变音波形态。', 'beam', '#ffce82'],
  artisan: [
    '工匠',
    '生产',
    '开采多得 2 青晶。百戏坊研炼、打造、合成、修理和融合时节省材料。',
    'craft',
    '#f1ab76',
  ],
  gardener: ['果农', '生产', '兼习园丁技艺。采药多得 2 株，百戏坊培育果树和花卉更快。', 'heal', '#afe990'],
  billiards: ['台球手', '娱乐', '百戏坊的球台上能预见彩球的行进路线。野外以弹跳攻击见长。', 'pulse', '#90e8d6'],
  chess: ['棋手', '娱乐', '棋局中能看到推荐落点。野外布阵牵制山怪，落子护身。', 'grid', '#e5d2ff'],
  cards: ['牌客', '娱乐', '每小局能换一次末牌。野外出牌会轮流触发三种效果。', 'card', '#ffabbd'],
}
export const communityLevel = (p) => Math.min(20, 1 + Math.floor(p.community / 20))
export const combatJob = (job) => jobs[job][1] === '战斗'
export const available = (p, job) =>
  Object.hasOwn(jobs, job) && (job === 'baby' || (combatJob(job) ? p.level >= 10 : communityLevel(p) >= 5))
export const statNames = ['强壮', '敏捷', '感知', '智力', '幸运']
export const presets = {
  warrior: [11, 7, 5, 5, 6],
  hunter: [6, 10, 8, 5, 5],
  mage: [5, 6, 7, 11, 5],
  gunner: [6, 9, 8, 6, 5],
}
export const statsFor = (p, job = p.job) => p.builds[job] ?? presets[job] ?? [6, 6, 6, 6, 6]
export const statMin = (job, i) => ({ warrior: 0, hunter: 1, mage: 3, gunner: 1 })[job] === i ? 7 : 3
export const validStats = (job, a) =>
  Object.hasOwn(presets, job) &&
  Array.isArray(a) &&
  a.length === 5 &&
  a.every((n, i) => Number.isInteger(n) && n >= statMin(job, i) && n <= 14) &&
  a.reduce((s, n) => s + n, 0) === 34
export const skills = {}
export const books = {}
const tones = {
  slash: '#ffc591',
  guard: '#8ee6ff',
  swirl: '#ff9e7b',
  arrow: '#b4f587',
  rain: '#98eec4',
  pulse: '#fbd885',
  beam: '#a4ecff',
  frost: '#81dbff',
  fire: '#ff9b65',
  storm: '#c5b3ff',
  poison: '#e3a6ff',
  heal: '#92edb9',
  trap: '#ffbf7e',
  card: '#ffa6c0',
  grid: '#edd2ff',
  craft: '#ffcf86',
  level: '#ffe18a',
}
function book(job, entries) {
  books[job] = entries.map(([id, name, style, cost, cd, tip, range = 10]) => {
    skills[id] = { id, name, job, style, color: tones[style], cost, cd, tip, range }
    return id
  })
}
book('baby', [
  ['bubble', '泡泡衣', 'guard', 15, 9, '获得 24 点护盾。', 0],
  ['skip', '跳跳星', 'level', 18, 4, '星光在至多三只山怪间跳跃。'],
])
book('warrior', [
  ['crescent', '破浪', 'slash', 18, 3, '斩出贯穿前方的弯月，命中一排目标。', 8],
  ['iron', '铜壁', 'guard', 22, 10, '获得 60 点护盾，短暂无敌。', 0],
  ['rage', '沸血', 'swirl', 30, 14, '持续 6 秒，普攻加速，命中时恢复生命。', 0],
  ['whirl', '回风斩', 'swirl', 24, 6, '贴身旋击三次，每次都能随你移动。', 0],
])
book('hunter', [
  ['draw', '满月', 'arrow', 14, 2.6, '重击单体。目标生命越多，威力越强。', 12],
  ['sight', '千里眼', 'arrow', 18, 5, '最远锁定 14 步，标记 7 秒，所有伤害增加 30%。', 14],
  ['flock', '惊雀', 'rain', 22, 5, '同时攻击扇形区域内至多五个目标。', 11],
  ['seek', '巡风', 'arrow', 20, 6, '三枚追踪光羽依次飞出，目标倒下后自动寻敌。', 12],
  ['thread', '贯日', 'beam', 22, 4.5, '光羽贯穿直线上的每一个目标。', 13],
  ['shower', '落羽', 'rain', 28, 8, '在目标脚下连续降下三阵光羽。', 12],
  ['lament', '暮声', 'poison', 20, 6, '附上紫雾，持续伤害并减速 4 秒。', 12],
  ['oracle', '日轮', 'level', 26, 12, '恢复 30 点护盾，6 秒内每次普通攻击追加两道光羽。', 0],
  ['frenzy', '疾风狩', 'swirl', 32, 11, '短时间内连续追击六次，优先追击标记目标。', 12],
])
book('mage', [
  ['ice', '雪棱', 'frost', 12, 2, '冰结单体，使其移速降低 60%，持续 4 秒。'],
  ['ember', '火萤', 'fire', 12, 2, '点燃目标，再灼烧三次。'],
  ['spark', '引雷', 'storm', 16, 3, '雷电跃向附近目标，击碎冰结时造成额外伤害。'],
  ['mend', '甘霖', 'heal', 25, 9, '恢复 32% 最大生命，满血时转化为 32 点护盾。', 0],
  ['floe', '潮汐冰', 'frost', 22, 5, '寒潮涌向前方，冰结扇形区域内的目标。'],
  ['flare', '熔阳', 'fire', 25, 5, '引爆火球，灼烧小范围内的所有目标。'],
  ['beacon', '雷种', 'storm', 23, 6, '放下持续放电的星阵，三次追击阵内目标。'],
  ['blizzard', '封山雪', 'frost', 32, 9, '大范围降雪四次，反复冰结。'],
  ['meteor', '天坠', 'fire', 34, 9, '短暂蓄力后，陨星在指定地点轰然落下。'],
  ['tempest', '万霆', 'storm', 36, 10, '两轮广域雷击，可同时击碎多只山怪的冰结。'],
])
book('gunner', [
  ['focus', '聚星', 'pulse', 15, 3, '把三次灵力凝成一次精准的重击。', 11],
  ['sonic', '震波核', 'pulse', 20, 5, '身边爆发声浪，减速 3 秒并消除附近的敌方灵弹。', 0],
  ['prism', '棱镜核', 'beam', 22, 5, '一道笔直的光带穿透目标并留下易伤标记。', 12],
  ['blaze', '赤焰核', 'fire', 22, 5, '锥形火浪，灼烧面前的山怪。', 8],
  ['nova', '焰花核', 'trap', 26, 6, '定点绽放两次，第二次波及范围更大。', 11],
  ['echo', '回响核', 'arrow', 30, 8, '连续发出八次短促的铃音，自动切换目标。', 11],
])
book('artisan', [
  ['survey', '探矿', 'craft', 8, 3, '指引你自动前往最近的青晶矿点。', 0],
  ['hammer', '震砧', 'craft', 20, 5, '震动大地，伤害并标记附近的山怪。', 0],
])
book('gardener', [
  ['root', '缠根', 'trap', 16, 5, '地面长出藤蔓，牵制目标周围的山怪。'],
  ['petal', '花信', 'heal', 24, 9, '花瓣随行，连续四次恢复生命。', 0],
])
book('billiards', [
  ['straight', '定点', 'beam', 14, 3, '以一束光击中单个目标，已被标记时追加一次回响。', 11],
  ['bank', '折光', 'pulse', 18, 4, '光球在附近目标之间反弹，最多五次。'],
  ['clear', '清台', 'swirl', 24, 7, '震荡周围，目标生命低于一半时伤害翻倍。', 0],
])
book('chess', [
  ['revive', '活眼', 'heal', 20, 8, '恢复 22% 最大生命，阵中每困住一个目标再恢复 6%。', 0],
  ['net', '围势', 'grid', 18, 5, '落下四方棋阵，限制阵内目标移动并持续造成伤害。'],
  ['castle', '守角', 'guard', 20, 9, '获得 38 点护盾并清除周围的敌方灵弹。', 0],
])
book('cards', [
  ['trick', '幻牌', 'storm', 17, 4, '召来牌灵的闪电，击中两只山怪并把下一张改为方片。'],
  ['deal', '飞花', 'card', 12, 2, '依次打出红心回血、方片重击、梅花减速。'],
  ['royal', '满堂彩', 'card', 28, 8, '掷出一手好牌，命中周围目标，每命中一只获得 8 点护盾。', 0],
])
export const skillTier = (p, id) => (p.mastery[id] >= 15 ? 3 : p.mastery[id] >= 5 ? 2 : 1)
export const barFor = (p, job = p.job) => p.bars[job] ?? books[job].slice(0, 4)
export function bindSkill(p, id, i) {
  const job = skills[id]?.job
  if (!job || !Number.isInteger(i)) return false
  const bar = [...barFor(p, job)]
  if (i < 0 || i >= bar.length) return false
  const j = bar.indexOf(id)
  if (j !== -1) bar[j] = bar[i]
  bar[i] = id
  p.bars[job] = bar
  return true
}
export function careerDefaults() {
  return {
    job: 'baby',
    community: 0,
    ward: 0,
    garden: 0,
    talents: [0, 0, 0, 0, 0, 0],
    practice: { tree: 0, flower: 0, mining: 0, forge: 0, fusion: 0 },
    mastery: {},
    bars: {},
    builds: {},
  }
}
export function validCareer(p) {
  const dict = (obj, check) =>
    obj && typeof obj === 'object' && !Array.isArray(obj) && Object.entries(obj).every(([k, v]) => check(k, v))
  return (
    validTalents(p) &&
    typeof p.job === 'string' &&
    available(p, p.job) &&
    p.ward <= 100 &&
    dict(
      p.practice,
      (k, v) => Object.hasOwn(careerDefaults().practice, k) && Number.isInteger(v) && v >= 0 && v <= 10,
    ) &&
    Object.keys(p.practice).length === 5 &&
    dict(p.builds, validStats) &&
    dict(p.mastery, (k, v) => Object.hasOwn(skills, k) && Number.isInteger(v) && v >= 0 && v <= 15) &&
    dict(
      p.bars,
      (job, a) =>
        Object.hasOwn(books, job) &&
        Array.isArray(a) &&
        a.length === Math.min(books[job].length, 4) &&
        new Set(a).size === a.length &&
        a.every((k) => typeof k === 'string' && books[job].includes(k)),
    )
  )
}

// Historical labels are an index to the contemporary sources in References.md.
// A blank entry indicates an original mechanic.
export const references = {
  crescent: '剑气',
  iron: '罡气',
  rage: '狂怒',
  draw: '劲射技',
  sight: '百步穿杨',
  flock: '飞蝗箭',
  seek: '诱导箭',
  thread: '气贯长虹',
  shower: '箭雨',
  lament: '叹息之箭',
  oracle: '后羿的启示',
  frenzy: '猎人的愤怒',
  ice: '冰箭',
  ember: '小火球',
  spark: '闪电弹',
  mend: '治愈术',
  floe: '寒冰冲击波',
  flare: '大火球',
  beacon: '雷星术',
  blizzard: '暴风雪',
  meteor: '流星',
  tempest: '雷暴术',
  focus: '点射',
  sonic: '声波类',
  prism: '光束类',
  blaze: '火焰类',
  nova: '爆裂类',
  echo: '连发类',
  survey: '探矿',
  straight: '早期点射',
  revive: '早期自疗',
}
export const traits = [
  ['近身', '每级提升近身普攻伤害 5%', '武士挥斩'],
  ['远攻', '每级提升远程普攻伤害 4%', '远程灵弹'],
  ['机巧', '每级缩短职业技能冷却 3%', '所有职业'],
  ['魔力', '每级提高职业技能伤害 4%', '所有职业'],
  ['愈合', '每级增加脱战回血 1 点 / 秒', '所有职业'],
  ['洞察', '每级提升会心额外伤害 10%', '幸运高于 3 时'],
]
export const unspent = (p) => p.level - 1 - p.talents.reduce((a, b) => a + b, 0)
export const validTalents = (p) =>
  Array.isArray(p.talents) &&
  p.talents.length === traits.length &&
  p.talents.every((n) => Number.isInteger(n) && n >= 0 && n <= 5) &&
  unspent(p) >= 0
