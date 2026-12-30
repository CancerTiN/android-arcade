import { startFishing } from './fishing.js'
import { careerBook, careerHUD } from './careerUI.js'
import { trainingGround } from './training.js'
import { openLeisure } from './leisure.js'
import { jobs } from './professions.js'
import { View } from './view.js'
import { touchControls } from './touch.js'
import { Game, fresh, maxHP, readSave, toSave, recipe } from './game.js'
import { acts, chapter, mission, objective, zones } from './content.js'
import { clamp } from './nav.js'
import { createAudio } from './audio.js'
import { logLine, travelLine, filterLog } from './feed.js'
import { roadMap, bestiary, postPage, memoriesPage } from './guide.js'
import { echoes } from './chronicle.js'
import { mapPos } from './map.js'
import {
  $,
  safe,
  btn,
  primary,
  title,
  makeHUD,
  updateHUD,
  popup,
  toast,
  banner,
  createPage,
  bagPage,
  journalPage,
  npcPage,
  actions,
  help,
  soundIcon,
  mobile,
  touchActions,
} from './ui.js'

document.body.classList.toggle('mobile', mobile)
const view = new View($('scene'), $('effects'))
const audio = createAudio()
const adventure = new Game(view.world.obstacles, event)
let game = adventure,
  disposeLeisure = null,
  handleBook = null
function refresh() {
  updateHUD(game)
  careerHUD(game)
  const avatar = document.querySelector('.avatar')
  if (avatar.dataset.job !== game.p.job) {
    avatar.dataset.job = game.p.job
    avatar.querySelector('svg,img').outerHTML = '<img src="' + view.portrait(game.p.job) + '" alt="">'
  }
}
function train(job, build, lesson) {
  const g = trainingGround(adventure.nav, event, adventure.p, job, build, lesson)
  setAssist(false)
  game = g
  view.attach(game)
  close()
  if (!mobile) banner(jobs[job][0] + ' · 试用', '按 1 至 4 施放技能 · Esc 返回原旅程')
}
function exitTraining() {
  const { job, builds } = game.p
  setAssist(false)
  game = adventure
  view.attach(game)
  close()
  show('book', { job, build: builds[job] })
}
function visit(kind = '') {
  if (game.combat || game.wave || game.bossActive) {
    toast('脱战后可以进入百戏坊')
    return
  }
  close()
  panel = 'leisure'
  $('popup').hidden = false
  disposeLeisure = openLeisure($('popup'), game, toast, close, kind)
}

const slot = 'bellford.adventure.v1'
const keys = new Set()
let playing = false,
  panel = '',
  contact = null,
  muted = false,
  charm = 0,
  old = null,
  pending = null
let controls = null, assist = false, damaged = false
let aim = null,
  last = 0,
  hudTime = 0,
  fishing = null,
  unavailable = false
const getHero = () => (playing ? game.p : old)
try {
  view.classic = localStorage.getItem(slot + '.style') !== 'near'
  const raw = localStorage.getItem(slot)
  if (raw) {
    try { old = readSave(raw) }
    catch {
      damaged = true
      toast('原存档异常，已保留。请从备份导入或开始新旅程。')
    }
  }
  muted = localStorage.getItem(slot + '.quiet') === 'yes'
} catch (error) {
  toast('未读取到可用存档。可以导入本地备份。')
}
document.body.classList.toggle('classic', !mobile && view.classic)
audio.setMuted(muted)
function storeGame(notify = false) {
  if (!playing || game.training) return
  try {
    const json = JSON.stringify(toSave(game.p))
    const checked = readSave(json)
    if (damaged) {
      localStorage.setItem(slot + '.damaged.' + Date.now(), localStorage.getItem(slot))
      damaged = false
    }
    localStorage.setItem(slot, json)
    old = checked
    unavailable = false
    if (notify) toast(mobile ? '旅程已保存在本机' : '已保存在当前浏览器')
    return true
  } catch {
    if (!unavailable || notify) toast('未保存本次进度，请在暂停菜单导出存档')
    unavailable = true
    return false
  }
}
function event(type, arg) {
  if (!game.training) {
    if (type === 'news') logLine(...arg)
    if (type === 'toast') logLine('见闻', arg)
    if (type === 'zone') travelLine(arg)
    if (type === 'chapter') logLine('手记', echoes[arg])
  }
  if (type === 'sfx') {
    audio.sfx(arg)
    if (mobile && (arg === 'dash' || arg === 'bloom')) window.BellfordAndroid?.pulse?.()
  }
  else if (type === 'toast') toast(arg)
  else if (type === 'save') storeGame()
  else if (type === 'spell' || type === 'ring' || type === 'float') view.effect(type, arg)
  else if (type === 'panel') {
    if (arg.id === 'market') return visit()
    contact = arg
    show(arg.id)
  } else if (type === 'zone') banner(zones[arg].name, zones[arg].sub)
  else if (type === 'chapter') banner(acts[arg][0], mission(game.p)[0])
  else if (type === 'unlock') banner('新的旅程', '战斗 10 级 · 可在职业页转职')
  else if (type === 'dead') { setAssist(false); show('dead') }
  else if (type === 'finish') show('finish')
}
function resetInput() {
  controls?.reset()
  keys.clear()
  aim = null
}
function close() {
  disposeLeisure?.()
  disposeLeisure = null
  handleBook = null
  fishing = null
  panel = ''
  $('popup').hidden = true
  $('popup').replaceChildren()
  resetInput()
  if (playing) refresh()
}
function menu() {
  playing = false
  close()
  $('hud').hidden = true
  $('start').hidden = false
  game.start(fresh())
  view.attach(game)
  title(old, muted)
}
function play(save, isNew = false) {
  game.start(save)
  view.attach(game)
  playing = true
  $('start').hidden = true
  $('hud').hidden = false
  makeHUD(muted)
  setAssist(false)
  logLine('手记', echoes[chapter(save)])
  travelLine(game.zone)
  logLine('见闻', mobile ? '点任务查看手记，点小地图乘车，点菜单切换远近视角。' : '按 N 查山野图鉴，J 读信，V 切换远近视角。')
  close()
  storeGame()
  audio.sfx('open')
  if (isNew) banner('渡口来信', mobile ? '向右过桥，按住普攻' : '往右过桥 · 按住空格对付花野小兽')
  else banner(zones[game.zone].name, acts[chapter(game.p)][1])
}
function show(id, preview) {
  panel = id
  resetInput()
  const p = game.p
  if (id === 'new') {
    charm = 0
    createPage(old)
    if (!mobile) $('heroName').select()
  } else if (id === 'help') help()
  else if (id === 'book') handleBook = careerBook(game, view, close, train, visit, preview)
  else if (id === 'bag') bagPage(p)
  else if (id === 'journal') journalPage(p)
  else if (id === 'map') roadMap(game)
  else if (id === 'bestiary') bestiary(game, view, preview)
  else if (id === 'post' || id === 'letters') postPage(game, id === 'post')
  else if (id === 'memories') memoriesPage(p)
  else if (id === 'history') {
    popup('旅途见闻','book', '<div class="history">' + Array.from($('feed').children)
      .reverse().map(n => '<p>'+safe(n.textContent)+'</p>').join('')+'</div>')
  } else if (id === 'pause' && mobile) {
    const quality = [['low','流畅'],['medium','均衡'],['high','精致']]
    popup('歇一会儿', 'bell', `
      <p>${safe(p.name)}　·　${jobs[p.job][0]} ${p.level} 级　·　${zones[game.zone].name}　·　${Math.floor(p.time / 60)} 分钟</p>
      <div class="grid three">
        ${btn('return','回到村庄')}${btn('bestiary','山野图鉴')}${btn('history','旅途见闻')}
        ${btn('save','立即保存')}${btn('export','导出存档')}${btn('import','导入存档')}
      </div>
      <div class="qualities"><strong>画质</strong>${quality.map(([value,name])=>
        btn('quality-'+value, name, 'small'+(view.quality===value?' selected':''))).join('')}</div>
      <div class="grid three">${btn('style',view.classic?'切到近景':'切到远景')}${btn('mute', muted ? '开启声音' : '关闭声音')}${btn('help','操作指南')}</div>
      <p class="dim">${game.seal ? '守岭兽结盾了。走入金阵，松开摇杆站稳片刻。' : '每 10 秒自动保存。换机前请导出存档。'}</p>
      ${actions(btn('title','保存并回标题'), primary('close', '继续旅程'))}`, 'rest')
  } else if (id === 'pause') {
    popup(
      '歇一会儿',
      'bell',
      `<p>${safe(p.name)}　·　${zones[game.zone].name}　·　${Math.floor(p.time / 60)} 分钟</p>
      <div class="grid">${btn('save', '立即保存')}${btn('export', '导出存档')}${btn('import', '导入存档')}${btn('mute', muted ? '开启声音' : '关闭声音')}${btn('help', '操作指南')}${btn('title', '保存并回标题')}</div>
      <p class="dim">每 10 秒自动保存。请用同一浏览器打开原文件。移动文件或更换浏览器前，可以先导出存档。</p>${actions(primary('close', '继续旅程'))}`,
    )
  } else if (id === 'dead') {
    popup(
      '铃声渐远',
      'heart',
      '<p>山里的行者发现了你。回到村里休息吧，装备和收获都还在。</p>' + actions(primary('revive', '回村疗伤')),
      '',
      false,
    )
  } else if (id === 'finish') {
    popup(
      '风归铃渡',
      'bell',
      `<p class="quote">清亮的铃声越过青石桥，雾散了。檐下亮起一串灯，渡口又有人撑船归来。</p>
      <p>${p.delivery ? '小满第一个跳上渡船。「两张票。这回，我去接弟弟。」天亮时，钓台南边多了一个穿新靴子的孩子。' : '小满走遍了船舱，一个人也没找到。她在驿车旁重新挂起了寻信的木牌。'}</p>
      <h3>${p.trial ? '试炼 ' + p.trial : '第一卷'} · 完成</h3><p>旅人 ${safe(p.name)}　·　${p.level} 级<br>击败山怪 ${p.kills} 只　·　遗箱 ${p.chests.length} / 4　·　守岭兽 ${p.wins} 次</p>
      <p class="dim">你可以继续探索，找槐翁挑战下一层试炼。</p>${actions(btn('export', '导出存档'), p.delivery ? btn('guide-reed', '见阿苇') : '', primary('close', '回到村中'))}`,
    )
  } else if (id === 'replace') {
    popup(
      '导入旅程',
      'book',
      `<p>将载入 ${safe(pending.name)} 的 ${pending.level} 级旅程，并替换本机的自动存档。</p>${actions(btn('export', '先导出当前存档'), primary('replace', '确认导入'))}`,
    )
  } else if (contact) {
    npcPage(contact, p)
    if (id === 'fishing') fishing = startFishing(game, () => {
      audio.sfx('loot')
      storeGame()
    }, logLine)
  }
}
function exportSave() {
  const json = JSON.stringify(toSave(getHero()), null, 2)
  const name = 'bellford-save-' + Date.now() + '.json'
  if (window.BellfordAndroid) return window.BellfordAndroid.exportSave(name, json)
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1500)
}
function importSave(text) {
  try { pending = readSave(text) }
  catch { toast('存档格式错误，原旅程已保留'); return }
  if (getHero()) show('replace')
  else play(pending)
}
window.bellfordFileResult = (status, payload) => {
  if (status === 'import') importSave(payload)
  else if (status === 'export') toast('已导出 ' + payload)
  else if (status === 'error') toast(payload)
  else if (status === 'cancel') toast('已取消，存档未变动')
}
$('file').onchange = async (e) => {
  const file = e.target.files[0]
  if (!file) return
  try {
    if (file.size > 128000) throw Error()
    importSave(await file.text())
  } catch {
    toast('无法读取文件，请选择铃渡的 JSON 存档')
  } finally {
    e.target.value = ''
  }
}
function setAssist(enabled) {
  assist = enabled
  if (mobile && $('assist')) {
    $('assist').setAttribute('aria-pressed', String(assist))
    $('assist').textContent = assist ? '自动中' : '自动普攻'
  }
}
function guide(where) {
  close()
  if (where === 'mine') game.go(zones.mine)
  else if (where) game.click(game.npcs.find((n) => n.id === where))
  else if (chapter(game.p) === 3 || chapter(game.p) >= 5) game.click(game.npcs[2])
  else {
    const goal = game.seal || objective(game.p)
    const point = game.points.find((n) => n.id === goal.id)
    if (point && !game.lit(point)) game.click(point)
    else game.go(goal)
  }
}
function moveDir() {
  if (controls?.direction != null) return controls.direction
  const axis = (a, b) => Number(keys.has(a) || keys.has(b))
  const x = axis('KeyD', 'ArrowRight') - axis('KeyA', 'ArrowLeft')
  const z = axis('KeyS', 'ArrowDown') - axis('KeyW', 'ArrowUp')
  return x || z ? Math.atan2(x, z) : null
}
function action(id) {
  const p = game.p
  if (!id) return
  if (panel === 'book' && id !== 'close') {
    handleBook(id)
    return
  }
  if (id === 'assist') {
    setAssist(!assist)
    window.BellfordAndroid?.pulse?.()
    return
  }
  if (id.startsWith('quality-')) {
    view.setQuality(id.slice(8))
    for (const el of document.querySelectorAll('.qualities button')) {
      el.classList.toggle('selected', el.dataset.action === 'quality-'+view.quality)
    }
    return
  }
  if (game.training) {
    if (id === 'drill' || id === 'solo') {
      train(p.job, p.builds[p.job], id)
      return
    }
    if (['pause', 'exit-train', 'book', 'return'].includes(id)) {
      exitTraining()
      return
    }
    if (!/^(cast-[0-3]|cycle|mute|dash|potion|bloom|bolt|interact)$/.test(id)) return
  }
  if (id === 'style') {
    view.classic = !view.classic
    view.zoom = 1
    document.body.classList.toggle('classic', !mobile && view.classic)
    try {
      localStorage.setItem(slot + '.style', view.classic ? 'classic' : 'near')
    } catch {}
    refresh()
    if (mobile && panel === 'pause') show('pause')
    if (view.classic) $('feed').scrollTop = $('feed').scrollHeight
    return
  }
  if (id.startsWith('feed-')) return filterLog(id.slice(5))
  if (id.startsWith('ride-')) {
    if (game.ride(id.slice(5))) {
      setAssist(false)
      view.fx = []
      close()
    }
    return
  }
  if (id.startsWith('species-')) return show('bestiary', id.slice(8))
  if (id.startsWith('deliver-')) {
    if (game.deliver(id.slice(8))) show('post')
    return
  }
  if (id === 'mute') {
    muted = !muted
    audio.setMuted(muted)
    try {
      localStorage.setItem(slot + '.quiet', muted ? 'yes' : 'no')
    } catch {}
    if (playing) $('toggle').innerHTML = soundIcon(muted)
    else title(old, muted)
    if (panel === 'pause') show('pause')
    return
  }
  if (id === 'close') {
    if (panel !== 'dead') close()
    return
  }
  if (id === 'import') {
    if (window.BellfordAndroid) window.BellfordAndroid.importSave()
    else $('file').click()
    return
  }
  if (id === 'export') {
    exportSave()
    return
  }
  if (id === 'replace') {
    play(pending)
    return
  }
  if (id === 'continue') {
    play(old)
    return
  }
  if (id === 'new' || id === 'help') {
    show(id)
    return
  }
  if (id.startsWith('start-')) {
    charm = Number(id.slice(-1))
    for (const b of document.querySelectorAll('.choice'))
      b.classList.toggle('selected', b.dataset.action === id)
    return
  }
  if (id === 'begin') {
    const name = $('heroName').value.trim()
    if (!name) {
      toast('给旅人取个名字吧')
      return
    }
    play(fresh(name, charm), true)
    return
  }
  if (!playing) return
  if (id.startsWith('cast-')) {
    const spell = game.bar[+id.at(-1)]
    if (spell) {
      if (game.castDelay > 0) game.queued = spell
      else game.cast(spell)
    }
    careerHUD(game)
    return
  }
  if (id === 'cycle') {
    game.cycleBar()
    careerHUD(game)
    return
  }
  if (id === 'leisure') {
    visit()
    return
  }
  if (['bag', 'map', 'journal', 'pause', 'book', 'letters', 'bestiary', 'memories', 'history'].includes(id)) {
    audio.sfx('open')
    show(id)
  } else if (id === 'save') {
    if (storeGame(true)) audio.sfx('save')
  } else if (id === 'title') {
    if (storeGame()) menu()
    else toast('保存失败，已留在旅程中')
  } else if (id === 'revive') {
    game.home(true)
    close()
  } else if (id === 'return') {
    if (panel) close()
    setAssist(false)
    game.home()
  } else if (id === 'bolt') game.attack({})
  else if (['bloom', 'dash', 'potion'].includes(id)) game.use(id, moveDir())
  else if (id === 'resonate') {
    if (game.seal) game.go(game.seal)
  } else if (id === 'interact') game.interact()
  else if (id.startsWith('guide')) guide(id.split('-')[1])
  else if (id.startsWith('wear-')) {
    p.charm = Number(id.slice(-1))
    audio.sfx('buy')
    storeGame()
    bagPage(p)
  } else if (id === 'follow') {
    p.companion = p.companion === contact.id ? '' : contact.id
    for (const w of game.walkers) {
      w.path = []
      w.idle = 0
    }
    toast(p.companion ? contact.name + ' 加入了队伍' : '下次路上见！')
    storeGame()
    close()
  } else if (id === 'elder') {
    close()
    game.elder()
  } else if (id === 'catch') {
    if (panel === 'fishing') fishing.reel()
  } else {
    const k = id.split('-')[1]
    const offers = {
      buy: [{ coin: 8 }, () => p.potion++],
      brew: [{ herb: 2 }, () => p.potion++],
      soup: [
        { fish: 1, herb: 2 },
        () => {
          p.tea = true
          p.hp = maxHP(p)
        },
      ],
      sell: [{ fish: 1 }, () => (p.coin += 15)],
      repair: [{ coin: 50, ore: 3 }, () => (p.house = true)],
      rest: [
        {},
        () => {
          p.hp = maxHP(p)
          p.potion = Math.max(p.potion, 5)
          toast('休息好了，出门走走吧')
        },
      ],
    }
    const trade = id.startsWith('forge-')
      ? [
          recipe(p, k),
          () => {
            p[k]++
            if (k === 'coat') p.hp += 18
          },
        ]
      : offers[id]
    if (trade && game.buy(...trade)) {
      if (id.startsWith('forge-') || ['brew', 'soup', 'repair'].includes(id)) {
        game.awardCommunity(14)
        game.save()
      }
      npcPage(contact, p)
    }
  }
}
document.addEventListener('pointerdown', () => audio.start(), { once: true })
document.addEventListener('keydown', () => audio.start(), { once: true })
document.addEventListener('click', (e) => {
  if (e.target.id === 'atlas') {
    const dest = mapPos(e.target, e.clientX, e.clientY)
    close()
    game.go(dest)
    return
  }
  const button = e.target.closest('button')
  if (button) {
    if (mobile && e.detail && button.matches(touchActions)) return
    button.blur()
    action(button.dataset.action)
  } else if (e.target === $('popup')) action('close')
})
const hotkeys = {
  KeyK: 'book',
  KeyL: 'leisure',
  Digit1: 'cast-0',
  Digit2: 'cast-1',
  Digit3: 'cast-2',
  Digit4: 'cast-3',
  KeyX: 'cycle',
  KeyE: 'interact',
  KeyQ: 'bloom',
  KeyR: 'potion',
  KeyH: 'return',
  ShiftLeft: 'dash',
  ShiftRight: 'dash',
  KeyM: 'map',
  KeyN: 'bestiary',
  KeyV: 'style',
  KeyB: 'bag',
  KeyJ: 'journal',
  Escape: 'pause',
  Slash: 'help',
}
document.addEventListener('keydown', (e) => {
  if (e.isComposing || e.ctrlKey || e.altKey || e.metaKey) return
  if (panel) {
    if (e.repeat) return
    if (e.code === 'Escape' || (e.target.tagName !== 'INPUT' && hotkeys[e.code] === panel)) action('close')
    else if (panel === 'new' && e.code === 'Enter') action('begin')
    else if (panel === 'fishing' && e.code === 'Space') {
      e.preventDefault()
      action('catch')
    }
    return
  }
  if (!playing) {
    if (e.code === 'Enter' && !e.repeat && e.target.tagName !== 'BUTTON') action(old ? 'continue' : 'new')
    return
  }
  if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault()

  if (e.code === 'Space' && !e.repeat && game.focus) game.cancel()
  keys.add(e.code)
  if (!e.repeat && hotkeys[e.code]) action(hotkeys[e.code])
})
document.addEventListener('keyup', (e) => keys.delete(e.code))
window.addEventListener('blur', resetInput)
window.bellfordBack = () => {
  if (panel) {
    if (panel === 'dead') action('revive')
    else action('close')
  } else if (playing) action('pause')
  else return false
  return true
}
window.bellfordPause = () => {
  if (playing) {
    storeGame()
    resetInput()
    if (!panel && !game.training) show('pause')
  }
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) window.bellfordPause()
})
window.addEventListener('pagehide', () => storeGame())
window.addEventListener('resize', () => view.resize())
const scene = $('scene')
scene.oncontextmenu = (e) => e.preventDefault()
scene.addEventListener('webglcontextlost', () => {
  window.bellfordPause()
  toast('图形中断，正在恢复画面')
})
function tapWorld(x, y, button = 0) {
  if (!playing || panel) return
  const n = view.pick(x, y)
  if (
    button === 0 &&
    game.seal &&
    Math.hypot(view.ground(x, y).x - game.seal.x, view.ground(x, y).z - game.seal.z) < 1.8
  ) {
    game.go(game.seal)
    return
  }
  if (button === 2) {
    game.cancel()
    aim = view.ground(x, y)
  } else if (button === 0) {
    if (n) game.click(n)
    else game.go(view.ground(x, y))
  }
}
if (mobile) {
  controls = touchControls(scene, $('hud'), view, {
    active: () => playing && !panel,
    cancelPath: () => game.cancel(),
    tap: tapWorld,
    act: action,
    touchActions,
  })
} else scene.onpointerdown = e => tapWorld(e.clientX, e.clientY, e.button)
scene.onpointermove = (e) => {
  if (mobile || !playing || panel) return
  view.hover = view.pick(e.clientX, e.clientY)
  scene.style.cursor = view.hover ? 'pointer' : 'crosshair'
  if (aim) aim = view.ground(e.clientX, e.clientY)
}
window.addEventListener('pointerup', (e) => {
  if (e.button === 2) aim = null
})
scene.onwheel = (e) => {
  view.zoom = clamp(view.zoom + Math.sign(e.deltaY) * 0.06, 0.71, 1.27)
}
let next = 0
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.1)
  last = now
  if (!document.hidden && !view.contextLost) {
    if (!panel && playing) {
      next += dt
      const input = {
        dir: moveDir(), strength: controls?.strength || 1,
        autoAttack: assist && !keys.has('Space') && !controls?.attack,
        attack: keys.has('Space') || controls?.attack || (assist && !game.arrival),
        aim,
      }
      while (next >= 1 / 60 && !panel) {
        game.step(1 / 60, input)
        next -= 1 / 60
      }
      if (now - hudTime > 80) {
        refresh()
        hudTime = now
      }
      audio.zone(game.bossActive ? 'boss' : game.zone)
    } else if (panel === 'fishing') {
      fishing.frame(now)
    }
    if (!panel) view.draw(dt, !playing)
  }
  requestAnimationFrame(frame)
}
menu()
view.draw(0.1, true)
$('boot').hidden = true
requestAnimationFrame(frame)
if (__PLAYTEST__)
  window.playtest = {
    get game() {
      return game
    },
    view,
    get panel() {
      return panel
    },
  }
