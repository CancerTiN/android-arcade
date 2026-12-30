// World units on the XZ plane. Controls, AI and the map all use this grid.
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export const pt = (x, z) => ({ x, z })
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
export const angle = (a, b) => Math.atan2(b.x - a.x, b.z - a.z)
export const shift = (p, a, d) => pt(p.x + Math.sin(a) * d, p.z + Math.cos(a) * d)

const W = 209,
  H = 161
const index = (x, z) => Math.round((z + 40) * 2) * W + Math.round((x + 52) * 2)
const coord = (i) => pt((i % W) / 2 - 52, Math.floor(i / W) / 2 - 40)
export class Terrain {
  constructor(obstacles) {
    this.obstacles = obstacles
    this.grid = new Uint8Array(W * H)
    this.buckets = Array.from({ length: W * H }, () => [])
    for (const o of obstacles) {
      const radius = o.r + 0.8
      for (let x = Math.max(-52, Math.floor(o.x - radius)); x <= Math.min(52, o.x + radius); x += 0.5)
        for (let z = Math.max(-40, Math.floor(o.z - radius)); z <= Math.min(40, o.z + radius); z += 0.5)
          this.buckets[index(x, z)].push(o)
    }
    for (let i = 0; i < W * H; i++) this.grid[i] = this.open(coord(i), 0.43)
  }
  open({ x, z }, pad = 0.34) {
    if (Math.abs(x) > 51.8 || Math.abs(z) > 39.8) return false
    if (Math.abs(x + 10) < 2.72 && Math.min(Math.abs(z - 16), Math.abs(z + 14)) > 2.05) return false
    return !this.buckets[index(x, z)].some((o) => (x - o.x) ** 2 + (z - o.z) ** 2 < (o.r + pad) ** 2)
  }
  nearest(p) {
    const x = clamp(p.x, -51, 51),
      z = clamp(p.z, -39, 39)
    if (this.open({ x, z }, 0.5)) return { x, z }
    for (let r = 0.5; r < 12; r += 0.5)
      for (let a = 0; a < 6.28; a += 0.4 / r) {
        const q = shift({ x, z }, a, r)
        if (this.open(q, 0.5)) return q
      }
    return pt(-26, 16)
  }
  clear(a, b) {
    const n = Math.ceil(dist(a, b) / 0.16)
    for (let i = 1; i <= n; i++)
      if (!this.open(pt(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n))) return false
    return true
  }
  // A clear point by a fence can round to a blocked half-unit grid cell.
  // Connect it to the nearest open neighbour on the same side of the fence.
  anchor(p) {
    const cell = index(p.x, p.z)
    if (this.grid[cell]) return cell
    let best = -1,
      distance = Infinity
    for (let dx = -1; dx <= 1; dx++)
      for (let dz = -1; dz <= 1; dz++) {
        const candidate = cell + dx + dz * W
        if (!this.grid[candidate]) continue
        const q = coord(candidate),
          d = dist(p, q)
        if (d < distance && this.clear(p, q)) {
          best = candidate
          distance = d
        }
      }
    return best
  }
  // A* with eight neighbours, then trim waypoints that have line of sight.
  path(start, goal) {
    const end = this.nearest(goal)
    if (this.clear(start, end)) return [end]
    const first = this.anchor(start),
      last = this.anchor(end)
    if (first < 0 || last < 0) return []
    if (first === last) return [coord(first), end]
    const prev = new Int32Array(W * H).fill(-1),
      cost = new Float32Array(W * H).fill(Infinity)
    const heap = []
    function push(i, f) {
      let j = heap.length
      while (j && heap[(j - 1) >> 1].f > f) {
        heap[j] = heap[(j - 1) >> 1]
        j = (j - 1) >> 1
      }
      heap[j] = { i, f }
    }
    function pop() {
      const top = heap[0],
        tail = heap.pop()
      if (heap.length) {
        let j = 0
        while (2 * j + 1 < heap.length) {
          let k = 2 * j + 1
          if (k + 1 < heap.length && heap[k + 1].f < heap[k].f) k++
          if (heap[k].f >= tail.f) break
          heap[j] = heap[k]
          j = k
        }
        heap[j] = tail
      }
      return top.i
    }
    const closed = new Uint8Array(W * H)
    cost[first] = 0
    push(first, 0)
    while (heap.length) {
      const i = pop()
      if (i === last) break
      if (closed[i]) continue
      closed[i] = 1
      for (const dx of [-1, 0, 1])
        for (const dz of [-W, 0, W]) {
          const j = i + dx + dz
          if (closed[j] || !this.grid[j]) continue
          if (dx && dz && (!this.grid[i + dx] || !this.grid[i + dz])) continue
          const c = cost[i] + (dx && dz ? 1.414214 : 1)
          if (c >= cost[j]) continue
          cost[j] = c
          prev[j] = i
          push(j, c + 2 * dist(coord(j), end))
        }
    }
    if (prev[last] < 0) return []
    const points = [end]
    for (let i = last; i !== first; i = prev[i]) points.push(coord(i))
    if (first !== index(start.x, start.z)) points.push(coord(first))
    const path = []
    let from = start
    while (points.length) {
      let j = 0
      while (j < points.length - 1 && !this.clear(from, points[j])) j++
      from = points[j]
      path.push(from)
      points.length = j
    }
    return path
  }
}
