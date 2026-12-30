import { $, popup } from './ui.js'
import { reunited } from './chronicle.js'

// The picture only reveals what was in the player's letters. In particular,
// the boatman's count alone never identifies the child.
export function ferryStory(p) {
  const home = reunited(p)
  const knows = p.letters.includes('lake')
  const now = home
    ? '「姐，你听！」两双靴子踩在木板上，一长，两短。'
    : knows
      ? '小满把那封信折回小船的样子，船头朝着北岸。'
      : '小满把捞回的半截背带，系在了渡口的木桩上。'
  const then = knows
    ? '岸上的姐姐越来越小。阿苇抱紧了她的邮包。'
    : p.letters.includes('shore')
      ? '船娘又数了一遍。四十件蓑衣，四十一张船票。'
      : '「再靠过来些！」小满踮起脚，水已经漫过了栈桥。'
  return { home, knows, now, then }
}

export function ferryPage(p, back) {
  const story = ferryStory(p)
  popup(
    '铃渡村　·　渡口旧影', 'bell',
    `<div class="ferry-scene">${illustration(story)}<span class="era-label"></span></div>
     <div class="ferry-row"><div class="ferry-words"><div role="status"></div>
     <small>按住看另一刻，轻点切换</small></div>
     <button type="button" class="primary" data-era aria-label="回看洪水那夜"></button>
     <button type="button" class="small" data-inbox>回到驿信</button></div>`,
    'wide ferry-panel',
  )
  const panel = $('popup').querySelector('.ferry-panel')
  const button = panel.querySelector('[data-era]')
  panel.querySelector('[data-inbox]').onclick = back
  let past = false, press = null
  function display(was) {
    panel.classList.toggle('rainy', was)
    panel.querySelector('.era-label').textContent = was ? '洪水那夜' : '今日渡口'
    panel.querySelector('[role="status"]').textContent = was ? story.then : story.now
    button.setAttribute('aria-pressed', String(was))
    button.textContent = was ? '回到今日' : '摇铃回望'
  }
  display(false)
  button.oncontextmenu = (e) => e.preventDefault()
  button.onpointerdown = (e) => {
    if (press || !e.isPrimary || e.button !== 0) return
    button.setPointerCapture(e.pointerId)
    press = { id: e.pointerId, time: e.timeStamp }
    display(!past)
  }
  button.onpointerup = button.onpointercancel = button.onlostpointercapture = (e) => {
    if (e.pointerId !== press?.id) return
    const box = button.getBoundingClientRect()
    if (e.type === 'pointerup' && e.timeStamp - press.time < 360 &&
        e.clientX >= box.left && e.clientX < box.right && e.clientY >= box.top && e.clientY < box.bottom)
      past = !past
    press = null
    display(past)
  }
  button.onclick = (e) => {
    if (e.detail === 0 && !press) {
      past = !past
      display(past)
    }
  }
}

// Both eras share the same camera and landmarks. Small ripples and distant
// trees are laid out deterministically, independently of the adventure RNG.
const repeat = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('')
function illustration({ knows, home }) {
  const willow = (i) => {
    const height = 32 + (i * 41) % 107, lean = (i * 7) % 30 - 28
    const leaves = repeat(Math.floor(height / 13), j => {
      const side = j % 2 ? 1 : -1
      return `<path d="M0 ${j * 13}q${side * 11} 6 ${side * 2} 20q${side * 2} -8 ${-side * 2} -20"/>`
    })
    return `<g transform="translate(${774 + i * 9} 50) skewX(${lean})" fill="${i % 3 === 0 ? '#254745' : '#143535'}">
      <path d="M0 0v${height}" stroke="#193b3a" stroke-width="1.4"/>${leaves}</g>`
  }
  const lantern = (x, y, size) => `<use href="#paperLight" transform="translate(${x} ${y}) scale(${size})"/>`
  const trees = (x, y, count, step) => repeat(count, i =>
    `<use href="#pine" transform="translate(${x + step*i} ${y + i%3}) scale(${.25 + ((i*13)%15)/32})"/>`)
  return `<svg viewBox="0 0 960 320" role="img" aria-label="渡口的栈桥、檐铃和一艘挂着灯笼的木船" preserveAspectRatio="xMidYMid slice">
  <defs>
    <linearGradient id="ferrySky" x2="0" y2="1">
      <stop stop-color="var(--zenith)"/><stop offset=".66" stop-color="var(--haze)"/><stop offset="1" stop-color="var(--sunset)"/>
    </linearGradient>
    <linearGradient id="ferryWater" x2="0" y2="1">
      <stop stop-color="var(--sunset)"/><stop offset=".28" stop-color="var(--shore)"/><stop offset="1" stop-color="var(--deep)"/>
    </linearGradient>
    <linearGradient id="hull" x2="0" y2="1">
      <stop stop-color="#b25e3b"/><stop offset=".32" stop-color="#663a33"/><stop offset="1" stop-color="#172e37"/>
    </linearGradient>
    <linearGradient id="tiles" x2="0" y2="1">
      <stop stop-color="#c28755"/><stop offset=".38" stop-color="#8e5340"/><stop offset="1" stop-color="#432d31"/>
    </linearGradient>
    <radialGradient id="paperGlow">
      <stop stop-color="#fffacc" stop-opacity=".97"/><stop offset=".32" stop-color="#ffaf45" stop-opacity=".48"/>
      <stop offset="1" stop-color="#ff8839" stop-opacity="0"/>
    </radialGradient>
    <g id="pine">
      <path d="M0 -65L-14 -32L-6 -35L-22 -15L-10 -19L-30 1H30L9 -20L21 -16L5 -35L13 -31Z"/>
    </g>
    <g id="paperLight">
      <path stroke="#2a2530" stroke-width="2" d="M0 -33V0"/>
      <circle r="51" fill="url(#paperGlow)"/>
      <ellipse rx="13" ry="16" fill="#da4229"/>
      <ellipse rx="8" ry="15" fill="#ffab47"/><ellipse rx="4" ry="14" fill="#ffec98"/>
      <path stroke="#532934" stroke-width="4" d="M-7 -15H7M-7 15H7"/>
      <path stroke="#da4929" stroke-width="3" d="M0 17L-2 29"/>
    </g>
    <g id="house">
      <path d="M-31 0V-29H30V0Z" fill="var(--shore)"/>
      <path d="M-46 -33Q-23 -27 -2 -51Q20 -30 46 -33L31 -24H-31Z" fill="var(--ridge)"/>
      <path d="M-22 -16H-9M-7 -16H4M12 -16H24" stroke="#ffe49c" stroke-width="8"/>
    </g>
    <g id="child">
      <path fill="#2a2332" d="M-8 0L-9 -24H7L8 -1H1L0 -13L-2 0Z"/>
      <path fill="#579893" d="M-16 -16Q-11 -26 -13 -36Q-3 -49 9 -38L16 -17Q-3 -12 -16 -16Z"/>
      <ellipse cy="-47" rx="14" ry="14" fill="#f2ad7a"/>
      <path fill="#282435" d="M-14 -46Q-18 -65 5 -62Q19 -59 16 -45L12 -37L3 -42L-7 -55Z"/>
      <circle cx="-9" cy="-47" r="1.6" fill="#282435"/>
      <path fill="#a6362e" stroke="#ffaf58" stroke-width="1.5" d="M-15 -33L4 -34L5 -19L-14 -18Z"/>
      <path fill="none" stroke="#ffcf73" stroke-width="1.6" d="M-14 -31L-5 -26L4 -31"/>
    </g>
    <pattern id="squall" width="64" height="57" patternUnits="userSpaceOnUse">
      <path stroke="#c8f6fa" opacity=".45" d="M9 0L2 17M40 25L30 50M59 9L54 22M14 41L11 50"/>
    </pattern>
  </defs>
  <rect width="960" height="184" fill="url(#ferrySky)"/>
  <g class="today">
    <circle cx="605" cy="94" r="127" fill="url(#paperGlow)"/>
    <circle cx="605" cy="94" r="41" fill="#ffefbb"/>
    <path fill="#fff2c9" opacity=".48" d="M264 48Q330 41 366 43T512 52H298ZM516 72Q564 66 591 71L673 77H539ZM692 34Q745 24 844 42H730Z"/>
    <path d="M428 57Q437 54 440 61Q444 53 456 52M472 36Q479 35 482 40Q485 34 493 34M395 66Q403 64 407 70Q409 64 416 64" fill="none" stroke="#694d48" stroke-width="2.4" stroke-linecap="round"/>
  </g>
  <g class="yesterday">
    <circle cx="605" cy="74" r="36" fill="#d3f9ff" opacity=".48"/>
    <path d="M270 75L389 41L519 18L678 44L733 39L923 65Q697 62 586 51L456 58Z" fill="#1d3454" opacity=".76"/>
    <path d="M452 71L569 57L618 70L710 72L785 89L622 85Z" fill="#475b77"/>
  </g>
  <path fill="var(--far)" d="M0 61L125 83L213 31L270 78L303 61L342 110L406 75L452 101L478 86L571 129L706 55L741 69L791 23L898 98L960 67V190H0Z"/>
  <path fill="var(--sunset)" opacity=".4" d="M188 59L213 31L270 78L223 53L229 68L214 54ZM690 73L706 55L741 69L720 67ZM756 66L791 23L856 69L801 45L805 56L782 46Z"/>
  <path fill="var(--middle)" d="M0 78Q190 49 297 129L420 97L521 143L592 134L657 138L734 90L817 135L927 84L960 103V208H0Z"/>
  <path d="M0 149Q244 117 445 142T771 122H960V210H0Z" fill="var(--haze)" opacity=".45"/>
  <g fill="var(--ridge)">
    <path d="M0 83Q109 90 256 152Q308 148 382 178H0ZM679 178Q806 126 878 122L960 91V178Z"/>
    ${trees(157,154,18,12)}${trees(717,168,19,11)}
    <use href="#house" transform="translate(404 172) scale(.61)"/>
    <use href="#house" transform="translate(447 169) scale(.46)"/>
    <use href="#house" transform="translate(786 155) scale(.74)"/>
    <use href="#house" transform="translate(732 162) scale(.51)"/>
  </g>
  <g fill="#fff3bd" opacity=".34">
    <path d="M266 139L342 141L407 146L478 142L542 151H327Z"/>
    <path d="M562 126L701 114L746 118L770 113L842 123Z"/>
  </g>
  <path fill="var(--shore)" d="M0 154L248 148L436 169L529 181L749 159L960 141V211H0Z"/>
  <rect y="175" width="960" height="145" fill="url(#ferryWater)"/>
  <g class="reflections">
    ${repeat(80, i => `<path d="M${((137*i)%953)-24} ${180+((i*31)%140)}h${12+(i*23)%99}" stroke="var(--sunset)" opacity=".${1+i%3}" stroke-width="${1+i%3}"/>`)}
    ${repeat(34, i => `<ellipse cx="${582+i*17%61}" cy="${176+i*4}" rx="${64-i*19%53}" ry="1.75" fill="var(--glimmer)" opacity=".66"/>`)}
  </g>
  <g class="ferry-craft">
    <ellipse cx="623" cy="264" rx="191" ry="11" fill="#132834" opacity=".54"/>
    <path d="M475 275Q604 289 778 272M519 281L696 285M711 292L760 289" stroke="#212738" opacity=".36" stroke-width="4"/>
    <path stroke="#381e2a" stroke-width="5" d="M701 181L847 278M481 194L513 245M727 246V150L762 142" fill="none"/>
    ${lantern(756,173,.84)}
    <rect x="566" y="187" width="134" height="54" fill="#402837"/>
    <path d="M542 234V191Q556 158 586 165L704 176V226Z" fill="#592f30"/>
    <path fill="url(#tiles)" stroke="#552e2b" stroke-width="2" d="M545 203Q549 165 566 165L684 164Q701 161 717 201Z"/>
    ${repeat(12, i => `<path d="M${540+i*14} 202Q${548+i*12} 171 ${566+i*10} 165" stroke="#f3b56e" stroke-width="2" opacity=".62" fill="none"/>`)}
    <path stroke="#ffa04d" stroke-width="20" d="M565 217H657M670 217H689"/>
    <path stroke="#ffdf87" stroke-width="12" d="M565 217H657M670 217H689"/>
    ${repeat(7, i => `<path d="M${566+i*15} 204v29" stroke="#63302a" stroke-width="4"/>`)}
    <path d="M532 200H716L727 196L721 205H540Z" fill="#432931"/>
    ${lantern(543,205,.7)}
    ${knows ? '<use class="yesterday" href="#child" transform="translate(511 241) scale(.88)"/>' : ''}
    <path d="M421 210Q541 258 807 214L773 251Q645 285 475 249Q439 233 421 210Z" fill="url(#hull)"/>
    <path d="M424 210Q570 262 807 214" stroke="#281f2d" stroke-width="9" fill="none"/>
    <path d="M424 207Q570 256 807 211" stroke="#e4ae73" stroke-width="4" fill="none"/>
    <path d="M465 239Q643 274 786 236" fill="none" stroke="#c67d4e" stroke-width="3"/>
    <path d="M435 217Q443 232 473 240L467 224Z" fill="#bc4430"/>
    <path d="M740 234L785 226L777 237L739 247Z" fill="#bb4831"/>
  </g>
  <path class="today" d="M435 214Q392 234 364 212" fill="none" stroke="#533838" stroke-width="3"/>
  <path d="M0 320V241L388 240L474 266L91 320Z" fill="#9b6346"/>
  <path d="M0 320L474 266V280L211 320Z" fill="#302532"/>
  <path d="M0 315L474 266" stroke="#e7aa6e" stroke-width="3"/>
  ${repeat(8, i => `<path d="M${i*52} 241L${80+i*56} ${306-i*6}" stroke="#5c3932" stroke-width="4"/>`)}
  <g fill="#413036"><path d="M281 300L297 294V320H281ZM424 286L436 284V316H424Z"/>
    ${[128,237,375].map(x=>`<rect x="${x}" y="204" width="17" height="44"/><ellipse cx="${x+8}" cy="204" rx="9" ry="4" fill="#bf8558"/>`).join('')}
    <path d="M0 212Q57 245 132 216Q182 242 247 217Q314 243 380 216" stroke="#583735" stroke-width="5" fill="none"/>
  </g>
  <g transform="translate(306 263)">
    <ellipse rx="41" ry="6" opacity=".27"/>
    <path fill="#241f33" d="M-12 0L-15 -38H9L19 -3L24 0H9L0 -18L-2 0Z"/>
    <path fill="#355568" d="M-26 -15Q-17 -37 -16 -57Q-6 -68 10 -58L22 -21Q-2 -12 -26 -15Z"/>
    <path fill="#53a59b" d="M-31 -31L-17 -57Q-4 -65 11 -58L32 -43L23 -35L11 -38L19 -24Q-7 -16 -17 -26L-14 -40L-20 -25Z"/>
    <path fill="#f6b477" d="M-15 -65Q-23 -93 2 -93Q17 -93 19 -70L14 -61L0 -56Z"/>
    <path d="M-9 -80Q-10 -63 -17 -56Q-27 -34 -42 -47Q-29 -49 -27 -64Q-25 -99 1 -97Q17 -97 20 -74L6 -84Q2 -75 -9 -71Z" fill="#282036"/>
    <circle cx="-15" cy="-95" r="11" fill="#282036"/><circle cx="11" cy="-72" r="2" fill="#372938"/>
    <path d="M-26 -90L-6 -94M-15 -59L13 -61" stroke="#e44e34" stroke-width="5"/>
    <path d="M0 -60Q-22 -61 -43 -53T-100 -61Q-79 -39 -54 -42L-46 -37L-42 -45L-11 -54Z" fill="#d04b34"/>
    <path fill="#f1a24e" d="M-21 -53L3 -36L-4 -36L-24 -50Z"/><path fill="#316460" d="M-20 -24L17 -31L19 -23L-17 -20Z"/>
    <circle cx="32" cy="-42" r="4" fill="#ffc287"/>
  </g>
  <g class="today">
    ${home ? '<use href="#child" transform="translate(355 260)"/>' :
      knows ? '<path fill="#fff2cc" d="M350 243L365 247L377 236L381 246L392 244L384 254H363Z"/><path fill="#c78257" d="M377 236L376 249L365 247Z"/>' :
      '<path d="M373 213Q394 219 397 211L403 232L407 221L418 251" fill="none" stroke="#cf4b34" stroke-width="5"/>'}
  </g>
  <g class="yesterday">
    <path fill="#75c2c4" opacity=".54" d="M0 254Q70 266 132 252Q223 269 299 250L443 251L500 264L420 276L202 287L56 318H0Z"/>
    <path fill="none" stroke="#baf3dd" stroke-width="2" d="M0 254Q70 266 132 252Q223 269 299 250L443 251L500 264M322 271L459 268"/>
  </g>
  <g fill="#162d34">
    <path d="M0 0H194L122 52L90 145Q65 237 112 320H0Z"/>
    <path d="M0 0H362Q319 53 214 47L166 61L56 81Z"/>
    <path d="M960 0H850L901 47L922 128L889 233L936 320H960ZM926 0L862 46L769 52L834 56L806 81L902 52Z"/>
  </g>
  ${repeat(19, willow)}
  <g transform="translate(217 47)" class="ferry-chime">
    <path stroke="#332234" stroke-width="3.5" d="M0 -8V66"/>
    <path fill="#e4a956" d="M-22 57Q-14 54 -14 40Q0 17 14 40Q14 54 22 57Q3 64 -22 57Z"/>
    <path stroke="#7b422c" stroke-width="3" fill="none" d="M-17 50Q0 54 17 50"/>
    <circle cy="42" r="2.4" fill="#76462b"/><circle cy="62" r="5" fill="#884630"/>
    <path fill="#bd3828" d="M0 63L5 68Q3 89 -26 105L-22 95L-33 97Q-4 84 0 63"/>
  </g>
  ${lantern(114,113,1.6)}
  <g class="yesterday"><rect class="ferry-rain" x="-50" y="-60" width="1060" height="440" fill="url(#squall)"/></g>
  <path d="M0 319Q197 291 260 320M731 320Q878 292 960 250V320" fill="#192f33"/>
  ${repeat(50,i=>`<path fill="#1a3a3b" d="M${769+(i*17)%193} 320q${(i*29)%50-30} -45 ${(i*23)%84-42} ${-(i*41)%78-8}l${-(i*23)%84+54} ${(i*41)%78+8}Z"/>`)}
  </svg>`
}
