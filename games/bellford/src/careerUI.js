import {
  traits,
  references,
  unspent,
  jobs,
  books,
  skills,
  combatJob,
  communityLevel,
  available,
  statNames,
  statsFor,
  statMin,
  validStats,
  presets,
  barFor,
  bindSkill,
  skillTier,
} from './professions.js'
import { maxMana, maxHP, power } from './abilities.js'
import { iceLesson } from './training.js'
import { rune } from './runes.js'
import { $, btn, popup, toast, mobile } from './ui.js'

const jobLabel = (job) => (job === 'gardener' ? '果农 · 园丁' : jobs[job][0])
const picture = (s, size) => rune(s.style, s.color, size)
const glyph = (job, size) => rune(jobs[job][3], jobs[job][4], size)
const iconButton = (action, label, cls, disabled = false, title = '') =>
  '<button type="button" data-action="' +
  action +
  '" class="' +
  cls +
  '" title="' +
  title +
  '" ' +
  (disabled ? 'disabled' : '') +
  '>' +
  label +
  '</button>'
const statInfo = [
  '每点增加 5 生命',
  '每点提高 3.5% 普攻速度',
  '每点增加 1 灵力',
  '每点增加 5 灵息并加快恢复',
  '每点减少会心所需的命中次数',
]
const station = { artisan: '工坊', gardener: '果园', billiards: '台球', chess: '五子棋', cards: '山海牌' }
function statPanel(p, job, a) {
  if (!a) return ''
  const left = 34 - a.reduce((s, n) => s + n, 0)
  const temp = { ...p, job, builds: { [job]: a } }
  return `<div class="growth"><header>分配属性 <strong>还剩 ${left} 点</strong>${btn('restat', '推荐', 'link')}</header>
  ${a
    .map(
      (v, i) => `<div title="${statInfo[i]}"><span>${statNames[i]}</span>
  <i><em style="width:${(v / 14) * 100}%"></em></i>
  ${iconButton('dec-' + i, '−', 'step', v <= statMin(job, i), statInfo[i])}<b>${v}</b>${iconButton('inc-' + i, '+', 'step', !left || v >= 14, statInfo[i])}</div>`,
    )
    .join('')}
  <small>生命 ${maxHP(temp)}　灵力 ${power(temp)}　灵息 ${maxMana(temp)}</small></div>`
}

export function careerBook(game, view, exit, train, visit, preview) {
  const p = game.p
  let selected,
    job,
    build,
    study = false,
    points = [...p.talents]
  function pick(k) {
    job = k
    study = false
    build = combatJob(job) ? [...statsFor(p, job)] : null
    selected = books[k][0]
    paint({ newJob: true })
  }
  function paint({ newJob = false, newPage = false, showSkill = false } = {}) {
    // Rebuilding the DOM on every tap must not reset a scrolled list or move a +/− button.
    const old = mobile && $('popup').querySelector('.academy')
    const scroll = (selector) => (old ? old.querySelector(selector).scrollTop : 0)
    const navY = scroll('nav')
    const profileY = newJob ? 0 : scroll('article')
    const lessonY = newJob || newPage ? 0 : scroll('.lesson')
    const modified = points.some((n, i) => n !== p.talents[i])
    const [name, branch, story, , tint] = jobs[job],
      unlocked = available(p, job),
      active = job === p.job
    const free = unspent({ ...p, talents: points })
    const studyPane = `<div class="trait-summary"><strong>可用修习点　${free}</strong>${btn('clear-points', '重置', 'link')}</div>
    <div class="trait-list">${traits
      .map(
        ([name, detail, scope], i) => `<div><b>${name}</b><span>${detail}<small>${scope}</small></span>
    ${iconButton('less-' + i, '−', 'step', !points[i])}<strong>${points[i]}</strong>
    ${iconButton('more-' + i, '+', 'step', !free || points[i] === 5)}</div>`,
      )
      .join('')}</div>
    <small>战斗每升一级获得 1 点。每项最多 5 点，脱战后可以免费重置。所有职业共用。</small>
    `
    const s = skills[selected],
      bar = barFor(p, job),
      canAssign = !build || validStats(job, build)
    const battle = combatJob(job)
    const moreSkills = books[job].length > 4
    const usage = mobile
      ? moreSkills ? '点「换页」看其余技能，冷却各自计算。' : '点战斗栏里的技能施放。'
      : moreSkills ? 'X 翻到其余技能，冷却各自计算。' : '按数字键或点击战斗栏施放。'
    const lock = !unlocked
      ? battle
        ? '战斗 10 级转职'
        : '社区 5 级转职'
      : game.combat || game.wave || game.bossActive
        ? '脱战后可转职'
        : ''
    const extras = {
      baby: '先去演武场试试各职业。战斗升级可在「基础修习」分配点数。',
      warrior: '近身后开启沸血，连续普攻吸取生命，再以回风斩清场。',
      artisan:
        '开采 ' +
        p.practice.mining +
        ' 级　打造 ' +
        p.practice.forge +
        ' 级　融合 ' +
        p.practice.fusion +
        ' 级',
      gardener: '果树 ' + p.practice.tree + ' 级　花卉 ' + p.practice.flower + ' 级　·　每次采收提升 1 级',
      billiards: '照线　·　瞄准时预览彩球走向，十杆内打进三球。',
      chess: '观势　·　五子棋对弈时可请棋友指出下一手的推荐位置。',
      cards: '换牌　·　每小局能换掉一次末牌，凑到二十一点。',
    }
    const nav = Object.keys(jobs)
      .map(
        (k) => `
      ${['baby', 'warrior', 'artisan', 'billiards'].includes(k) ? '<small>' + jobs[k][1] + '</small>' : ''}
      ${btn('job-' + k, glyph(k, 24) + '<span>' + jobs[k][0] + '</span>' + (p.job === k ? '<b>◆</b>' : !available(p, k) ? '<i>' + (combatJob(k) ? '10' : '5') + '</i>' : ''), 'job' + (k === job ? ' current' : ''), jobLabel(k))}`,
      )
      .join('')
    const items = books[job]
      .map((id) => {
        const sk = skills[id],
          slot = bar.indexOf(id)
        return btn(
          'pick-' + id,
          picture(sk, 30) +
            '<span>' +
            sk.name +
            '<small>' +
            skillTier(p, id) +
            ' 阶 · ' +
            sk.cost +
            ' 灵息</small></span>' +
            (slot < 0 ? '' : '<kbd>' + (slot + 1) + '</kbd>'),
          'spell' + (selected === id ? ' chosen' : ''),
          sk.tip,
        )
      })
      .join('')
    const slots = bar
      .map((id, i) =>
        btn(
          'bind-' + i,
          '<kbd>' + (i + 1) + '</kbd>' + skills[id].name,
          selected === id ? 'assigned' : 'assign',
          '将' + s.name + '放入第 ' + (i + 1) + ' 格',
        ),
      )
      .join('')
    popup(
      '职业与技艺',
      'book',
      `
    <div class="academy" style="--career:${tint}">
      <div class="rankline"><span>战斗 <b>${p.level}</b> 级</span><span>社区 <b>${communityLevel(p)}</b> 级　${communityLevel(p) >= 20 ? '已满' : (p.community % 20) + ' / 20'}</span>
        <small>战斗 10 级或社区 5 级可转职，脱战后可改选。</small></div>
      <nav>${nav}</nav>
      <article>
        <div class="career-model"><img src="${view.portrait(job)}" alt="${name}"><b>${jobLabel(job)}</b><i>${branch}</i></div>
        <p>${story}</p>
        ${statPanel(p, job, build)}
        ${!battle ? '<div class="community-info">采集、钓鱼和参加百戏坊活动都能积累社区经验。' + (station[job] ? btn('visit-' + job, '去' + station[job] + ' ›', 'link') : btn('visit-all', '逛百戏坊 ›', 'link')) + '</div>' : ''}
      </article>
      <section class="lesson">
        <header class="skill-switch">${btn('active-skills', '职业技能', !study ? 'on' : '')}${btn('passives', '基础修习' + (unspent(p) ? ' · ' + unspent(p) : ''), study ? 'on' : '')}<small>${study ? '跨职业通用' : '用 5 / 15 次进阶'}</small></header>
        ${
          study
            ? studyPane
            : `<div class="spell-list">${items}</div>
        <div class="description"><div><strong>${s.name}　${skillTier(p, selected)} 阶</strong><small>${p.mastery[selected] || 0} / 15　·　${+(s.cd * (1 - p.talents[2] * 0.03)).toFixed(2)} 秒冷却</small></div>
        <small class="historical">${references[selected] ? '资料对照 · ' + references[selected] : '铃渡原创'}</small>${s.tip}</div>
        ${extras[job] ? '<div class="job-notes">' + extras[job] + '</div>' : ''}
        <div class="assign-box"><small>${mobile ? '先选技能，再点下方的技能格替换' : '选中技能后，点击下方格子设置快捷键'}</small><div>${slots}</div></div>
        <small>${usage}</small>`
        }
      </section>
      <footer>${
        study
          ? `<small>${game.combat || game.wave || game.bossActive ? '脱战后可调整修习' : modified ? '修习点已调整，保存后生效' : '保存后可切换回职业技能'}</small>${btn('active-skills', '返回技能', 'small')}${iconButton('apply-points', '保存修习', 'primary', !!(game.combat || game.wave || game.bossActive) || !modified)}`
          : `<small>${lock || (active ? '当前职业 · ◆' : '没有转职费用，保留原职业熟练度')}</small>
        ${job === 'mage' ? iconButton('drill', '练碎冰', 'primary', !canAssign, '演武场 · 雪棱接引雷') : ''}
        ${iconButton('train', mobile ? '演武场试用' : '进入演武场', mobile && lock && job !== 'mage' ? 'primary' : 'small', !canAssign, '试用这个职业，返回时恢复原有进度')}
        ${iconButton('transfer', active ? (build ? '保存配点' : '继续旅程') : job === 'baby' ? '变回宝宝' : '转为' + name, mobile && lock ? 'small' : 'primary', active && !build ? false : !!lock || !canAssign)}`
      }</footer>
    </div>`,
      'academy-panel',
    )
    if (mobile) {
      const pane = $('popup').querySelector('.academy')
      const nav = pane.querySelector('nav')
      nav.scrollTop = navY
      if (newJob) nav.querySelector('.current').scrollIntoView({ block: 'nearest' })
      pane.querySelector('article').scrollTop = profileY
      const lesson = pane.querySelector('.lesson')
      lesson.scrollTop = lessonY
      if (showSkill) pane.querySelector('.assign-box').scrollIntoView({ block: 'nearest' })
    }
  }
  pick(preview?.job || p.job)
  if (preview?.build) {
    build = [...preview.build]
    paint()
  }
  return (action) => {
    const [kind, k] = action.split('-')
    if (kind === 'passives' || action === 'active-skills') {
      study = kind === 'passives'
      paint({ newPage: true })
    } else if (kind === 'more' || kind === 'less') {
      if (kind === 'more' && (points[k] >= 5 || !unspent({ ...p, talents: points }))) return
      if (kind === 'less' && !points[k]) return
      points[k] += kind === 'more' ? 1 : -1
      paint()
    } else if (action === 'clear-points') {
      points = points.map(() => 0)
      paint()
    } else if (action === 'apply-points') {
      if (game.allot(points)) {
        toast('修习已保存')
        study = false
        paint({ newPage: true })
      } else toast('先脱离战斗再调整修习')
    } else if (kind === 'job') pick(k)
    else if (kind === 'pick') {
      selected = k
      paint({ showSkill: true })
    } else if (kind === 'bind') {
      if (bindSkill(p, selected, +k)) {
        if (job === p.job) game.page = 0
        game.sfx('open')
        game.save()
        paint()
      }
    } else if (kind === 'inc' || kind === 'dec') {
      const next = build[+k] + (kind === 'inc' ? 1 : -1)
      if (next < statMin(job, +k) || next > 14 || (kind === 'inc' && build.reduce((a, b) => a + b, 0) >= 34))
        return
      build[+k] = next
      paint()
    } else if (action === 'restat') {
      build = [...presets[job]]
      paint()
    } else if (action === 'transfer') {
      if ((p.job === job && !build) || game.transfer(job, build)) exit()
    } else if (action === 'drill' && job === 'mage') train(job, build, 'drill')
    else if (action === 'train') train(job, build)
    else if (kind === 'visit') visit(k === 'all' ? '' : k)
  }
}

export function careerHUD(g) {
  const p = g.p,
    level = communityLevel(p)
  const ready = p.job === 'baby' && (p.level >= 10 || level >= 5)
  const value = (id, v) => {
    if ($(id).textContent !== String(v)) $(id).textContent = v
  }
  value('jobName', jobs[p.job][0] + (ready ? ' · 可转职' : ' · 职业'))
  $('jobButton').classList.toggle('ready', ready)
  value('community', '百戏坊 · ' + level + ' 级')
  value('ward', p.ward ? '护盾 ' + p.ward : '')
  const ids = g.bar
  const sig = p.job + '-' + ids.join('-') + '-' + p.talents[2]
  const host = $('abilityBar')
  if (host.dataset.sig !== sig) {
    host.dataset.sig = sig
    host.innerHTML =
      ids
        .map((id, i) => {
          const s = skills[id]
          return btn(
            'cast-' + i,
            picture(s, 31) + '<b>' + s.name + '</b><span id="cool-' + i + '"></span><kbd>' + (i + 1) + '</kbd>',
            'skill special',
            s.name +
              ' · ' +
              s.cost +
              ' 灵息 · ' +
              +(s.cd * (1 - p.talents[2] * 0.03)).toFixed(2) +
              ' 秒　' +
              s.tip,
          )
        })
        .join('') +
      (books[p.job].length > 4
        ? btn(
            'cycle',
            g.page + 1 + ' / ' + Math.ceil(books[p.job].length / 4) + '<kbd>X</kbd>',
            'skill page-turn',
            '切换技能页',
          )
        : '')
  }
  const lesson = iceLesson(g)
  const cycle = host.querySelector('.page-turn')
  cycle?.classList.toggle('next-cast', lesson?.hint === 'cycle')
  ids.forEach((id, i) => {
    const cd = g.skillCD[id] || 0,
      el = $('cool-' + i)
    el.hidden = cd <= 0
    if (cd > 0) value('cool-' + i, cd.toFixed(1))
    el.parentElement.classList.toggle('next-cast', lesson?.hint === id)
    el.parentElement.classList.toggle('spent', g.mana < skills[id].cost)
  })
  const buff = g.rage
    ? '沸血 ' + Math.ceil(g.rage) + ' 秒'
    : g.oracle
      ? '日轮 ' + Math.ceil(g.oracle) + ' 秒'
      : p.job === 'cards'
        ? '下张 ' + ['红心', '方片', '梅花'][g.card % 3]
        : ''
  value('buff', buff)
  value('breath', g.training ? '演武场 · 灵息无限' : '灵息 ' + Math.floor(g.mana) + ' / ' + maxMana(p))
  $('energy').style.width = Math.min(100, (g.mana / maxMana(p)) * 100) + '%'
  $('hud').classList.toggle('practice', !!g.training)
  if (!g.training) return
  const t = g.training
  const solo = t.lesson === 'solo'
  const retry = $('retry')
  $('trainingNav').classList.toggle('guided', !!lesson)
  $('trainingNav').classList.toggle('succeeded', !!lesson?.done)
  $('cue').hidden = !lesson
  $('iceClock').hidden = !lesson?.clock
  retry.hidden = p.job !== 'mage'
  if (lesson) {
    value('cue', lesson.text)
    value('score', '累计伤害 ' + t.damage + '　·　碎冰 ' + t.shatters + ' 次')
    if (lesson.clock) $('iceClock').style.transform = 'scaleX(' + lesson.clock + ')'
    value('retry', lesson.done ? (solo ? '再试一次' : '自己试试') : (solo ? '看提示' : '重练'))
    retry.dataset.action = lesson.done ? 'solo' : 'drill'
  } else {
    value('score', '演武场　·　累计伤害 ' + t.damage + '　·　击破 ' + t.breaks + ' 次')
    value('retry', '练碎冰')
    retry.dataset.action = 'drill'
  }
}
