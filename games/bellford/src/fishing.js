// A streak belongs to a single visit. Only the normal fish and community reward are saved.
const radius = 0.145
const tale = '钓台下，三尾月鳞鱼顺水游去，第四尾却逆着水流，衔来一片上游的桃花。'

export function castLine(streak = 0, random = Math.random) {
  const target = 0.25 + random() * 0.5
  const upstream = streak === 3
  return {
    target,
    upstream,
    // Start the new cast at the edge, away from the catch zone. In the
    // back-current the float starts at the opposite bank and checks its pace.
    position(ms) {
      const phase = ms * (upstream ? 0.00255 : 0.003)
      const wave = upstream ? Math.cos(phase + 0.29 * Math.sin(2 * phase)) : -Math.cos(phase)
      return 0.5 + 0.48 * wave
    },
    catchAt(x) {
      const caught = Math.abs(x - target) < radius
      return { caught, streak: caught && !upstream ? streak + 1 : 0, story: upstream && caught ? tale : '' }
    },
  }
}

export function fishingMarkup() {
  return `<div class="lf-river">
    <div class="lf-tide"><strong id="current"></strong><span id="streak"></span></div>
    <div class="lf-water">
      <svg viewBox="0 0 500 78" width="100%" height="100%" preserveAspectRatio="none" aria-hidden="true">
        <circle cx="398" cy="25" r="18" fill="#fff0c2"/>
        <path d="M0 18L29 25L89 8L147 25L194 30L249 19L286 26L316 18L385 38L431 28L460 15L500 12V46H0Z" fill="#6d9a92"/>
        <path d="M0 24L63 31L133 42L205 34L282 38L326 29L379 43L433 32L500 22V46H0Z" fill="#305d62"/>
        <path d="M0 39L44 33L70 39L113 44Q132 43 141 37L141 36Q247 4 353 36V37Q362 44 381 44L480 32L500 27V48H309Q246 3 185 48H0Z" fill="#153d47"/>
        <path d="M145 31Q247 1 349 31M153 29V37M204 17V25M247 14V22M290 17V25M341 29V37" stroke="#193f49" stroke-width="2" fill="none"/>
        <g fill="#ffca7a"><circle cx="153" cy="28" r="2.8"/><circle cx="341" cy="28" r="2.8"/><circle cx="247" cy="12" r="3"/></g>
        <path d="M0 47H500V78H0Z" fill="#194756"/>
        <path d="M88 53H123M165 56H201M325 52H358M128 65H161M227 62H263M300 70H318M431 61H486M37 58H72" stroke="#7de0ce70" stroke-width="1.4"/>
        <path d="M376 50H419M389 54H412M382 58H404M393 63H401M146 51H160M150 55H158M240 49H255M244 53H248M333 51H348" stroke="#ffdc99ce" stroke-width="1.7"/>
        <path d="M0 40L41 46L84 78H0ZM500 48L472 52L441 78H500Z" fill="#0c313d"/>
        <path d="M8 56L7 16L14 51L29 12L19 62L43 24L32 59L55 51L51 69L79 52L69 78H0V17ZM481 75L462 39L484 59L490 22L493 60L500 32V78Z" fill="#1a4643"/>
      </svg>
      <svg class="lf-trout" viewBox="0 0 70 24" aria-hidden="true">
        <path d="M56 12Q37 -1 18 9L6 3L10 12L6 21L18 15Q40 25 56 12M25 6L32 1L37 7M29 18L34 23L38 18" fill="currentColor"/>
        <path d="M22 11Q33 9 41 12M15 12H0M60 9H69M64 15H68" stroke="#fff2c4" fill="none"/>
        <circle cx="48" cy="11" r="1.7" fill="#103641"/>
      </svg>
    </div>
    <div class="fishing"><div id="catchZone"></div><i id="float"></i></div>
    <div class="lf-tide"><span>浮标进入绿区时收竿</span><span id="fishCount"></span></div>
    <p id="catchText" class="dim" role="status">月鳞鱼可卖给药师，也可以熬汤。</p>
    <div class="actions"><button type="button" class="primary" data-action="catch">收竿</button></div>
  </div>`
}

export function startFishing(game, onCatch, logLine) {
  const river = document.querySelector('.lf-river')
  const get = (id) => river.querySelector('#' + id)
  const bob = get('float'), zone = get('catchZone')
  let line, x, start, elapsed
  function cast(streak) {
    line = castLine(streak)
    start = null
    elapsed = 0
    x = line.position(0)
    bob.style.left = x * 100 + '%'
    zone.style.left = (line.target - radius) * 100 + '%'
    zone.style.width = radius * 200 + '%'
    river.classList.toggle('upstream', line.upstream)
    river.style.setProperty('--spot', line.target * 100 + '%')
    get('current').textContent = line.upstream ? '桃花逆流 · 这一竿' : '连钓 ' + streak + ' / 3'
    get('streak').textContent = line.upstream ? '浮标从右边来，过河心会减速' : '再钓 ' + (3 - streak) + ' 尾，等逆流来'
    get('fishCount').textContent = '月鳞鱼 ' + game.p.fish + ' 尾'
  }
  cast(0)
  return {
    frame(now) {
      start ??= now
      elapsed = now - start
      x = line.position(elapsed)
      bob.style.left = x * 100 + '%'
    },
    reel() {
      // Don’t turn a double tap into an immediate miss on the following cast.
      const { caught, streak, story } = line.catchAt(x)
      if (!caught && elapsed < 180) return
      if (caught) {
        game.p.fish++
        game.awardCommunity(16)
        if (story) logLine('见闻', story)
        onCatch()
      }
      get('catchText').textContent = story
        ? '月鳞鱼衔来一片桃花。已记入旅途见闻。'
        : caught
          ? '钓起一尾月鳞鱼，社区经验 +16。'
          : line.upstream
            ? '逆流退了。连钓三尾，等下一阵潮水。'
            : '鱼溜走了。看准绿区，再试一竿。'
      cast(streak)
    },
  }
}
