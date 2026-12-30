import { fishingMarkup } from './fishing.js'
import { echoes, reunited } from './chronicle.js'
import { maxMana } from './abilities.js'
import { jobs } from './professions.js'
import { icon } from './icons.js'
import { acts, charms, resources, chapter, mission, zones } from './content.js'
import { power, maxHP, rankXP, recipe } from './game.js'
import { drawMap } from './map.js'

export const mobile = typeof document !== 'undefined' &&
  (document.documentElement.hasAttribute('data-handheld') || window.matchMedia('(pointer: coarse)').matches)
export const $ = (id) => document.getElementById(id)
export const safe = (str) =>
  String(str).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
export const btn = (action, label, cls = 'small', title = '') =>
  '<button type="button" class="' +
  cls +
  '" data-action="' +
  action +
  '" title="' +
  title +
  '">' +
  label +
  '</button>'
export const primary = (action, label) => btn(action, label, 'primary')
const crest = `<svg class="crest" viewBox="0 0 200 76" fill="none" stroke="#f9d88d" stroke-width="1.6" stroke-linejoin="round">
<path d="M1 59h44l10-7h19m-51 1h17l11-8 9 2 9-9 10 5M199 59h-44l-10-7h-19m51 1h-17l-11-8-9 2-9-9-10 5"/>
<circle cx="100" cy="33" r="31" opacity=".4"/><path d="M100 7v11m-6-6q6-8 12 0l-6 6zM77 50q6-7 7-19a16 16 0 0 1 32 0q1 12 7 19Q100 60 77 50z" fill="#183838"/>
<path d="M81 44q19 7 38 0M85 29q15 6 30 0m-30 5q15 6 30 0m-25-7 3-5m-3 28q10 4 20 0M94 55q6 16 12 0"/>
<path d="m100 62 4 6-4 7-4-7zM60 29l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM140 14l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#ffdc8b" stroke="none"/></svg>`
const portrait = `<svg viewBox="0 0 60 60" fill="#2b2539"><clipPath id="face"><circle cx="30" cy="30" r="30"/></clipPath><g clip-path="url(#face)">
<path fill="#3f7cb8" d="M6 60Q8 45 30 42Q48 44 54 60"/><circle cx="30" cy="11" r="10"/><path d="M6 35Q4 9 30 9Q55 9 54 36L49 44 11 45Z"/>
<ellipse fill="#ffbd85" cx="30" cy="33" rx="18" ry="17"/><path fill="#db4130" d="M10 42Q31 53 50 41L48 51 26 57 11 50ZM19 10Q30 7 42 11L41 15 19 15"/>
<path d="M10 36Q4 17 29 12Q52 13 49 32L38 20 43 27 36 24 19 31 24 25 13 32Z"/>
<path d="M10 26Q16 10 36 16L28 17 17 26 21 20Z" fill="#494056"/><ellipse cx="22" cy="35" rx="2" ry="3.5"/><ellipse cx="39" cy="35" rx="2" ry="3.5"/>
<path d="M27 41Q30 43 33 41" fill="none" stroke="#8a4330"/><circle cx="43" cy="14" r="4" fill="#f7ca67"/><circle cx="42" cy="13" r="1.4" fill="#fffbd0"/>
</g></svg>`
export const soundIcon = (muted) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" width="21" height="21"><path d="M3 9h4l5-5v16l-5-5H3z"/><path d="${muted ? 'M16 9l6 6m0-6-6 6' : 'M16 8q4 4 0 8m3-11q7 7 0 14'}"/></svg>`
export function title(menu, muted) {
  $('start').innerHTML = `<i class="corner"></i><i class="corner last"></i>
    <div class="cover">${crest}<h1>铃渡</h1><div class="subtitle">雾岭归风</div>
    <p>${menu ? safe(menu.name) + '　·　' + jobs[menu.job][0] + ' ' + menu.level + ' 级　·　' + acts[chapter(menu)][0] : '风过山野，谁又摇响了檐下的铃'}</p>
    ${primary(menu ? 'continue' : 'new', menu ? '继续旅程' : '启程')}
    ${menu ? btn('new', '新的旅程', 'outline') : ''}
    <div class="cover-buttons">${btn('import', '导入存档', 'minor')}<span style="margin-top:18px;color:#dec58f">·</span>${btn('help', '玩法说明', 'minor')}</div>
    </div><div class="signature">山野游记　 /　第一卷</div>
    ${btn('mute', soundIcon(muted), 'sound round', '开关声音')}`
}
const skills = [
  ['bolt', '空格', '灵弹 · 按住连续攻击最近的敌人'],
  ['bloom', 'Q', '鸣响 · 对周围敌人造成范围伤害'],
  ['dash', 'Shift', '闪避 · 快速移动并短暂无敌'],
  ['potion', 'R', '回春露 · 恢复 55% 生命'],
]
// These actions also need to work with a second finger while steering.
export const touchActions = '#skills button, #assist, #prompt'
export function makeHUD(muted) {
  $('hud').innerHTML = `<div id="base"></div>
    <div id="feed" role="log" aria-label="旅途记录" data-group="all"></div>
    <div id="channels"><button class="chosen" data-action="feed-all">全部</button><button data-action="feed-tales">见闻</button><button data-action="feed-hunt">战斗</button></div>
    <button data-action="style" id="styleSwitch" class="glass" title="切换界面和视角 V"></button>
    <button data-action="bag" id="stats"  class="glass" title="角色与背包 B">
    <div class="avatar">${portrait}<i id="level"></i></div>
    <div class="vials"><i><b id="blood"></b></i><i><b id="magic"></b></i></div><div class="bars"><div class="between"><b id="name"></b><span id="coins">${icon('coin', 18)}<span id="money"></span></span></div>
    <div class="meter"><div id="life"></div><span id="hp"></span></div><div class="meter xp"><div id="exp"></div></div></div></button>
    <div id="careerNav">
      <button id="jobButton" data-action="book" class="glass"><kbd>K</kbd><span id="jobName"></span></button>
      <button id="leisureButton" data-action="leisure" class="glass"><kbd>L</kbd><span id="community"></span></button>
    </div>
    <div id="trainingNav" class="glass"><div class="practice-record"><strong id="cue" hidden></strong><span id="score"></span><i id="iceClock" hidden></i></div>
    <button type="button" class="small" id="retry" data-action="drill" hidden></button>${btn('exit-train', '结束试用 Esc', 'small')}</div>
    <button id="quest" data-action="journal" title="打开手记 J"><strong id="chapter"></strong><small id="task"></small></button>
    <button id="mini" data-action="map" title="全图 M"><canvas width="320" height="320" id="radar"></canvas><b class="glass" id="zone"></b></button>
    <button id="menu" data-action="pause" class="round" title="暂停和存档 Esc"><svg width="19" height="19" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 6h18M3 12h18M3 18h18"/></svg></button>
    <button id="toggle" data-action="mute" class="round" title="开关声音">${soundIcon(muted)}</button>
    <div id="skills" class="glass"><div id="energyBar"><div id="energy"></div><strong id="breath"></strong><b id="ward"></b><b id="buff"></b></div>
    <div id="abilityBar"></div>${skills.map(([id, key, desc]) => btn(id, icon(id, 43) + '<span id="cd-' + id + '"></span><kbd>' + key + '</kbd>' + (id === 'potion' ? '<i id="pot"></i>' : ''), 'skill', desc)).join('')}</div>
    <div id="dock"><button class="glass extra" data-action="map">地图 M</button><button class="glass extra" data-action="bestiary">图鉴 N</button>${[
      ['journal', 'book', '手记 J'],
      ['bag', 'bag', '背包 B'],
      ['return', 'house', '回村 H'],
    ]
      .map(([id, img, text]) => btn(id, icon(img, 30) + text, 'glass'))
      .join('')}</div>
    <button id="help" data-action="help"><kbd>?</kbd> 操作指南</button>
    <button class="glass" id="prompt" data-action="interact" hidden></button>
    <div id="boss" class="glass" hidden><b id="bossText">守岭兽</b><div class="meter"><div id="bosslife"></div></div></div>
    <div class="banner" id="banner" hidden><strong id="headline"></strong><small id="subline"></small></div>`
  if (mobile) arrangeTouchHUD()
}
// Preserve the desktop action IDs so both layouts share combat and inventory state.
function arrangeTouchHUD() {
  const label = (id, text) => $(id).setAttribute('aria-label', text)
  $('hud').insertAdjacentHTML('beforeend', `
    <div id="pad" aria-hidden="true"><div id="thumb"></div></div>
    <nav id="shortcuts" aria-label="旅途菜单"></nav>
    <div id="boons"></div>
    <button id="assist" data-action="assist" aria-pressed="false">自动普攻</button>`)
  for (const [id, action, art, text] of [
    ['jobButton','book','staff','职业'], ['leisureButton','leisure','charm','百戏坊'],
    ['bagButton','bag','bag','行囊'], ['menu','pause','bell','菜单'],
  ]) {
    let el = $(id)
    if (!el) el = document.createElement('button')
    el.id = id
    el.dataset.action = action
    el.className = 'shortcut'
    el.title = text
    el.innerHTML = icon(art,25) + '<span>' + text + '</span>'
    $('shortcuts').append(el)
  }
  $('careerNav').innerHTML = '<span id="jobName"></span><span id="community"></span>'
  $('boons').append($('buff'),$('ward'))
  $('stats').querySelector('.bars').insertBefore($('energyBar'),$('stats').querySelector('.xp'))
  for (const [id, name] of [['bolt','普攻'],['potion','回春'],['bloom','鸣响'],['dash','闪避']]) {
    const el = $('cd-'+id).parentElement
    el.title = name
    el.setAttribute('aria-label', name)
    el.querySelector('kbd').textContent = name
  }
  $('trainingNav').querySelector('[data-action=exit-train]').textContent = '退出演武场'
  $('stats').title='行囊与装备'
  $('quest').title='山野手记'
  label('mini', '查看舆图与驿车')
  label('quest', '查看手记并追踪任务')
}
const set = (id, s) => {
  if ($(id).textContent !== String(s)) $(id).textContent = s
}
const width = (id, f) => {
  $(id).style.width = Math.max(0, Math.min(100, 100 * f)) + '%'
}
export function updateHUD(game) {
  const p = game.p,
    c = chapter(p)
  const classic = document.body.classList.contains('classic')
  set('styleSwitch', classic ? '近景 V' : '经典 V')
  $('blood').style.height = (100 * p.hp) / maxHP(p) + '%'
  $('magic').style.height = (100 * game.mana) / maxMana(p) + '%'
  set('name', p.name)
  set('level', p.level)
  set('hp', Math.ceil(p.hp) + ' / ' + maxHP(p))
  set('money', p.coin)
  width('life', p.hp / maxHP(p))
  width('exp', p.level === 20 ? 1 : p.xp / rankXP(p.level))
  set('chapter', '◇  ' + acts[c][0])
  set(
    'task',
    game.wave
      ? '矿铃响动 · 击退第 ' + game.wave + ' / 2 波'
      : mission(p)[0] + (c === 0 ? '　' + p.wind + '/3' : ''),
  )
  set('zone', zones[game.zone].name + (classic ? ' · M' : ''))
  $('mini').title = (mobile ? '地图　' : '全图 M　') + Math.round(p.x) + ', ' + Math.round(p.z)
  set('pot', p.potion)
  for (const [id] of skills) {
    const el = $('cd-' + id),
      cd = game.cd[id]
    el.hidden = cd <= 0
    if (cd > 0) set('cd-' + id, id === 'bolt' ? '' : cd.toFixed(1))
  }
  // The far rune may project underneath the skill bar, especially in close view.
  // Keep the same navigation available without tapping that part of the world.
  const rune = mobile && game.seal
  const near = rune ? null : game.near
  const prompt = $('prompt')
  prompt.hidden = (!near && !rune) || rune?.charge > 0
  if (rune && prompt.dataset.unit !== 'seal') {
    prompt.dataset.unit = 'seal'
    prompt.dataset.action = 'resonate'
    prompt.textContent = '走入金阵'
  } else if (near && prompt.dataset.unit !== near.id) {
    prompt.dataset.unit = near.id
    prompt.dataset.action = 'interact'
    prompt.innerHTML = (mobile ? '' : '<kbd>E</kbd>') + near.action + ' · ' + near.name
  }
  $('boss').hidden = !game.bossActive
  if (game.bossActive) {
    width('bosslife', game.boss.hp / game.boss.max)
    set(
      'bossText',
      game.seal
        ? game.seal.charge > 0 ? '阵中站稳 · 即将破盾' : (mobile ? '守岭兽结盾 · 走入金阵' : '结盾 · 走进金色符阵，停留片刻')
        : '守岭兽　' + Math.ceil((100 * game.boss.hp) / game.boss.max) + '%',
    )
    $('bosslife').classList.toggle('shielded', !!game.seal)
  }
  $('banner').style.visibility = game.bossActive ? 'hidden' : 'visible'
  drawMap($('radar'), game, true)
}
export function popup(title, art, body, cls = '', close = true) {
  $('popup').hidden = false
  $('popup').innerHTML =
    `<section class="panel ${cls}" role="dialog" aria-label="${title}">${close ? btn('close', '×', 'close', mobile ? '关闭' : '关闭 Esc') : ''}<h2>${icon(art, 35)}${title}</h2>${mobile ? '<div class="panel-body">' + body + '</div>' : body}</section>`
}
export function toast(text) {
  const el = document.createElement('div')
  el.textContent = text
  $('notice').prepend(el)
  setTimeout(() => el.remove(), 2700)
}
let timer
export function banner(head, sub) {
  clearTimeout(timer)
  $('banner').hidden = false
  set('headline', head)
  set('subline', sub)
  timer = setTimeout(() => ($('banner').hidden = true), 2350)
}
export const row = (art, name, info, action = '') =>
  `<div class="row">${icon(art, 36)}<div>${name}<small>${info}</small></div>${action}</div>`
export const actions = (...buttons) => '<div class="actions">' + buttons.join('') + '</div>'
const quote = (t) => '<p class="quote">' + t + '</p>'
export function createPage(backup) {
  popup(
    '风铃的主人',
    'bell',
    `<label for="heroName">旅人的名字</label>
    <input id="heroName" autocomplete="off" maxlength="8" value="小渡">
    <p>村口的风铃碎了，雾从山那头漫下来。槐翁把最后两枚玉佩交给了你，挑一枚带上吧。</p>
    <div class="grid">${charms
      .slice(0, 2)
      .map(([i, n, s], k) =>
        btn(
          'start-' + k,
          icon(i, 38) + '<strong>' + n + '</strong><small>' + s + '</small>',
          'choice' + (k ? '' : ' selected'),
        ),
      )
      .join('')}</div>
    <p class="dim">${mobile ? '从宝宝开始。点「职业」选法师可练碎冰，点小地图可乘驿车。' : '以宝宝身份启程。按 K 试用职业，战斗 10 级或社区 5 级可以转职。按 M 乘驿车，N 查图鉴。'}</p>
    ${backup ? '<p class="dim">开始新旅程会替换当前的自动存档。可先导出原有存档。</p>' : ''}
    ${actions(backup ? btn('export', '导出旧存档') : '', primary('begin', backup ? '替换并启程' : '走进铃渡村'))}`,
  )
}
const inventory = (p, items = Object.keys(resources)) =>
  '<div class="grid three">' +
  items.map((k) => '<div class="item">' + icon(k, 26) + resources[k] + '<b>' + p[k] + '</b></div>').join('') +
  '</div>'
const price = (cost) =>
  Object.entries(cost)
    .map(([k, n]) => n + ' ' + resources[k])
    .join(' · ')
const names = { staff: '响铃杖', coat: '行旅衣' }
export function bagPage(p) {
  popup(
    '行囊与装备',
    'bag',
    `
    <div class="between"><strong>${safe(p.name)}　${p.level} 级</strong><small>经验 ${p.level === 20 ? '已满' : p.xp + ' / ' + rankXP(p.level)}</small></div>
    <p>生命 ${Math.ceil(p.hp)} / ${maxHP(p)}　灵力 ${power(p)}　减伤 ${2 * p.coat + (p.job === 'warrior' ? 3 : 0)}　护盾 ${p.ward}</p>
    <div class="grid">${Object.keys(names)
      .map((k) => '<div class="item">' + icon(k, 32) + names[k] + ' +' + p[k] + '</div>')
      .join('')}</div>
    <h3>随身物品</h3>${inventory(p)}
    <h3>护符　<small>每次可佩戴一枚</small></h3>
    ${p.charms.map((i) => row(...charms[i], btn('wear-' + i, p.charm === i ? '已佩戴' : '佩戴', p.charm === i ? 'small selected' : 'small'))).join('')}
    ${actions(btn('guide-smith', '前往工坊'), btn('guide-doctor', '前往药铺'), primary('close', '继续'))}`,
    'wide bag-page',
  )
}
export function journalPage(p) {
  const c = chapter(p),
    a = acts[c]
  popup(
    '山野手记',
    'book',
    `<h3>${a[0]}${c === 0 ? ' · ' + p.wind + '/3' : ''}</h3><p>${mission(p)[1]}</p>
    <div class="grid three">${[
      ['wind', '清风', p.wind === 3],
      ['fire', '铃舌', p.fox],
      ['ore', '铃身', p.rock],
    ]
      .map(([i, n, ok]) => '<div class="item">' + icon(i, 25) + n + '<b>' + (ok ? '✓' : '—') + '</b></div>')
      .join('')}</div>
    ${actions(btn('map', '查看全图'), primary('guide', '前往目标'))}
    <p class="quote">${echoes[c]}</p>
    ${actions(btn('memories', '渡铃旧事'), btn('letters', '读信 ' + p.letters.length + '/3'), btn('bestiary', '山野图鉴'))}
    <h3>村里的事</h3>
    ${row('book', '第四十一张船票', p.delivery ? '已交信 · ' + (p.delivery === 'boots' ? '驿路轻靴，移速 +12%' : '归舟灯，脱战每秒多恢复 3 点生命') : '帮小满找回三封信。去旧垦谷、南芦湾和白汀冰湖寻找线索。', btn('guide-post', '找小满'))}
    ${reunited(p) ? row('bell', '头班渡船', '村里的孩子在钓台南边等你。', btn('guide-reed', '见阿苇')) : ''}
    ${row('coin', '百戏市集', '冬青在村西南支起了摊子。', btn('guide-market', '赶集'))}
    ${row('fish', '一碗鱼汤', p.tea ? '喝过阿蘅的鱼汤，生命上限 +22。' : '给药师阿蘅带一条月鳞鱼和两株百露草。', btn('guide-doctor', '找阿蘅'))}
    ${row('fish', '桃花逆流', '在渡口连续钓起三尾月鳞鱼，看看第四竿有什么不同。', btn('guide-fishing', '去钓鱼'))}
    ${row('house', '旧院新居', p.house ? '小院已经修复，可回家领取补给。' : '修复小院需要 50 铜钱和 3 青晶。', btn('guide-home', '回小院'))}
    <p class="dim">走过 ${p.visited.length}/${Object.keys(zones).length} 个区域　·　打开 ${p.chests.length}/4 个遗箱　·　击败 ${p.kills} 只山怪</p>`,
  )
}
export function npcPage(n, p) {
  const trade = inventory(p)
  if (n.id === 'reed')
    popup(
      '阿苇 · 头班渡船',
      'bell',
      quote('我从北岸给你带了件东西。伸手，别松开。') +
        '<p>他往你手里放了一只折得歪歪扭扭的纸船。拆开一看，是一张盖过两次戳的旧票。一面是去年冬天的日期，另一面，墨还没干。</p>' +
        quote(
          p.delivery === 'boots'
            ? '你鞋底上的花纹我认得。姐姐来接我那天，我也穿了这样一双。'
            : '站在对岸时，我认得那盏灯。姐姐说，有人一直替我提着。',
        ) +
        actions(primary('close', '挥手道别')),
    )
  else if (n.id === 'doctor')
    popup(
      n.name,
      'herb',
      quote('百露草长在路边，叶尖闪着光。带两株给我，就能熬一瓶回春露。') +
        trade +
        row(
          'potion',
          '回春露 · 恢复 55% 生命',
          '一瓶 8 铜钱，或用 2 株百露草换取。',
          btn('buy', '买一瓶') + btn('brew', '换一瓶'),
        ) +
        row(
          'fish',
          '月鳞鱼汤',
          p.tea ? '生命上限已提高 22 点。' : '月鳞鱼 ×1，百露草 ×2。永久增加 22 点生命。',
          p.tea ? '' : btn('soup', '喝鱼汤'),
        ) +
        row('coin', '卖出月鳞鱼', '每条换取 15 铜钱。', btn('sell', '卖一条')) +
        actions(primary('close', '告辞')),
    )
  else if (n.id === 'smith')
    popup(
      n.name,
      'staff',
      quote(
        (p.fox && !p.rock ? '铃舌上有蓝粉，和那天我留在矿井里的铃身一样。' : '') +
          '矿场的青晶最纯。再掺些山怪掉落的灵砂，就能让装备更趁手。',
      ) +
        trade +
        Object.keys(names)
          .map((k) => {
            const cost = recipe(p, k)
            return row(
              k,
              names[k] + ' +' + p[k] + '　' + (k === 'staff' ? '灵力 +6 / 级' : '生命 +18、减伤 +2 / 级'),
              cost ? price(cost) : '已达最高等级',
              cost ? btn('forge-' + k, '强化') : '',
            )
          })
          .join('') +
        actions(btn('guide-mine', '前往矿场'), primary('close', '告辞')),
    )
  else if (n.id === 'elder') {
    const c = chapter(p)
    const line =
      c === 3
        ? '矿工那夜撞断了铃，才叫醒全村人。鲁七把这道裂纹留给了我。来，把它们合在一起吧。'
        : c === 5
          ? p.delivery
            ? '第四十一张船票，是小满弟弟的。敲钟吧，第一班船去接他。'
            : '守岭兽在数人。那四十一道线里，有一道没写名字。敲钟开渡吧。'
          : c === 6
            ? '山雾偶尔会凝成守岭兽的影子。想再试试自己的身手吗？'
            : mission(p)[1]
    popup(
      n.name,
      'bell',
      quote(line) +
        actions(
          btn('journal', '翻开手记'),
          [3, 5, 6].includes(c)
            ? primary('elder', c === 3 ? '重铸风铃' : c === 5 ? '敲响风铃' : '开启试炼 ' + (p.trial + 1))
            : primary('guide', '前往目标'),
        ),
    )
  } else if (n.id === 'home')
    popup(
      '柳荫小院',
      'house',
      p.house
        ? quote('炉火正旺，屋檐上的小铃晃个不停。在这里歇歇脚吧。') +
            row('potion', '小院补给', '休息恢复全部生命，回春露不足 5 瓶时免费补足。', btn('rest', '休息'))
        : quote('旧屋的房梁塌了。换几块青晶，再请村里的木匠来修一修，便能住下。') +
            trade +
            actions(primary('repair', '修复 · 50 铜钱和 3 青晶')),
    )
  else if (n.id === 'fishing') popup(n.name, 'fish', fishingMarkup(), 'angling')
  else if (n.walker) {
    const friend = p.companion === n.id
    popup(
      n.name,
      'wind',
      quote(
        n.variant === 3
          ? '我沿河找药。听说有人在东边的花野里，捡到了旅人留下的箱子。'
          : n.variant === 4
            ? '我刚从东坡回来，那些栗鬃猪冲起来可快了。咱们搭个伴？'
            : '北桥能直通绯叶林。要往雾岭去的话，我也想去看看。',
      ) +
        '<p class="dim">同行者会帮你攻击交战中的山怪。一次可以邀请一位。</p>' +
        actions(btn('close', '告辞'), primary('follow', friend ? '就此别过' : '邀请同行')),
    )
  }
}
export function help() {
  if (mobile) {
    return popup('行走山野', 'book', `
      <p>从铃渡村向右过桥，击败三只花野小兽，收集清风。左上角点任务可追踪目标。</p>
      ${[
        ['移动','左手拖动摇杆。也可轻点地面寻路，点人物或宝箱自动走近。'],
        ['战斗','按住普攻，持续攻击范围内的敌人。点选怪物可追击，轻推摇杆解除追击。'],
        ['自动','开启「自动普攻」后，附近有目标就会出手。再点一次可关掉，乘车时自动关闭。'],
        ['闪避','朝摇杆方向翻滚，避开红圈。鸣响攻击周围敌人，回春可补充生命。'],
        ['职业','点职业，选法师可练碎冰。下方点技能、换页，普攻命中恢复灵息。'],
        ['成长','战斗 10 级可选战斗职业。百戏坊、采集和钓鱼能提升社区等级，5 级开放其他职业。'],
        ['驿路','点小地图，选站名乘车，或点地图步行。到旧垦谷、南芦湾与白汀冰湖寻找驿信。'],
        ['驿信','手记里点「读信」，可在地图标一个顺路目标。进「渡口旧影」按住摇铃看往事。'],
        ['闲游','连钓三尾月鳞鱼，下一竿会遇到桃花逆流。在百戏坊的台球桌旁可以练习借库。'],
        ['视角','双指捏合缩放。菜单中能切换远近、调节画质、导入和导出存档。'],
      ].map(([k,v]) => '<div class="row"><strong>'+k+'</strong><div>'+v+'</div></div>').join('')}
      ${actions(primary('close','知道了'))}`, 'wide')
  }
  popup(
    '行走山野',
    'book',
    `<p>从村子向右过桥，击败三只花野小兽，收集清风。小地图上的金星指向主线目标。遇见路过的行者，也可以邀他们一起上路。</p>
    ${[
      ['WASD / 方向键', '移动，或点击地面自动走到那里'],
      ['空格', '按住连续攻击，也可点选怪物追击'],
      ['鼠标右键', '按住，朝光标方向攻击'],
      ['K / L', '职业、试用和自选配点 / 百戏坊的球台、棋牌、果园和工坊'],
      ['1 – 4 / X', '施放职业技能 / 翻页。普攻命中可恢复灵息'],
      ['转职', '战斗 10 级选战斗职业，社区 5 级选生产或娱乐职业。采集、钓鱼和百戏坊可提升社区等级。'],
      ['Q / Shift', '鸣响造成范围伤害 / 朝移动方向闪避'],
      ['R / E', '喝回春露 / 与附近人物或物品互动'],
      ['J / B / M', '手记 / 背包 / 全图，点击地图即可前往'],
      ['H / Esc', '脱战回村 / 暂停、保存和导出存档'],
      ['N / V', '查看山野图鉴 / 切换经典远景与近景'],
      ['驿路', '按 M 点站名乘车。去旧垦谷、南芦湾、白汀冰湖找回三封信，再去村西找小满。'],
      ['滚轮', '拉近或拉远视角'],
    ]
      .map(([k, v]) => '<div class="row"><kbd>' + k + '</kbd><div>' + v + '</div></div>')
      .join('')}
    ${actions(primary('close', '知道了'))}`,
    'wide',
  )
}
