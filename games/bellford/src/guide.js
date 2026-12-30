import { entries, letters, echoes, species, reunited, toggleMail } from './chronicle.js'
import { acts, chapter, zones } from './content.js'
import { $, btn, primary, popup, actions, mobile } from './ui.js'
import { drawMap } from './map.js'
import { ferryPage } from './ferry.js'

const routes = {
  village: '邮差小满 · 百戏市集',
  field: '绢粉蝶 · 露团 · 栗鬃猪',
  woods: '花灯蛾 · 赤耳狐 · 绯尾',
  mine: '晶岩灵 · 矿车守卫',
  vale: '苔背蜥 · 谷仓来信',
  shore: '苇甲蟹 · 船娘来信',
  lake: '霜铃兔 · 雪地来信',
  ridge: '雾灯 · 守岭兽',
}
export function roadMap(game) {
  const p = game.p
  const marked = letters.find(l => l.key === game.mailMark)
  popup(
    '铃渡舆图　·　八方驿路',
    'map',
    `
    <div class="route-map"><canvas id="atlas" width="1040" height="800"></canvas>
    <aside>${Object.entries(routes)
      .map(([k, line]) =>
        btn(
          'ride-' + k,
          '<b>' +
            zones[k].name +
            '</b><span>' +
            (game.zone === k ? '此地' : p.visited.includes(k) ? '乘车' : '初访') +
            '</span><small>' +
            (k === marked?.key ? '✉ ' + entries[marked.animal][0] + ' · 找信' : line) +
            '</small>',
          'stop' + (game.zone === k ? ' here' : ''),
          '乘驿车去' + zones[k].name,
        ),
      )
      .join('')}</aside></div>
    <div class="between"><small>点地图步行　·　点站名乘车${game.combat || game.wave || game.bossActive ? '（战斗中停运）' : '（免费）'}</small>
    ${btn('bestiary', '图鉴') + btn('letters', '驿信 ' + p.letters.length + '/3') + btn('guide', '追踪主线')}</div>`,
    'atlas',
  )
  drawMap($('atlas'), game)
}

export function bestiary(game, view, key) {
  const p = game.p
  const listY = mobile ? $('popup').querySelector('.codex aside')?.scrollTop : 0
  key ??= Object.keys(entries).find((k) => entries[k][1] === game.zone) || 'butterfly'
  const [name, zone, title, story, habit] = entries[key]
  const enemy = game.enemies.find((e) => !e.wave && species(e) === key)
  const image = view.portrait('animal-' + key, enemy.kind, enemy.elite)
  const clue = letters.find((l) => l.animal === key)
  popup(
    '山野图鉴　' + Object.keys(p.tally).length + ' / ' + Object.keys(entries).length,
    'book',
    `
    <div class="codex"><aside>${Object.entries(entries)
      .map(([id, [n]]) =>
        btn(
          'species-' + id,
          '<span>' + n + '</span><i>' + (p.tally[id] || '·') + '</i>',
          'specimen' + (key === id ? ' picked' : ''),
        ),
      )
      .join('')}</aside>
    <article><header><div><small>${zones[zone].name}　·　${enemy.boss ? '首领' : enemy.elite ? '精英' : '山野生灵'}</small>
    <h3>${name}</h3><strong>生命 ${Math.ceil(enemy.max)}　攻击 ${enemy.atk}</strong>
    <p class="dim">${p.tally[key] ? '已击败 ' + p.tally[key] + ' 次' : '尚无击败记录'}</p></div>
    <img src="${image}" alt="${name}"></header>
    <h3>${title}</h3><p>${story}</p>
    <p class="quote">${habit}</p>
    ${clue ? '<small>驿信　' + clue.title + ' · ' + (p.letters.includes(zone) ? '已拾到' : '首次击败时拾到') + '</small>' : ''}
    ${actions(btn('map', '全图'), btn('letters', '驿信'), primary('ride-' + zone, '乘车去' + zones[zone].name))}
    </article></div>`,
    'field-guide',
  )
  if (mobile) {
    const list = $('popup').querySelector('.codex aside')
    list.scrollTop = listY || 0
    list.querySelector('.picked').scrollIntoView({ block: 'nearest' })
  }
}

export function postPage(game, atPost = false) {
  const p = game.p
  const delivered = !!p.delivery,
    all = p.letters.length === letters.length
  const line = delivered
    ? (p.delivery === 'boots'
        ? '试试这双靴子。我替你多缝了一层鞋底，山里碎石多。'
        : '提着这盏灯吧。哪怕走到没路的地方，你一回头，就能照见来时的脚印。') +
      (reunited(p) ? ' 头班渡船接回了阿苇。他在村东的钓台南边等你。' : ' 等村口的铃一响，我就出发去接阿苇。')
    : atPost && all
      ? '是阿苇的字！他写「姐」字总是少最后一横。我一直以为，那天他没能上船。两样东西，你挑一样带着吧。'
      : all
        ? '三封信的收件人都是小满。她在铃渡村西边的驿车旁。'
        : p.letters.includes('lake')
          ? '阿苇报了平安。再找找，邮包里还有没送到的信。'
          : '山洪冲走了邮包。若捡到弟弟阿苇的信，读给我听吧。'
  popup(
    '邮差小满　·　第四十一张船票',
    'book',
    `<div class="mail-intro"><p class="quote">${line}</p>
      <button type="button" data-ferry class="small">渡口旧影</button></div>
    <div class="mail-list">${letters.map((l) => {
      if (p.letters.includes(l.key))
        return `<section class="letter"><div class="between"><strong>${l.title}</strong>
          <small>${l.by}</small></div><p>${l.line}</p></section>`
      const name = entries[l.animal][0]
      return `<section class="letter mail-choice"><div><strong>${l.title}</strong>
        <small>首次击败${name}时拾到</small></div>
        ${btn('species-' + l.animal, zones[l.key].name + ' · ' + name)}
        <button type="button" class="small" data-mail="${l.key}" aria-label="顺路找${l.title}"></button></section>`
    }).join('')}</div>
    ${all ? '' : '<small class="mail-note" role="status"></small>'}
    ${
      atPost && all && !delivered
        ? `<small class="mail-note">交信得 80 铜钱和 45 点社区经验，另选一件永久纪念品。</small>${actions(btn('deliver-boots', '驿路轻靴 · 移速 +12%'), btn('deliver-lamp', '归舟灯 · 脱战每秒多恢复 3 点生命'))}`
        : actions(
            btn('journal', '手记'),
            btn('map', '乘驿车'),
            reunited(p) ? btn('guide-reed', '见阿苇') : '',
            atPost ? primary('close', '告辞') : primary('guide-post', '找小满'),
          )
    }`,
    'wide mail-panel',
  )
  const panel = $('popup').querySelector('.mail-panel')
  panel.querySelector('[data-ferry]').onclick = () => ferryPage(p, () => postPage(game, atPost))
  if (all) return
  const choices = panel.querySelectorAll('[data-mail]')
  function reflectMark() {
    for (const b of choices) {
      const chosen = b.dataset.mail === game.mailMark
      b.setAttribute('aria-pressed', String(chosen))
      b.textContent = chosen ? '取消标记' : '顺路找'
    }
    const marked = letters.find((l) => l.key === game.mailMark)
    panel.querySelector('.mail-note').textContent = marked
      ? '蓝色信封已标出' + zones[marked.key].name + '的' + entries[marked.animal][0] + (p.clear ? '。' : '，主线金星保留。')
      : '点「顺路找」在地图标一封信，点地名查看图鉴。'
  }
  for (const b of choices) {
    b.onclick = () => {
      toggleMail(game, b.dataset.mail)
      reflectMark()
    }
  }
  reflectMark()
}
export function memoriesPage(p) {
  popup(
    '渡铃旧事',
    'bell',
    echoes
      .slice(0, p.trial ? echoes.length : chapter(p) + 1)
      .map((echo, i) => `<h3>${i + 1}　${acts[i][0]}</h3><p>${echo}</p>`)
      .join('') + actions(btn('journal', '回到手记'), primary('letters', '第四十一张船票')),
    'wide',
  )
}
