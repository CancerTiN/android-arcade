// Village activities run independently of the paused overworld. Only a planted
// crop survives leaving the hall. Its timer advances on the world's own clock.
import { charms, resources } from './content.js'
import { icon } from './icons.js'

const stations = {
  billiards: ['台球', '十杆入三球 · 借库练习', '照线', '显示彩球受击后的路线'],
  chess: ['五子棋', '执黑与棋友对弈', '观势', '标出推荐落子点'],
  cards: ['山海牌', '巧凑二十一点', '换牌', '每小局可换掉末牌一次'],
  gardener: ['果园', '栽种与采收', '育苗', '作物生长时间减半'],
  artisan: ['工坊', '掌握火候，制作物品', '节材', '少用一份主料'],
}

const button = (key, text, primary = false, disabled = false) =>
  `<button type="button" data-fair="${key}" class="${primary ? 'primary' : 'small'}" ${disabled ? 'disabled' : ''}>${text}</button>`

function emblem(id) {
  const forms = {
    billiards:
      '<circle cx="19" cy="30" r="13" fill="#db5841"/><circle cx="40" cy="30" r="13" fill="#f9bc46"/><circle cx="30" cy="14" r="12" fill="#6cd8c4"/><path d="M8 50L54 4" stroke="#ffe399" stroke-width="4"/>',
    chess:
      '<rect x="7" y="6" width="42" height="42" rx="4" fill="#db9e56"/><path d="M7 16H49M7 27H49M7 38H49M17 6V48M28 6V48M39 6V48" stroke="#745030"/><circle cx="17" cy="16" r="8" fill="#253645"/><circle cx="39" cy="27" r="8" fill="#ffefcc"/><circle cx="28" cy="38" r="8" fill="#253645"/>',
    cards:
      '<g transform="rotate(-16 30 30)"><rect x="9" y="5" width="28" height="41" rx="4" fill="#68cfbc"/><path d="M21 12L28 22L21 32L14 22Z" fill="#2e7771"/></g><g transform="rotate(12 32 30)"><rect x="21" y="8" width="28" height="41" rx="4" fill="#fff2bf"/><path d="M35 16L43 28L35 40L27 28Z" fill="#cb513d"/></g>',
    gardener:
      '<path d="M30 20L29 47M20 27L28 35L42 25" stroke="#dfa255" stroke-width="6"/><path d="M9 31Q-1 14 16 14Q24-6 42 11Q59 18 49 33Q34 38 27 32Q21 38 9 31" fill="#86c965"/><circle cx="17" cy="26" r="6" fill="#ff855b"/><circle cx="33" cy="16" r="6" fill="#ffca69"/><circle cx="41" cy="30" r="6" fill="#ee7155"/>',
    artisan:
      '<path d="M7 33H48V39L38 43V49H17V42L10 39Z" fill="#6cb6bc"/><g transform="rotate(-50 30 23)"><path d="M29 7V50" stroke="#e6a866" stroke-width="7"/><rect x="13" y="4" width="32" height="18" rx="3" fill="#aedce0"/><path d="M13 17H45" stroke="#6397ae" stroke-width="6"/></g><path d="M9 17L3 13M15 12L14 4" stroke="#ffd575" stroke-width="3"/>',
  }
  return `<svg width="52" height="52" viewBox="0 0 56 56" aria-hidden="true" stroke-linecap="round">${forms[id]}</svg>`
}

export function openLeisure(host, game, notify, onExit, kind = '') {
  const p = game.p
  let dispose,
    handle,
    disposed = false
  const award = (xp, coins = 0) => {
    p.coin += coins
    game.awardCommunity(xp)
    game.save()
    game.sfx?.('level')
    const message = '社区经验 +' + xp + (coins ? '　铜钱 +' + coins : '')
    notify(message)
    return message
  }
  function show(id) {
    dispose?.()
    dispose = handle = null
    const info = Object.hasOwn(stations, id) && stations[id]
    host.innerHTML = `<section data-room="${info ? id : 'hall'}" role="dialog" aria-label="${info ? info[0] : '百戏坊'}" class="panel lf-leisure">
      <header>${info ? button('hall', '‹ 百戏坊') : ''}<h2>${info ? info[0] : '百戏坊'}</h2>
      ${button('leave', '离开')}</header><div class="lf-room"></div>
    </section>`
    const room = host.querySelector('.lf-room')
    if (!info) {
      room.innerHTML = `<p>村里的棋桌、球台和作坊都开着。选一处坐坐吧。</p>
        <div class="lf-list">${Object.entries(stations)
          .map(
            ([key, [label, detail, skill]]) =>
              `<button type="button" data-fair="${key}">${emblem(key)}<span><strong>${label}</strong>
            <small>${key === 'gardener' && p.garden ? gardenStatus(p).text : detail}</small></span>
            ${key === p.job ? '<b>' + skill + '</b>' : ''}</button>`,
          )
          .join('')}</div>
        <small>在此处山野时间暂停。小游戏结束时结算，果树和花卉可留到下次采收。</small>`
      return
    }
    const skilled = p.job === id
    const gameRoom = {
      billiards: poolRoom,
      chess: boardRoom,
      cards: cardRoom,
      gardener: orchard,
      artisan: workshop,
    }[id]
    const { onClick, cleanup } = gameRoom({
      room,
      game,
      mobile: !!host.closest('.mobile'),
      p,
      award,
      notify,
      skilled,
      skill: skilled ? '<span class="lf-skill">' + info[2] + ' · ' + info[3] + '</span>' : '',
    })
    dispose = cleanup
    handle = onClick
  }
  function click(event) {
    event.stopPropagation()
    const b = event.target.closest('[data-fair]')
    if (!b || b.disabled) return
    const key = b.dataset.fair
    if (key === 'leave' || key === 'outside') onExit()
    else if (key === 'hall') show('')
    else if (Object.hasOwn(stations, key)) show(key)
    else handle?.(key)
  }
  host.addEventListener('click', click)
  show(kind)
  return () => {
    if (disposed) return
    disposed = true
    dispose?.()
    host.removeEventListener('click', click)
    host.querySelector('.lf-leisure')?.remove()
  }
}

// Billiards. All physics and guide lines use the same table coordinates.
const W = 696,
  H = 352,
  R = 12,
  edge = 28
// Inset the corner pockets so the adjacent cushion doesn't block a shallow cut.
const pockets = [edge + 8, W / 2, W - edge - 8].flatMap((x) => {
  const y = x === W / 2 ? edge : edge + 8
  return [
    { x, y },
    { x, y: H - y },
  ]
})
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
export function rack() {
  return [
    [147, 175, '#fff5dc'],
    [250, 100, '#f2513d'],
    [445, 105, '#ffd14f'],
    [521, 235, '#72b6fa'],
    [264, 258, '#de8cfc'],
  ].map(([x, y, color]) => ({ x, y, color, vx: 0, vy: 0, out: false }))
}

// In the practice rack the yellow and blue balls block the direct shot.
// The mark is the cue ball's centre at the moment it meets the top cushion.
const bankMark = { x: 295, y: edge + R }
const restitution = 0.83
export function bankRack() {
  const balls = rack().slice(0, 4)
  Object.assign(balls[1], { x: 578, y: 254 })
  Object.assign(balls[2], { x: 388, y: 171 })
  Object.assign(balls[3], { x: 386, y: 235 })
  return balls
}

export function bankAngle(cue, pointer) {
  // On small screens one ball can be narrower than a fingertip. Allow a
  // tap on the diamond or a stroke along its ray to centre on the mark.
  const dx = pointer.x - cue.x, dy = pointer.y - cue.y
  const nearMark = dy < 0 && Math.abs(cue.x + (dx / dy) * (bankMark.y - cue.y) - bankMark.x) < 16
  return distance(pointer, bankMark) < 29 || nearMark
    ? Math.atan2(bankMark.y - cue.y, bankMark.x - cue.x)
    : Math.atan2(dy, dx)
}

export function bankResult(balls, shot) {
  if (balls[0].out) return '白球落袋，试着收一点力'
  if (!shot.top) return '白球要先碰上边'
  if (shot.first !== balls[1]) return '反弹后要先撞红球'
  if (!balls[1].out) return '红球差一点，试试八成力'
  if (shot.pocket !== pockets.at(-1)) return '目标是右下角的金袋'
  return '借库成功！一杆入袋'
}

export function advanceTable(balls, dt, shot) {
  const live = balls.filter((b) => !b.out)
  for (const b of live) {
    b.x += b.vx * dt
    b.y += b.vy * dt
    const pocket = pockets.find((q) => distance(b, q) < 24)
    if (pocket) {
      if (shot && b === balls[1]) shot.pocket = pocket
      b.out = true
      b.vx = b.vy = 0
      continue
    }
    for (const [coord, velocity, max] of [
      ['x', 'vx', W],
      ['y', 'vy', H],
    ]) {
      const low = edge + R,
        high = max - low
      if (b[coord] < low || b[coord] > high) {
        if (shot && b === balls[0] && !shot.first && shot.top === undefined)
          shot.top = coord === 'y' && b.y < low
        b[velocity] *= -restitution
        b[coord] = Math.max(low, Math.min(high, b[coord]))
      }
    }
    const v = Math.hypot(b.vx, b.vy)
    const drag = v > 1 ? Math.max(0, 1 - (dt * 370) / v) : 0
    b.vx *= drag
    b.vy *= drag
  }
  for (let i = 0; i < live.length; i++)
    for (let j = 0; j < i; j++) {
      const a = live[i],
        b = live[j],
        d = distance(a, b)
      if (a.out || b.out || !d || d >= 2 * R) continue
      const x = (b.x - a.x) / d,
        y = (b.y - a.y) / d
      const overlap = (2 * R - d) / 2
      a.x -= x * overlap
      a.y -= y * overlap
      b.x += x * overlap
      b.y += y * overlap
      const impulse = Math.max(0, (a.vx - b.vx) * x + (a.vy - b.vy) * y) * 0.98
      if (shot && b === balls[0] && impulse > 0) shot.first ??= a
      a.vx -= x * impulse
      a.vy -= y * impulse
      b.vx += x * impulse
      b.vy += y * impulse
    }
  return live.some((b) => b.vx || b.vy)
}

function pointer(canvas, event, width, height) {
  const r = canvas.getBoundingClientRect()
  return {
    x: ((event.clientX - r.x) * width) / r.width,
    y: ((event.clientY - r.y) * height) / r.height,
  }
}
function line(g, x, y, u, v, color, w = 1) {
  g.strokeStyle = color
  g.lineWidth = w
  g.beginPath()
  g.moveTo(x, y)
  g.lineTo(u, v)
  g.stroke()
}
function disk(g, x, y, r, color) {
  g.fillStyle = color
  g.beginPath()
  g.arc(x, y, r, 0, Math.PI * 2)
  g.fill()
}
function bead(g, x, y, r, color) {
  disk(g, x + 1, y + 2, r + 1, '#09111555')
  const light = g.createRadialGradient(x - r * 0.35, y - r * 0.46, 0, x, y, r)
  light.addColorStop(0, '#fffff2')
  light.addColorStop(0.32, color)
  light.addColorStop(1, '#120f1b')
  disk(g, x, y, r, light)
}

function poolRoom({ room, skilled, skill, award, game, mobile }) {
  const instructions = mobile
    ? '点按或拖动球台瞄准，调好力度再点「击球」。十杆内打进三颗彩球。'
    : '指向出球方向，点击球台击球。十杆内打进三颗彩球，白球落袋后归位。'
  const header = room.parentElement.querySelector('header')
  header.querySelector('h2').insertAdjacentHTML('afterend', button('bank', '借库练习'))
  const mode = header.querySelector('[data-fair=bank]')
  room.innerHTML = `<p>${instructions}</p>
    <canvas class="lf-pool" aria-label="台球桌" width="${W * 2}" height="${H * 2}"></canvas>
    <div class="lf-control"><label>力度 <input type="range" min="20" max="100" value="70" aria-label="击球力度"><span class="lf-strength"></span></label>
    ${skilled ? button('aim', '照线 · 开') : ''}<span role="status"></span>${mobile ? button('shoot', '击球', true) : ''}</div>${skill}`
  const table = room.querySelector('canvas'),
    power = room.querySelector('input')
  const status = room.querySelector('[role=status]')
  const shoot = room.querySelector('[data-fair=shoot]')
  const showPower = () => { room.querySelector('.lf-strength').textContent = power.value + '%' }
  power.oninput = showPower
  showPower()
  const g = table.getContext('2d')
  g.scale(2, 2)
  let balls = rack(),
    rounds = 0,
    angle = Math.atan2(-75, 103),
    moving = false,
    frame = 0,
    last = 0,
    aim = skilled,
    done = false,
    regular = null,
    shot = null
  const sunk = () => balls.slice(1).filter((b) => b.out).length
  function setPractice(enabled) {
    if (moving) return
    if (enabled) {
      // Pause the regular table exactly as it was, even after settlement.
      regular ??= { balls, angle, rounds, done, power: power.value, result: status.innerHTML }
      shot = {}
      balls = bankRack()
      rounds = 0
      done = false
      angle = 0
      power.value = '85'
    } else {
      balls = regular.balls
      angle = regular.angle
      rounds = regular.rounds
      done = regular.done
      status.innerHTML = regular.result
      power.value = regular.power
      regular = shot = null
    }
    mode.textContent = enabled ? '回到原局' : '借库练习'
    header.querySelector('h2').textContent = enabled ? '借库练习' : '台球'
    room.querySelector('p').textContent = enabled
      ? '让白球碰上边反弹，撞红球进右下袋。' + (mobile ? '轻触金点瞄准。' : '点击金点出杆。')
      : instructions
    showPower()
    draw()
  }
  function guide() {
    const cue = balls[0],
      c = Math.cos(angle),
      s = Math.sin(angle)
    let x = cue.x, y = cue.y, dy = s, q
    g.setLineDash([5, 5])
    for (let i = 1; i < W + H; i++) {
      q = { x: x + i * c, y: y + i * dy }
      const goal = balls.slice(1).find((b) => !b.out && distance(q, b) <= 2 * R)
      if (goal) {
        disk(g, q.x, q.y, R, '#fff9d844')
        if (aim) {
          const end = { ...goal }
          const a = Math.atan2(goal.y - q.y, goal.x - q.x)
          while (end.x > edge && end.x < W - edge && end.y > edge && end.y < H - edge) {
            end.x += Math.cos(a)
            end.y += Math.sin(a)
          }
          line(g, goal.x, goal.y, end.x, end.y, '#ffdf72', 2.5)
        }
        break
      }
      if (shot && pockets.some((p) => distance(q, p) < 24)) break
      if (shot && dy < 0 && q.y < edge + R) {
        const bounceX = x + ((edge + R - y) * c) / dy
        line(g, x, y, bounceX, edge + R, '#fffbe8d9', 1.8)
        x = bounceX
        y = edge + R
        dy *= -restitution
        i = 0
        continue
      }
      if (q.x < edge + R || q.y < edge + R || q.x > W - edge - R || q.y > H - edge - R) break
    }
    line(g, x, y, q.x, q.y, dy !== s ? '#ffda85' : '#fffbe8d9', 1.8)
    g.setLineDash([])
    line(g, cue.x - 22 * c, cue.y - 22 * s, cue.x - 160 * c, cue.y - 160 * s, '#492719', 7)
    line(g, cue.x - 22 * c, cue.y - 22 * s, cue.x - 144 * c, cue.y - 144 * s, '#eed9a0', 4)
    line(g, cue.x - 19 * c, cue.y - 19 * s, cue.x - 25 * c, cue.y - 25 * s, '#bbdfeb', 5)
  }
  function draw() {
    table.setAttribute('aria-busy', String(moving))
    mode.disabled = moving
    power.disabled = moving
    power.parentElement.hidden = done
    if (shoot) {
      shoot.disabled = moving
      shoot.hidden = done
    }
    g.fillStyle = '#865237'
    g.fillRect(0, 0, W, H)
    g.strokeStyle = '#ffdc85'
    g.lineWidth = 2
    g.strokeRect(6, 6, W - 12, H - 12)
    g.fillStyle = '#0e4844'
    g.fillRect(16, 16, W - 32, H - 32)
    const felt = g.createRadialGradient(350, 150, 20, 350, 150, 365)
    felt.addColorStop(0, '#228b76')
    felt.addColorStop(1, '#12544a')
    g.fillStyle = felt
    g.fillRect(edge, edge, W - edge * 2, H - edge * 2)
    line(g, 147, edge, 147, H - edge, '#fff7d03d')
    g.strokeStyle = '#fff7d03d'
    g.beginPath()
    g.arc(147, 175, 66, Math.PI / 2, 1.5 * Math.PI)
    g.stroke()
    for (let i = 1; i < 8; i++)
      for (const y of [12, H - 12]) disk(g, edge + 80 * i, y, 2.5, '#ffde96')
    for (const { x, y } of pockets) {
      disk(g, x, y, 22, '#dcaa61')
      disk(g, x, y, 19, '#061d21')
    }
    if (shot) {
      const target = pockets.at(-1)
      for (const [point, r] of [[bankMark, 17], [target, 25]]) {
        g.beginPath()
        g.arc(point.x, point.y, r, 0, 2 * Math.PI)
        g.strokeStyle = '#ffe58c'
        g.lineWidth = 3
        g.stroke()
      }
      disk(g, bankMark.x, bankMark.y, 10, '#ffda70')
      disk(g, bankMark.x, bankMark.y, 4, '#fff5c8')
      if (!moving && !done) {
        const red = balls[1]
        line(g, red.x, red.y, target.x - 25, target.y - 19, '#fff4c068', 3)
      }
    }
    if (!moving && !done) guide()
    balls.forEach((b, i) => {
      if (b.out) return
      bead(g, b.x, b.y, R, b.color)
      if (i > 0) {
        disk(g, b.x, b.y, 6, '#fff5d5')
        g.fillStyle = '#372323'
        g.font = 'bold 10px sans-serif'
        g.textAlign = 'center'
        g.fillText(i, b.x, b.y + 3.5)
      }
    })
    if (!done) status.textContent = shot
      ? (moving ? '出杆' : '一杆挑战 · 练习不计奖')
      : '进球 ' + sunk() + ' / 3　杆数 ' + rounds + ' / 10'
  }
  function tick(now) {
    const elapsed = Math.max(0, Math.min(0.1, (now - last) / 1000))
    last = now
    const steps = Math.max(1, Math.ceil(elapsed * 320))
    for (let i = 0; i < steps; i++) moving = advanceTable(balls, elapsed / steps, shot)
    if (moving) frame = requestAnimationFrame(tick)
    else if (shot) {
      done = true
      room.querySelector('p').textContent = '上边的金点能让白球绕开两颗挡路球。重摆后可以再试。'
      status.innerHTML = bankResult(balls, shot) + ' ' + button('reset-bank', '重摆再试', true)
    } else {
      if (balls[0].out) {
        balls[0] = rack()[0]
        while (balls.slice(1).some((b) => !b.out && distance(b, balls[0]) < 2 * R)) balls[0].x += 28
      }
      if (rounds >= 10 || sunk() >= 3) {
        done = true
        const win = sunk() >= 3
        status.innerHTML =
          (win ? '三球入袋' : '十杆已尽') +
          ' · ' +
          award(win ? 25 : 10, win ? 15 : 0) +
          ' ' +
          button('again', '再来一局')
      }
    }
    draw()
  }
  function point(e) {
    const target = pointer(table, e, W, H)
    angle = shot ? bankAngle(balls[0], target) : Math.atan2(target.y - balls[0].y, target.x - balls[0].x)
    draw()
  }
  if (mobile) {
    // A finger covers the guide line. Let players lift it, inspect and adjust before shooting.
    table.onpointerdown = (e) => {
      if (!e.isPrimary || moving || done) return
      table.setPointerCapture(e.pointerId)
      point(e)
    }
  }
  table.onpointermove = (e) => {
    if (!moving && !done && (!mobile || (e.isPrimary && table.hasPointerCapture(e.pointerId)))) point(e)
  }
  function strike() {
    if (moving || done) return
    rounds++
    const v = 180 + Number(power.value) * 7.2
    balls[0].vx = v * Math.cos(angle)
    balls[0].vy = v * Math.sin(angle)
    moving = true
    draw()
    game.sfx?.('hit')
    last = performance.now()
    frame = requestAnimationFrame(tick)
  }
  if (!mobile) table.onclick = (e) => {
    if (moving || done) return
    point(e)
    strike()
  }
  draw()
  return {
    onClick(key) {
      if (key === 'bank') return setPractice(!shot)
      if (key === 'reset-bank' && shot && done) return setPractice(true)
      if (key === 'shoot' && mobile) return strike()
      if (key === 'aim') {
        aim = !aim
        room.querySelector('[data-fair=aim]').textContent = '照线 · ' + (aim ? '开' : '关')
      }
      if (key === 'again') {
        rounds = 0
        balls = rack()
        done = false
      }
      draw()
    },
    cleanup() {
      cancelAnimationFrame(frame)
    },
  }
}

// A line is evaluated from its center, with explicit edges to avoid row wrapping.
const SIZE = 11,
  step = 38,
  margin = 25,
  side = margin * 2 + step * (SIZE - 1)
const position = (x, y) => (x < 0 || y < 0 || x >= SIZE || y >= SIZE ? -1 : y * SIZE + x)
const spot = (i) => [margin + (i % SIZE) * step, margin + Math.floor(i / SIZE) * step]
function runs(board, i, stone) {
  return [
    [1, 0],
    [0, 1],
    [1, 1],
    [1, -1],
  ].map(([dx, dy]) => {
    const ids = [i]
    let open = 0
    for (const sign of [-1, 1]) {
      let j = 1,
        near
      do {
        near = position((i % SIZE) + j * sign * dx, Math.floor(i / SIZE) + j * sign * dy)
        if (board[near] === stone) sign > 0 ? ids.push(near) : ids.unshift(near)
        else if (board[near] === 0) open++
        j++
      } while (board[near] === stone)
    }
    return { ids, open }
  })
}
export function winningLine(board, i) {
  if (!board[i]) return null
  return runs(board, i, board[i]).find((row) => row.ids.length >= 5)?.ids || null
}

export function suggestMove(board, stone) {
  function score(i, side) {
    return runs(board, i, side).reduce((sum, { ids, open }) => {
      if (ids.length >= 5) return sum + 1e6
      return sum + ([0, 1, 13, 170, 2300][ids.length] || 0) * open * open
    }, 0)
  }
  let best = -1,
    high = -Infinity
  for (let i = 0; i < board.length; i++) {
    if (board[i]) continue
    const strength =
      score(i, stone) +
      0.87 * score(i, 3 - stone) -
      0.04 * Math.hypot((i % SIZE) - 5, Math.floor(i / SIZE) - 5)
    if (strength > high) {
      best = i
      high = strength
    }
  }
  return best
}

function boardRoom({ room, skilled, skill, award, game, mobile }) {
  room.innerHTML = `<div class="lf-game">
    <canvas class="lf-board" width="${side * 2}" height="${side * 2}" aria-label="五子棋盘"></canvas>
    <aside><strong>黑子先行</strong><p>你执黑，棋友执白。${mobile ? '轻点落子，或按住拖动、松手落子。' : '点击交叉点落子，'}横、竖、斜任一方向率先连成五子即获胜。</p>
    <div role="status">请落子</div>${skilled ? button('hint', '观势') : ''}${skill}</aside></div>`
  const canvas = room.querySelector('canvas'),
    status = room.querySelector('[role=status]'),
    hint = room.querySelector('[data-fair=hint]')
  const g = canvas.getContext('2d')
  g.scale(2, 2)
  const board = new Uint8Array(SIZE * SIZE)
  let last = -1,
    hover = -1,
    advice = -1,
    finished = false,
    thinking = false,
    lineIds,
    timer
  function draw() {
    const wood = g.createLinearGradient(0, 0, side, side)
    wood.addColorStop(0, '#ffde9b')
    wood.addColorStop(1, '#d89854')
    g.fillStyle = wood
    g.fillRect(0, 0, side, side)
    for (let i = 0; i < side; i += 4) line(g, 0, i, side, i + Math.cos(i / 25) * 4, '#8037190b', 2)
    for (let i = 0; i < SIZE; i++) {
      const k = margin + i * step
      line(g, margin, k, side - margin, k, '#774b2d')
      line(g, k, margin, k, side - margin, '#774b2d')
    }
    for (const k of [24, 30, 60, 90, 96]) disk(g, ...spot(k), 4, '#67412c')
    board.forEach((v, i) => {
      if (v) bead(g, ...spot(i), 16, v === 1 ? '#272737' : '#fff9dc')
    })
    if (last >= 0) disk(g, ...spot(last), 4, '#ee7654')
    if (hover >= 0 && !board[hover]) {
      const [x, y] = spot(hover)
      line(g, margin, y, side - margin, y, '#184940', 3)
      line(g, x, margin, x, side - margin, '#184940', 3)
      disk(g, x, y, 16, '#1b202bb0')
    }
    if (advice >= 0) {
      disk(g, ...spot(advice), 14, '#12675caa')
      disk(g, ...spot(advice), 5, '#dbfff1')
    }
    if (lineIds) line(g, ...spot(lineIds[0]), ...spot(lineIds.at(-1)), '#ee6b46', 4)
  }
  function lay(i, stone) {
    board[i] = stone
    last = i
    advice = -1
    game.sfx?.('talk')
    lineIds = winningLine(board, i)
    finished = !!lineIds || !board.includes(0)
    thinking = stone === 1 && !finished
    if (hint) hint.disabled = thinking || finished
    if (finished) {
      const win = stone === 1 && !!lineIds
      status.innerHTML =
        (!lineIds ? '平局' : win ? '你赢了' : '棋友胜') +
        '<br>' +
        award(win ? 25 : 10, win ? 20 : 0) +
        '<br>' +
        button('again', '再来一局')
    } else status.textContent = thinking ? '棋友思考中…' : '请落子'
    draw()
    if (thinking) timer = setTimeout(() => lay(suggestMove(board, 2), 2), 320)
  }
  function cell(e) {
    const { x, y } = pointer(canvas, e, side, side)
    return position(Math.round((x - margin) / step), Math.round((y - margin) / step))
  }
  function confirm(e) {
    if (thinking || finished) return
    const i = cell(e)
    if (i >= 0 && !board[i]) lay(i, 1)
  }
  if (mobile) {
    // Crosshairs extend past the fingertip, and sliding outside the board cancels.
    canvas.onpointerdown = (e) => {
      if (!e.isPrimary || thinking || finished) return
      canvas.setPointerCapture(e.pointerId)
      hover = cell(e)
      draw()
    }
    canvas.onpointermove = (e) => {
      if (!e.isPrimary || !canvas.hasPointerCapture(e.pointerId) || hover === cell(e)) return
      hover = cell(e)
      draw()
    }
    canvas.onpointerup = canvas.onpointercancel = (e) => {
      if (!e.isPrimary || !canvas.hasPointerCapture(e.pointerId)) return
      hover = -1
      draw()
      if (e.type === 'pointerup') confirm(e)
    }
  } else canvas.onclick = confirm
  draw()
  return {
    onClick(key) {
      if (key === 'hint' && skilled && !thinking && !finished) advice = suggestMove(board, 1)
      if (key === 'again' && finished) {
        board.fill(0)
        finished = false
        last = advice = -1
        lineIds = null
        status.textContent = '请落子'
        if (hint) hint.disabled = false
      }
      draw()
    },
    cleanup() {
      clearTimeout(timer)
    },
  }
}

const suits = ['wind', 'fire', 'drop', 'herb']
export function shuffle(random = Math.random) {
  const deck = Array.from({ length: 40 }, (_, i) => ({
    value: (i % 10) + 1,
    suit: suits[Math.floor(i / 10)],
  }))
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  return deck
}
const total = (cards) => cards.reduce((v, c) => v + c.value, 0)
export function compareHands(you, rival) {
  const a = total(you),
    b = total(rival)
  if (a > 21) return -1
  return b > 21 ? 1 : Math.sign(a - b)
}

function cardRoom({ room, skilled, skill, award, game }) {
  let deck,
    you,
    rival,
    used,
    over,
    message,
    won = 0,
    lost = 0
  function start() {
    deck = shuffle()
    you = [deck.pop(), deck.pop()]
    rival = [deck.pop(), deck.pop()]
    used = over = false
    message = '要一张牌，还是就此停牌？'
    draw()
  }
  function fan(cards, blind = false) {
    return (
      '<div class="lf-hand">' +
      cards
        .map((c, i) =>
          blind && i
            ? '<div class="lf-card lf-back">' + icon('bell', 31) + '</div>'
            : `<div class="lf-card lf-${c.suit}"><strong>${c.value}</strong>${icon(c.suit, 33)}<b>${c.value}</b></div>`,
        )
        .join('') +
      '</div>'
    )
  }
  function draw() {
    room.innerHTML = `<p>各取两张，尽量接近 21 点，超出即输。牌友不足 17 点时会补牌。先赢两局获胜。</p>
      <div class="lf-felt"><div>牌友　${over ? total(rival) : rival[0].value + ' + ?'} 点</div>
      ${fan(rival, !over)}<div class="lf-score">你　${won}　·　${lost}　牌友</div>
      ${fan(you)}<div>你　${total(you)} 点</div></div>
      <div class="lf-control"><span role="status">${message}</span>
      ${
        over
          ? button('next', Math.max(won, lost) === 2 ? '重新开局' : '下一小局', true)
          : button('draw', '补牌', true) +
            button('hold', '停牌') +
            (skilled ? button('swap', '换末牌', false, used) : '')
      }</div>${skill}`
  }
  function settle() {
    over = true
    while (total(you) <= 21 && total(rival) < 17) rival.push(deck.pop())
    const winner = compareHands(you, rival)
    if (winner === 1) won++
    if (winner === -1) lost++
    message = winner === 0 ? '平局，再试一手。' : winner === 1 ? '这手你赢了。' : '牌友赢下这手。'
    if (Math.max(won, lost) === 2)
      message =
        (won === 2 ? '你获胜了！' : '牌友获胜。') + award(won === 2 ? 20 : 10, won === 2 ? 12 : 0)
  }
  start()
  return {
    onClick(key) {
      if (key === 'next' && over) {
        if (Math.max(won, lost) === 2) won = lost = 0
        start()
        return
      }
      if (over) return
      if (key === 'swap' && skilled && !used) {
        you.pop()
        used = true
        you.push(deck.pop())
      } else if (key === 'draw') you.push(deck.pop())
      else if (key !== 'hold') return
      game.sfx?.('talk')
      if (total(you) >= 21 || key === 'hold') settle()
      draw()
    },
  }
}

// A production bonus applies on the item that reaches a tier, then stays unlocked.
const practices = {
  tree: ['果树', '每档多卖 6 铜钱'],
  flower: ['花卉', '每档多换 1 株百露草'],
  mining: ['采矿与研炼', '每档多炼 1 灵砂'],
  forge: ['打造与合成', '每档多得 1 份成品'],
  fusion: ['修理与融合', '每档多修 10 护盾，融合少花 3 铜钱'],
}
const nextLevel = (p, key) => Math.min(10, p.practice[key] + 1)
const nextBonus = (p, key) => Math.floor(nextLevel(p, key) / 3)
function practiceLine(p, key) {
  const level = p.practice[key],
    [title, benefit] = practices[key]
  return `<div class="lf-progress"><strong>${title} · ${level} 级</strong>
    <span>${Array.from({ length: 10 }, (_, i) => '<i class="' + (i < level ? 'filled' : '') + '"></i>').join('')}</span>
    <small>${benefit}</small></div>`
}

// A single integer keeps harvest time in world seconds and three low flags
// (flower, improved seedling, watered). Pausing or reloading cannot grow a crop.
export function plant(p, flower, seedling) {
  if (p.garden || (seedling && p.job !== 'gardener')) return false
  const duration = (flower ? 40 : 60) / (seedling ? 2 : 1)
  p.garden = (Math.floor(p.time) + duration) * 8 + (flower ? 1 : 0) + (seedling ? 2 : 0)
  return true
}
export function gardenStatus(p) {
  if (!p.garden) return { text: '空地', ready: false }
  const flower = !!(p.garden & 1),
    boost = !!(p.garden & 2),
    wet = !!(p.garden & 4)
  const seconds = Math.max(0, Math.ceil(Math.floor(p.garden / 8) - p.time))
  const text =
    (flower ? '月露花' : '蜜柿树') + ' · ' + (seconds ? '还需 ' + seconds + ' 秒' : '可以采收')
  return { text, flower, boost, wet, seconds, ready: !seconds }
}
export function water(p) {
  if (!p.garden) return false
  const { wet, ready } = gardenStatus(p)
  if (wet || ready) return false
  p.garden = Math.max(Math.floor(p.time), Math.floor(p.garden / 8) - 10) * 8 + (p.garden % 8) + 4
  return true
}
export function harvest(p) {
  const { ready, flower } = gardenStatus(p)
  if (!ready) return null
  const key = flower ? 'flower' : 'tree'
  const bonus = nextBonus(p, key)
  p.garden = 0
  p.practice[key] = nextLevel(p, key)
  if (flower) p.herb += 3 + bonus
  else p.coin += 18 + 6 * bonus
  return flower ? '百露草 +' + (3 + bonus) : '铜钱 +' + (18 + 6 * bonus)
}

function gardenScene(growing, flowers, ready, wet) {
  const tree = `<path d="M320 180L330 119L292 90M330 119L365 82" stroke="#734938" stroke-width="15" fill="none"/>
    <path d="M274 119Q218 97 267 63Q262 30 309 38Q343 0 373 40Q411 37 413 71Q449 107 398 119Q362 130 330 109Q313 130 274 119" fill="#477845"/>
    <path d="M261 89Q238 77 267 59Q263 32 309 37Q342 0 376 40Q409 38 410 70Q401 98 370 83Q330 111 312 78Q294 106 261 89" fill="#7faf50"/>
    ${[
      [286, 75],
      [326, 52],
      [354, 92],
      [387, 64],
      [303, 104],
      [371, 40],
    ]
      .map(
        ([x, y]) =>
          `<g transform="translate(${x} ${y})"><ellipse rx="${ready ? 12 : 5}" ry="${ready ? 11 : 5}" fill="${ready ? '#fd8033' : '#c2dd62'}"/>
       <path d="M0 -8L-7 -14L1 -12L6 -15L4 -7Z" fill="#426d37"/></g>`,
      )
      .join('')}`
  const bed = [-0.8, -0.4, 0, 0.4, 0.8]
    .map(
      (f, i) =>
        `<g transform="translate(${330 + 140 * f} ${94 + 22 * Math.abs(f)})">
     <path d="M0 65V5M0 49Q-26 50 -35 23Q-9 27 0 49M0 35Q21 35 29 10Q7 15 0 35" stroke="#487c49" stroke-width="5" fill="#78ac53"/>
     <g transform="scale(${ready ? 1 : 0.48})">${Array.from({ length: 6 }, (_, j) => `<ellipse rx="10" ry="15" cy="-11" fill="${i % 2 ? '#f79392' : '#fff4cf'}" transform="rotate(${j * 60})"/>`).join('')}
     <circle r="8" fill="#f6bf43"/></g></g>`,
    )
    .join('')
  return `<svg viewBox="0 0 660 220" width="100%" aria-label="果园风光">
    <rect width="660" height="220" fill="#f7edc1"/><circle cx="502" cy="57" r="32" fill="#f9ac66"/>
    <path d="M0 70L64 29L136 94L218 51L320 120L445 67L506 91L616 16L660 40V178H0" fill="#a7bdaa"/>
    <path d="M0 67L45 91L140 70L245 108L520 110L610 62L660 90V166H0" fill="#679581"/>
    ${Array.from({ length: 23 }, (_, i) => `<circle cx="${i * 32}" cy="${120 + 14 * Math.sin(i * 0.63)}" r="30" fill="#54794f"/>`).join('')}
    <path d="M0 145Q162 92 363 127T660 121V220H0" fill="#adbf69"/>
    <path d="M0 185Q149 120 301 159T660 147V220H0" fill="#8cad52"/>
    <path d="M0 133H660M0 157H660" stroke="#935933" stroke-width="6"/>
    ${Array.from({ length: 15 }, (_, i) => `<path d="M${i * 49 + 7} 168v-47l6-6 6 6v47" fill="#c38c54"/>`).join('')}
    <ellipse cx="330" cy="173" rx="191" ry="32" fill="${wet ? '#79473d' : '#a36a44'}"/>
    <ellipse cx="330" cy="168" rx="183" ry="24" fill="${wet ? '#8e5a46' : '#c68c55'}"/>
    ${growing ? (flowers ? bed : tree) : '<path d="M320 180V133" stroke="#76462e" stroke-width="7"/><rect x="282" y="110" width="80" height="38" rx="4" fill="#864e2e"/><text x="305" y="135" fill="#ffecb0" font-size="16">空 地</text>'}
    ${Array.from({ length: 32 }, (_, i) => `<circle cx="${(i * 171) % 660}" cy="${195 + 19 * Math.cos(i)}" r="3" fill="${i % 2 ? '#ffdc84' : '#fff7bf'}"/>`).join('')}
  </svg>`
}
function orchard({ room, p, skilled, skill, award, game, notify, mobile }) {
  function draw() {
    const { text, flower, ready, wet } = gardenStatus(p)
    room.innerHTML = `<div class="lf-land">${gardenScene(p.garden, flower, ready, wet)}</div>
      <div class="lf-control"><strong>${text}</strong>
      ${
        !p.garden
          ? button('plant', '栽蜜柿树 · 60 秒') + button('flowers', '种月露花 · 40 秒')
          : ready
            ? button('harvest', '采收', true)
            : button('water', wet ? '已经浇水' : '浇水 · 快 10 秒', false, wet) +
              button('outside', '出门走走', true)
      }
      </div>
      ${skilled && !p.garden ? '<div class="lf-control">' + skill + button('sapling', '育苗 · 蜜柿 30 秒') + button('buds', '育苗 · 月露花 20 秒') + '</div>' : ''}
      <p>${mobile ? '离开百戏坊后生长，每茬可浇水一次。蜜柿卖' : '回到山野，作物才会生长。每茬可浇水一次。下次采收，蜜柿卖'} ${18 + 6 * nextBonus(p, 'tree')} 铜钱，月露花换 ${3 + nextBonus(p, 'flower')} 株百露草。</p>
      ${practiceLine(p, 'tree')}${practiceLine(p, 'flower')}
      <small>每次收获提升对应熟练度，3、6、9 级提高产量，10 级满级。</small>`
  }
  draw()
  return {
    onClick(key) {
      if (key === 'harvest') {
        const result = harvest(p)
        if (!result) return
        award(18)
        notify('采收完成 · ' + result)
      } else {
        const ok =
          key === 'water'
            ? water(p)
            : plant(p, ['flowers', 'buds'].includes(key), ['buds', 'sapling'].includes(key))
        if (!ok) return
        game.save()
        game.sfx?.('loot')
      }
      draw()
    },
  }
}

// The first ingredient of each recipe is eligible for the artisan's discount.
const recipes = [
  { name: '研炼灵砂', out: 'shard', track: 'mining', amount: 2, cost: { ore: 2, herb: 1 } },
  { name: '打造青晶', out: 'ore', track: 'forge', amount: 2, cost: { shard: 2, fish: 1 } },
  { name: '合成回春露', out: 'potion', track: 'forge', amount: 1, cost: { herb: 2 } },
  { name: '修理护盾', out: 'bell', track: 'fusion', amount: 40, cost: { ore: 2 } },
  {
    name: '融合护符',
    out: 'charm',
    track: 'fusion',
    amount: 1,
    cost: { shard: 4, ore: 2, coin: 20 },
  },
]
export function offer(p, index, save) {
  const { out, cost, track, amount } = recipes[index]
  const need = { ...cost }
  const bonus = nextBonus(p, track)
  if (save && p.job === 'artisan') need[Object.keys(need)[0]]--
  if (out === 'charm') need.coin -= bonus * 3
  return {
    out,
    track,
    need,
    quantity: out === 'charm' ? 1 : amount + bonus * (out === 'bell' ? 10 : 1),
  }
}
export function forge(game, index, save, charm) {
  const p = game.p
  if (save && p.job !== 'artisan') return false
  const { out, track, need, quantity } = offer(p, index, save)
  if (Object.entries(need).some(([id, n]) => p[id] < n)) return false
  if (out === 'bell') {
    if (p.ward >= 100) return false
    const before = p.ward
    game.restoreWard(quantity)
    if (before === p.ward) return false
  } else if (out === 'charm') {
    if (!Number.isInteger(charm) || !charms[charm] || p.charms.includes(charm)) return false
    p.charms.push(charm)
  } else p[out] += quantity
  for (const [id, n] of Object.entries(need)) p[id] -= n
  p.practice[track] = nextLevel(p, track)
  return true
}

function workshop({ room, p, skilled, skill, award, game, notify, mobile }) {
  const equip = mobile ? '到背包中佩戴' : '按 B 佩戴'
  let recipe = 0,
    hits = 0,
    save = false,
    frame,
    position = 0,
    target = 0.52,
    charm
  function draw() {
    cancelAnimationFrame(frame)
    const { out, track, need, quantity } = offer(p, recipe, save)
    const cost = Object.entries(need)
    const choices = charms.map((_, i) => i).filter((i) => !p.charms.includes(i))
    const fusion = out === 'charm'
    if (!choices.includes(charm)) charm = choices[0]
    const full = out === 'bell' && p.ward >= 100
    const owned = fusion && !choices.length
    const missing = cost.some(([id, n]) => p[id] < n)
    const disabled = missing || full || owned
    const message = full
      ? '护盾完好，无需修理。'
      : owned
        ? '已集齐全部护符。'
        : missing
          ? '缺少材料，先去采集吧。'
          : '火候　' + hits + ' / 3'
    const product = fusion
      ? owned
        ? '护符齐全'
        : charms[charm][1]
      : out === 'bell'
        ? '护盾 ' + p.ward + ' → ' + Math.min(100, p.ward + quantity)
        : resources[out] + ' +' + quantity
    room.innerHTML = `<div class="lf-recipes">${recipes
      .map(
        ({ name, out }, i) =>
          `<button type="button" data-fair="recipe-${i}" class="${i === recipe ? 'selected' : ''}">${icon(out, 34)}${name}</button>`,
      )
      .join('')}</div>
      ${fusion && !owned ? '<div class="lf-control">' + choices.map((i) => button('talisman-' + i, icon(charms[i][0], 23) + charms[i][1], i === charm)).join('') + '</div><small>' + charms[charm][2] + ' ' + equip + '。</small>' : ''}
      <div class="lf-control"><strong>${product}</strong>${cost
        .map(([id, n]) => `<span>${icon(id, 20)}${resources[id]} ${p[id]} / ${n}</span>`)
        .join('')}
        ${skilled ? button('efficient', save ? '节材 · 开' : '节材 · 关') : ''}</div>
      ${skill}${practiceLine(p, track)}<small>每次成功提升一级，3、6、9 级获得加成，10 级满级。</small>
      <p>金针滑入青色区域时点击「动手」，命中三次完成制作。失手不扣材料。</p>
      ${mobile ? '<div class="lf-forge">' : ''}
      <div class="lf-heat"><b></b><i></i></div>
      <div class="lf-control"><span role="status">${message}</span>
      ${button('work', '动手', true, disabled)}</div>${mobile ? '</div>' : ''}`
    const bar = room.querySelector('.lf-heat')
    const band = bar.querySelector('b'),
      needle = bar.querySelector('i')
    function tick(t) {
      position = 0.5 + 0.475 * Math.sin(t * 0.0031)
      needle.style.left = position * 100 + '%'
      frame = requestAnimationFrame(tick)
    }
    band.style.left = (target - 0.14) * 100 + '%'
    if (!disabled) frame = requestAnimationFrame(tick)
    else needle.hidden = true
  }
  draw()
  return {
    onClick(key) {
      if (key.startsWith('recipe-')) {
        recipe = Number(key.slice(-1))
        hits = 0
      } else if (key.startsWith('talisman-')) {
        charm = Number(key.slice(-1))
        hits = 0
      } else if (key === 'efficient' && skilled) save = !save
      else if (key === 'work') {
        if (Math.abs(position - target) > 0.14) {
          notify('火候偏了，再试一次。')
          return
        }
        hits++
        target = target > 0.48 ? 0.27 : 0.72
        game.sfx?.('hit')
        if (hits === 3) {
          hits = 0
          if (forge(game, recipe, save, charm)) {
            award(15)
            notify(
              recipes[recipe].out === 'charm'
                ? '获得「' + charms[charm][1] + '」 · ' + equip
                : recipes[recipe].name + '完成',
            )
          } else notify('制作条件不足，材料已保留。')
        }
      }
      draw()
    },
    cleanup() {
      cancelAnimationFrame(frame)
    },
  }
}
