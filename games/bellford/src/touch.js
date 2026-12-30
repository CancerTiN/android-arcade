// Track each thumb separately. A secondary pointer does not produce a browser
// click on every WebView, so battle buttons respond on pointerdown.
export function touchControls(scene, hud, view, { active, cancelPath, tap, act, touchActions }) {
  const points = new Map()
  let stick = null, strike = null, pinch = null, direction = null, power = 0
  const byId = id => document.getElementById(id)
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
  const down = new Map()

  function center() {
    stick = null
    direction = null
    power = 0
    const pad = byId('pad')
    if (!pad) return
    pad.classList.remove('tracking')
    pad.style.left = pad.style.top = pad.style.bottom = ''
    byId('thumb').style.transform = ''
  }

  function reset() {
    for (const el of down.values()) el.classList.remove('pressed')
    down.clear()
    points.clear()
    strike = pinch = null
    center()
  }

  function steer(point) {
    const dx = point.x - stick.x, dz = point.y - stick.y
    const length = Math.hypot(dx, dz)
    const radius = byId('pad').offsetWidth * .34
    const scale = Math.min(1, radius / Math.max(1, length))
    byId('thumb').style.transform = 'translate(' + dx * scale + 'px,' + dz * scale + 'px)'
    const strength = Math.max(0, Math.min(1, (length - 5) / (radius * .82)))
    power = strength ? .22 + .78 * strength : 0
    direction = power ? Math.atan2(dx, dz) : null
  }

  function press(e) {
    if (!active() || e.button !== 0) return
    const button = e.target.closest('button')
    if (!button?.matches(touchActions)) return
    e.preventDefault()
    const id = button.dataset.action
    if (id === 'bolt' && strike !== null) return
    hud.setPointerCapture(e.pointerId)
    down.set(e.pointerId, button)
    button.classList.add('pressed')
    if (id === 'bolt') strike = e.pointerId
    act(id)
  }

  function start(e) {
    if (!active() || e.button !== 0) return
    const id = e.pointerId
    const p = { x:e.clientX, y:e.clientY, moved:false }
    points.set(id, p)
    scene.setPointerCapture(id)
    if (points.size === 2 && (!stick || !points.get(stick.id)?.moved)) {
      center()
      const [a,b] = points.values()
      a.moved = b.moved = true
      pinch = { start:distance(a,b), zoom:view.zoom }
    } else if (!stick && !pinch && p.x < innerWidth * .4 && p.y > innerHeight * .46) {
      const pad = byId('pad')
      const r = pad.getBoundingClientRect(), radius = r.width / 2
      const home = { x:r.left+radius, y:r.top+radius }
      // Start inside the visible stick or plant a floating one for a wider grip.
      const fixed = distance(p, home) < radius * 1.06
      stick = { id, x:fixed ? home.x : p.x, y:fixed ? home.y : p.y }
      if (fixed) {
        p.moved = true
        cancelPath()
        pad.classList.add('tracking')
        steer(p)
      }
    }
    p.x0=p.x
    p.y0=p.y
  }

  function move(e) {
    const p = points.get(e.pointerId)
    if (!p || !active()) return
    p.x=e.clientX
    p.y=e.clientY
    const dragged = Math.hypot(p.x-p.x0, p.y-p.y0)>6
    if (pinch && points.size === 2) {
      const [a,b] = points.values()
      view.zoom = Math.min(1.27, Math.max(.71, pinch.zoom * pinch.start / Math.max(5,distance(a,b))))
    } else if (stick?.id === e.pointerId && (dragged || p.moved)) {
      if (!p.moved) {
        cancelPath()
        const pad = byId('pad')
        pad.style.left = stick.x - pad.offsetWidth/2 + 'px'
        pad.style.top = stick.y - pad.offsetHeight/2 + 'px'
        pad.style.bottom = 'auto'
        pad.classList.add('tracking')
      }
      steer(p)
    }
    if (dragged) p.moved = true
  }

  function end(e) {
    const id = e.pointerId, p = points.get(id)
    if (strike === id) strike = null
    down.get(id)?.classList.remove('pressed')
    down.delete(id)
    points.delete(id)
    if (stick?.id === id) center()
    if (points.size < 2) pinch = null
    if (active() && p && !p.moved && e.type === 'pointerup') tap(p.x,p.y)
  }

  hud.addEventListener('pointerdown', press)
  scene.addEventListener('pointerdown', start)
  scene.addEventListener('pointermove', move)
  for (const event of ['pointerup','pointercancel','lostpointercapture']) {
    hud.addEventListener(event,end)
    scene.addEventListener(event,end)
  }
  return {
    reset,
    get direction() { return direction },
    get strength() { return power },
    get attack() { return strike !== null },
  }
}
