// The guide keys represent species, not transient enemy IDs or individual skins.
export const species = (e) => (e.elite === 'fox' ? 'vixen' : e.elite === 'rock' ? 'basalt' : e.kind)
export const entries = {
  butterfly: [
    '绢粉蝶',
    'field',
    '一张旧船票',
    '每年开渡那天，孩子们用桃花汁给旧票染色。落在票上的蝶也染了一圈粉边。',
    '三片花粉同时飞来，中间留着窄缝。斜着走能避开。',
  ],
  gecko: [
    '苔背蜥',
    'vale',
    '会动的青瓦',
    '谷里最后一户人家搬走时，把瓦缝里的蜥蜴也带上了。隔天它们又沿着车辙爬了回来。',
    '靠近后会从侧面跳扑。等脚下红圈出现再移开。',
  ],
  slime: [
    '露团',
    'field',
    '第一声风',
    '露团每晚挤在桥下，收拢檐铃摇落的风。它们一紧张，肚子里就会响起渡船出发前的短哨。',
    '靠得很近才出招。退到红圈以外，等它落地。',
  ],
  boar: [
    '栗鬃猪',
    'field',
    '栗壳藏在鬃里',
    '入秋时它们替老樵夫拱开栗苞。如今整片坡上，再没有人来收走那半筐小栗子。',
    '扑向你刚才站的地方，侧移后留意第二只。',
  ],
  crab: [
    '苇甲蟹',
    'shore',
    '送错的信',
    '它们偏爱带蜡的东西。苇滩上时常响起咔嗒声，是小蟹用螯给信封盖章。',
    '贴近会横挪，双螯落下前的红圈比身体大一圈。',
  ],
  moth: [
    '花灯蛾',
    'woods',
    '灯油的味道',
    '引路石灯用山茶油。灯熄了，蛾群就在旧石座边绕圈，直到天亮。',
    '保持距离时放出灵弹。绕行比直退更容易躲。',
  ],
  fox: [
    '赤耳狐',
    'woods',
    '一长两短',
    '赤耳狐能分辨山里的哨音。走失的矿工吹一长两短，山梁上就会出现一双红耳朵。',
    '会跳过空地直扑而来，落点在起跳前就已确定。',
  ],
  vixen: [
    '绯尾',
    'woods',
    '守灯的狐狸',
    '它的颈圈里藏着一枚铜舌。咬断系绳那天，它把最后一班船的人都领上了高坡。',
    '点亮任意两盏石灯引它现身。它落地后有短暂空隙。',
    'fox',
  ],
  golem: [
    '晶岩灵',
    'mine',
    '矿工的午饭',
    '矿工曾靠它们敲响午饭铃。现在矿车空着，山腹里每天正午还会传出三下闷响。',
    '起手慢。石臂抬高时离开脚下的震圈。',
  ],
  wisp: [
    '雾灯',
    'ridge',
    '一盏没有灯芯的灯',
    '雾灯学着矿灯的颜色点亮自己。看见两盏一同飘远，别跟着走，真灯从来都挂在原地。',
    '灵弹飞得慢，边走边出手。矿车附近也有它们的踪影。',
  ],
  basalt: [
    '苍晶岩灵',
    'mine',
    '铜上的指纹',
    '巨灵胸前的铜片来自裂开的渡铃。洪水那一夜，它用双臂托住了将塌的矿道。',
    '在旧矿车处敲铃并守过两波。它重击的范围远大于普通晶岩灵。',
    'golem',
  ],
  hare: [
    '霜铃兔',
    'lake',
    '冰下的声音',
    '冰湖初封，霜铃兔会把从山路上捡来的亮片埋在薄雪下。耳尖贴地，就能听见远处的脚步。',
    '连跳两次。第一圈落下后别急着站定。',
  ],
  guardian: [
    '缄默的守岭兽',
    'ridge',
    '最后一班渡船',
    '渡口的旧约刻在石柱背面。只要山里还有一个人没回家，守岭兽便不许最后一班船离岸。',
    '带上重铸的铃。两次结盾都要走入金色符阵，停留到它发亮。',
  ],
}
export const letters = [
  {
    key: 'vale',
    animal: 'gecko',
    title: '沾着谷壳的信',
    by: '老谷仓 · 禾叔',
    line: '小满，收麦那天水漫过门槛，是只红狐狸把我们往高处赶。我丢了半仓麦子，捡回一条命。等船通了，替我送一袋新面去北坡。',
  },
  {
    key: 'shore',
    animal: 'crab',
    title: '洗掉半行的信',
    by: '芦湾 · 渡船娘',
    line: '小满，我数过了，四十个村人，四十件蓑衣。可船票撕了四十一张。最后上来的那个孩子，手里一直攥着你那只小邮包。',
  },
  {
    key: 'lake',
    animal: 'hare',
    title: '折成纸船的信',
    by: '白汀冰湖 · 阿苇',
    line: '姐姐，船票是我的。那夜你推我上船，自己却留在岸上等人。北岸的路全让雪埋了。我在山顶敲了好久的冰，想让你知道我平安。明年开春，来接我吧。',
  },
]
export const echoes = [
  '槐翁把一张没写名字的船票塞给你。票背只画了三道弯弯的风纹。村口的渡铃已经哑了整整一个冬天。',
  '把三缕风拢在掌心，里面传来一长两短的哨声。采药人说，这是旧时矿工迷路时用的暗号。',
  '绯尾松开牙关，吐出一枚刻着水位线的铃舌。铜上沾着蓝粉，鲁七一眼认出，那是西边的矿砂。',
  '旧矿车底有一张发皱的工单。上面写着「渡铃一口，借作山洪警铃，用毕即还」。背面没有归还的日期。',
  '鲁七把裂痕原样留了下来。新铸的铃第一次响，山顶立刻回了一声。那声音慢了半拍，像谁在等你回答。',
  '守岭兽低下头。它守了整整一冬的石柱背后，刻着四十一道短线。最后一道很浅，只有孩子的小指那么长。',
  '槐翁把空船拴回岸边。水面上又有了灯影。船头多放了一双小靴子，等着下一个从山里回家的人。',
]
export const reunited = (p) => !!(p.delivery && (p.clear || p.trial))

// Pin the clue, not one creature. Any live member of this species can yield the
// letter, so the envelope follows the closest one without changing the route.
export function toggleMail(game, key) {
  if (!letters.some((l) => l.key === key) || game.p.letters.includes(key)) return
  game.mailMark = game.mailMark === key ? null : key
}
export function mailTarget(game) {
  if (!game.mailMark || game.p.letters.includes(game.mailMark)) return null
  const clue = letters.find((l) => l.key === game.mailMark)
  if (!clue) return null
  let best = null, distance = Infinity
  for (const enemy of game.enemies) {
    if (enemy.dead || species(enemy) !== clue.animal) continue
    const d = Math.hypot(enemy.x - game.p.x, enemy.z - game.p.z)
    if (d < distance) {
      best = enemy
      distance = d
    }
  }
  return best
}
// The first two versions tracked one-off victories but not individual wild species.
export function freshRecord(old = {}) {
  const tally = {}
  if (old.fox) tally.vixen = 1
  if (old.rock) tally.basalt = 1
  if (old.wins) tally.guardian = old.wins
  return { tally, letters: [], delivery: '' }
}
export function validRecord(p) {
  return (
    p.tally &&
    !Array.isArray(p.tally) &&
    Object.entries(p.tally).every(
      ([k, n]) => Object.hasOwn(entries, k) && Number.isSafeInteger(n) && n > 0 && n <= p.kills,
    ) &&
    Object.values(p.tally).reduce((sum, n) => sum + n, 0) <= p.kills &&
    new Set(p.letters).size === p.letters.length &&
    p.letters.every((k) => letters.some((l) => l.key === k && p.tally[l.animal])) &&
    (p.delivery === '' || (['boots', 'lamp'].includes(p.delivery) && p.letters.length === 3))
  )
}
export function recordDefeat(game, e) {
  const p = game.p,
    k = species(e)
  p.tally[k] = (p.tally[k] || 0) + 1
  if (p.tally[k] === 1) game.emit('news', ['图鉴', '初见 ' + entries[k][0] + ' · ' + entries[k][2]])
  const l = letters.find((t) => t.animal === k)
  if (l && !p.letters.includes(l.key)) {
    p.letters.push(l.key)
    if (game.mailMark === l.key) game.mailMark = null
    game.say('拾到「' + l.title + '」 · 驿信 ' + p.letters.length + '/3')
    game.emit('news', [
      '驿路',
      p.letters.length === 3 ? '三封信已齐，回村找邮差小满。' : l.by + '的信，封面只写了「小满收」。',
    ])
    game.sfx('level')
  }
}
