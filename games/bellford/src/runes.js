// Free-standing, unframed marks for the dark skill bar. No SVG IDs, so the
// same skill can appear in the HUD, journal and profession screen together.
const ink = '#183439',
  light = '#fffcec',
  gold = '#ffd479',
  main = 'currentColor'
const fill = (path, color = main, alpha = 1) => `<path fill="${color}" fill-opacity="${alpha}" d="${path}"/>`
const line = (path, color = main, width = 2) =>
  `<path fill="none" stroke="${color}" stroke-width="${width}" d="${path}"/>`
const circle = (x, y, r, color = main) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`
const ring = (r, color = main, width = 1.8) =>
  `<circle cx="18" cy="18" r="${r}" fill="none" stroke="${color}" stroke-width="${width}"/>`
const star = (x, y, s, color = light) =>
  `<g transform="translate(${x} ${y}) scale(${s / 5})">${fill('M0-5Q.6-1 4.6 0Q.6 1 0 5Q-.6 1-4.6 0Q-.6-1 0-5Z', color)}</g>`
const radial = (count, mark) =>
  Array.from(
    { length: count },
    (_, i) => `<g transform="rotate(${(i * 360) / count} 18 18)">${mark}</g>`,
  ).join('')

const runes = {
  slash: [
    fill('M2 31Q19 27 33 3Q24 30 2 31'),
    fill('M3 25Q13 23 25 7Q17 24 3 25', main, 0.68),
    fill('M4 31Q24 28 33 3Q23 25 4 31', light),
    star(13, 12, 6, gold),
    star(28, 25, 4),
  ],
  guard: [
    fill('M18 2Q22 6 31 7Q31 26 18 34Q5 26 5 7Q14 6 18 2'),
    fill('M18 6L27 10Q26 22 18 29Z', ink, 0.72),
    line('M18 5Q22 8 28 9Q27 23 18 30Q9 23 8 9Q14 8 18 5', light, 1.45),
    fill('M18 10L24 17L18 24L12 17Z', gold),
    fill('M18 10V24L12 17Z', light),
  ],
  swirl: [
    radial(3, fill('M5 17C4 7 18 -1 24 9Q15 5 11 16L12 12Q7 13 5 17Z') + line('M7 12Q12 4 21 7', light, 1.5)),
    star(18, 18, 6, gold),
  ],
  arrow: [
    fill('M4 29L9 19L11 24L17 26Z', gold),
    fill('M7 30L16 16L13 9L33 3L26 23L21 20Z'),
    fill('M8 29L33 3L16 16Z', light),
    line('M4 19L8 11M18 32L26 28', gold, 1.6),
    star(7, 7, 4),
  ],
  rain: [
    fill('M5 12Q4 7 10 7Q16-2 23 6Q29 4 32 11Q30 14 26 14L6 14Z', main, 0.7),
    line('M5 11Q6 7 10 8Q16-1 23 7Q29 5 31 11', light, 1.6),
    fill('M13 16L4 30L7 18ZM22 16L12 34L16 19ZM31 16L21 30L25 19Z'),
    star(27, 26, 4, gold),
    star(10, 17, 3),
  ],
  pulse: [
    ring(15, main, 1.45),
    ring(10.5, main, 2.9),
    radial(4, fill('M18 1L21 5L18 9L15 5Z', gold)),
    star(18, 18, 8),
  ],
  beam: [
    fill('M2 27L26 8L30 12L7 34Z', main, 0.65),
    fill('M4 33L24 7L30 12Z'),
    line('M6 31L26 10', light, 2.8),
    line('M3 20L13 11M19 32L28 22', main, 2),
    star(26, 10, 9, gold),
    star(26, 10, 5),
  ],
  frost: [
    radial(6, line('M18 3V18M13 6L18 11L23 6', main, 2.5) + circle(18, 3, 1.4, light)),
    fill('M18 11L24 15V21L18 25L12 21V15Z', light),
    fill('M18 14L21.5 18L18 22L14.5 18Z', main),
  ],
  fire: [
    fill('M8 10Q9 15 13 15Q18 11 15 2Q27 6 25 16Q29 15 29 11C37 25 26 34 18 34C6 34 0 21 8 10Z'),
    fill('M11 17Q11 23 15 22Q21 18 20 10Q30 23 20 32Q10 31 11 17Z', gold),
    fill('M16 31Q13 27 20 21Q23 30 16 31', light),
    star(29, 6, 3),
  ],
  storm: [
    fill('M16 2H30L20 14H31L8 34L14 21H5Z'),
    fill('M24 3L14 17H24L10 31L17 20H10Z', light),
    line('M5 11L9 5M25 30L31 24', gold, 1.8),
  ],
  poison: [
    fill('M18 2C17 7 5 14 5 22A13 12 0 0 0 31 22C31 13 21 8 18 2'),
    line('M9 21Q10 16 15 12', light, 1.9),
    fill('M11 21Q11 15 18 15Q25 15 25 21Q25 25 22 26V29H14V26Q11 25 11 21Z', ink),
    circle(15, 22, 2, main),
    circle(21, 22, 2, main),
    circle(28, 8, 3, gold),
    circle(8, 9, 2),
  ],
  heal: [
    fill('M14 4H22V12H30V20H22V28H14V20H6V12H14Z'),
    line('M18 8V24M10 16H26', light, 2.5),
    fill('M16 33Q6 34 2 21C11 24 8 27 16 33M20 33Q30 34 34 21C25 24 28 27 20 33', gold),
  ],
  trap: [
    radial(4, fill('M6 2L16 8L11 11L8 16ZM10 10L15 13L18 18L13 15Z')),
    ring(8, gold, 1.55),
    line('M9 9L27 27M9 27L27 9', main, 2.2),
    star(18, 18, 6),
  ],
  card: [
    fill('M2 12L15 5L23 26L9 33Z', main, 0.61),
    fill('M9 6L24 3L27 26L13 29Z', gold),
    fill('M17 4L35 10L27 34L9 27Z', ink),
    fill('M18 6L33 11L26 32L11 26Z'),
    fill('M24 11L27 20L19 26L16 17Z', light),
    fill('M24 11L19 26L16 17Z', gold),
  ],
  grid: [
    fill('M4 4H32V32H4Z', main, 0.32),
    line('M4 4H32V32H4ZM4 13H32M4 23H32M13 4V32M23 4V32', main, 1.8),
    circle(13, 13, 5.5, ink),
    circle(13, 13, 4.4, light),
    circle(23, 23, 5.4, gold),
    circle(23, 23, 4.2, ink),
    circle(22, 22, 1.25, light),
  ],
  craft: [
    radial(8, fill('M15 2H21L22 9H14Z')),
    circle(18, 18, 12.4),
    ring(9.6, light, 1.4),
    circle(18, 18, 7.7, ink),
    fill('M18 12L23 18L18 24L13 18Z', gold),
    fill('M18 12V24L13 18Z', light),
  ],
  level: [
    fill('M4 16L18 3L32 16L22 14V25L18 22L14 25V14Z'),
    fill('M18 4L8 14L18 10L28 14Z', light),
    fill('M6 29L18 23L30 29V34L18 28L6 34Z', gold),
    star(6, 21, 4),
    star(30, 21, 4),
  ],
}

export function rune(style, color, size = 36) {
  const glyph = Object.hasOwn(runes, style) ? runes[style] : runes.pulse
  const tint = /^#[a-f0-9]{6}$/i.test(color) ? color : gold
  const extent = Number.isFinite(size) && size > 0 ? size : 36
  return `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" width="${extent}" height="${extent}" viewBox="0 0 36 36" color="${tint}" stroke-linecap="round" stroke-linejoin="round">${glyph.join('')}</svg>`
}
