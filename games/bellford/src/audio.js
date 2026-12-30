// Original score. Bars share a D major / B minor palette, so crossing a
// boundary changes the arrangement without cutting off the previous chord.
const chords = {
  D: [38, 57, 62, 66, 76],
  Bm: [35, 54, 59, 62, 69],
  G: [43, 55, 59, 62, 69],
  A: [45, 57, 62, 64, 69],
  Em: [40, 55, 59, 64, 74],
  Fm: [42, 54, 57, 61, 69],
}
const arrangements = {
  // BPM, chord sequence, melodic variation, wind level
  village: [76, 'D A Bm G D Em G A', 0, 0.004],
  field: [92, 'G D A Bm G D Em A', 2, 0.008],
  woods: [73, 'Bm G D A Em Bm G A', 4, 0.009],
  mine: [65, 'Em Bm G Fm', 6, 0.005],
  vale: [84, 'G D A D Em Bm A D', 0, 0.011],
  shore: [83, 'D A Em G D Bm G A', 2, 0.014],
  lake: [64, 'Bm G D A Em Bm G A', 6, 0.016],
  ridge: [68, 'Bm Em G A', 2, 0.012],
  boss: [112, 'Bm G Em Fm Bm G A Fm', 4, 0.003],
}
// Notes enter on eighths. Short gaps let the strings answer the flute.
const phrases = [
  [
    [0, 69, 2.7],
    [3, 71, 0.8],
    [4, 74, 3.3],
  ],
  [
    [1, 76, 1.4],
    [3, 74, 1],
    [4, 69, 2.3],
  ],
  [
    [0, 66, 1.3],
    [2, 69, 2],
    [5, 71, 3.4],
  ],
  [
    [2, 62, 1.7],
    [4, 66, 2.8],
  ],
  [
    [1, 74, 1.5],
    [3, 76, 0.9],
    [4, 78, 2.2],
    [7, 76, 0.8],
  ],
  [
    [0, 74, 2.6],
    [3, 71, 1.6],
    [6, 69, 1.2],
  ],
  [
    [0, 66, 2],
    [2, 64, 1],
    [3, 62, 3.4],
  ],
  [
    [1, 64, 1.3],
    [3, 69, 3.2],
  ],
]
const frequency = (note) => 440 * 2 ** ((note - 69) / 12)
const arpeggios = [
  [1, 2, 3, 2, 4, 3, 2, 3],
  [1, 3, 2, 4, 3, 1, 2, 3],
]
const chimes = {
  level: [62, 66, 69, 74, 78],
  loot: [81, 86],
  open: [69, 74],
  buy: [78, 81, 90],
  save: [74, 69, 78],
  talk: [64, 69],
  death: [62, 57, 54, 47],
  win: [62, 69, 71, 74, 76, 78, 81, 86],
}

export function createAudio() {
  let ctx, master, echo, music, air, noise, wind, pluck, flute
  let muted = false,
    location = 'village',
    score = location
  let bar = 0,
    step = 0,
    nextNote = 0,
    timer
  const lastSound = new Map()

  // Time-domain envelopes decay to near silence before oscillators stop.
  function tone(hz, t, duration, volume, timbre, bus, attack = 0.008, end = hz) {
    const osc = ctx.createOscillator()
    const env = ctx.createGain()
    if (typeof timbre === 'string') osc.type = timbre
    else osc.setPeriodicWave(timbre)
    osc.frequency.setValueAtTime(hz, t)
    if (end !== hz) osc.frequency.exponentialRampToValueAtTime(end, t + duration)
    env.gain.setValueAtTime(0, t)
    env.gain.linearRampToValueAtTime(volume, t + attack)
    env.gain.exponentialRampToValueAtTime(0.00004, t + duration)
    osc.connect(env).connect(bus)
    osc.start(t)
    osc.stop(t + duration + 0.01)
  }

  function rush(t, duration, center, volume) {
    const src = ctx.createBufferSource()
    src.buffer = noise
    const band = ctx.createBiquadFilter()
    band.type = 'bandpass'
    band.frequency.value = center
    band.Q.value = 0.85
    const env = ctx.createGain()
    env.gain.setValueAtTime(0, t)
    env.gain.linearRampToValueAtTime(volume, t + 0.018)
    env.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    src.connect(band).connect(env).connect(master)
    src.start(t, Math.random())
    src.stop(t + duration + 0.01)
  }

  function playStep() {
    if (!step || location === 'boss') score = location
    const [bpm, progression, variation, breeze] = arrangements[score]
    const eighth = 30 / bpm
    const strings = progression.split(' ')
    const chord = chords[strings[bar % strings.length]]
    const battle = score === 'boss'
    const quiet = score === 'mine' || score === 'ridge'
    const t = nextNote
    if (step === 0) {
      air.gain.setTargetAtTime(breeze, t, 0.6)
      tone(frequency(chord[0]), t, eighth * 10, 0.108, 'triangle', music, 0.14)
      for (const n of chord.slice(1, 4)) {
        tone(frequency(n), t, eighth * 12, 0.03, 'sine', music, 0.42)
      }
    }
    const pattern = arpeggios[Math.floor(bar / 2) % 2]
    if (battle || step === 0 || step === 4 || (!quiet && [3, 6].includes(step))) {
      const n = chord[pattern[step]]
      tone(frequency(n), t + 0.009, quiet ? 2.8 : 1.38, 0.064, pluck, music)
    }
    if (battle) {
      if (step % 2 === 0 || step === 7) {
        tone(139, t, 0.3, step % 4 ? 0.08 : 0.18, 'sine', music, 0.004, 46)
        rush(t, 0.16, 420, 0.08)
      }
    } else if (bar % 8 < (quiet ? 2 : 6)) {
      const [on, pitch, sustain] = phrases[(bar + variation) % 8].find((note) => note[0] === step) || []
      if (on !== undefined) {
        const hz = frequency(pitch - (quiet || bar % 16 > 7 ? 12 : 0))
        const length = sustain * eighth
        tone(hz * 0.997, t, length + 0.35, 0.078, flute, music, 0.083, hz * 1.003)
        tone(hz * 1.004, t, length + 0.4, 0.029, 'sine', music, 0.14, hz * 0.996)
      }
    } else if (step === 5 && !quiet && bar % 2 === 1) {
      // A pair of distant bird calls between phrases.
      tone(1460, t, 0.22, 0.013, 'sine', music, 0.07, 2080)
      tone(1890, t + 0.26, 0.28, 0.009, 'sine', music, 0.05, 1290)
    }
    nextNote += eighth
    step = (step + 1) % 8
    if (!step) bar++
  }

  function sequence() {
    if (nextNote < ctx.currentTime) nextNote = ctx.currentTime + 0.025
    while (nextNote < ctx.currentTime + 0.17) playStep()
  }

  function activate() {
    if (!ctx) return
    clearInterval(timer)
    const silent = muted || document.hidden
    master.gain.setTargetAtTime(silent ? 0 : 0.69, ctx.currentTime, 0.035)
    if (silent) {
      ctx.suspend().catch(() => {})
    } else {
      ctx.resume().catch(() => {})
      sequence()
      timer = setInterval(sequence, 90)
    }
  }

  function start() {
    if (ctx) {
      if (ctx.state !== 'running') activate()
      return
    }
    if (!window.AudioContext) return
    try {
      ctx = new AudioContext()
    } catch {
      return // Some browsers disable all audio contexts.
    }
    master = ctx.createGain()
    master.gain.value = 0
    const compressor = ctx.createDynamicsCompressor()
    compressor.threshold.value = -11
    compressor.ratio.value = 4
    master.connect(compressor).connect(ctx.destination)
    music = ctx.createGain()
    music.gain.value = 0.55
    music.connect(master)
    echo = ctx.createDelay()
    echo.delayTime.value = 0.285
    const feedback = ctx.createGain()
    feedback.gain.value = 0.24
    music.connect(echo).connect(feedback)
    feedback.connect(echo)
    feedback.connect(master)
    const wave = (values) => ctx.createPeriodicWave(new Float32Array(values.length), Float32Array.from(values))
    pluck = wave([0, 1, 0.34, 0.2, 0.09, 0.08, 0.04])
    flute = wave([0, 1, 0.115, 0.078, 0.013])
    noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    wind = ctx.createBufferSource()
    wind.buffer = noise
    wind.loop = true
    const low = ctx.createBiquadFilter()
    low.frequency.value = 680
    air = ctx.createGain()
    air.gain.value = 0
    wind.connect(low).connect(air).connect(master)
    wind.start()
    document.addEventListener('visibilitychange', activate)
    activate()
  }

  function sfx(name) {
    if (!ctx || muted || document.hidden) return
    const t = ctx.currentTime + 0.003
    if (t - (lastSound.get(name) ?? -1) < 0.07) return
    lastSound.set(name, t)
    if (Object.hasOwn(chimes, name)) {
      const slow = name === 'death' || name === 'win'
      const cadence = slow ? 0.18 : name === 'level' ? 0.108 : 0.064
      chimes[name].forEach((note, i) => {
        const hz = frequency(note)
        const at = t + i * cadence
        tone(hz, at, slow ? 2.3 : 0.68, 0.095, pluck, master)
        tone(hz * 2.006, at, 0.37, 0.036, 'sine', master)
      })
    } else if (name === 'bolt') {
      tone(720, t, 0.2, 0.054, 'sine', master, 0.008, 390)
      rush(t, 0.16, 1850, 0.063)
    } else if (name === 'bloom') {
      tone(140, t, 0.51, 0.15, 'sine', master, 0.02, 62)
      ;[587, 880, 1175].forEach((hz, i) => tone(hz, t + i * 0.04, 0.83, 0.071, 'sine', master))
      rush(t, 0.49, 950, 0.16)
    } else if (name === 'dash') {
      rush(t, 0.26, 2700, 0.12)
      tone(330, t, 0.22, 0.05, 'sine', master, 0.07, 510)
    } else if (name === 'hit' || name === 'hurt') {
      const hurt = name === 'hurt'
      tone(hurt ? 185 : 310, t, hurt ? 0.34 : 0.15, hurt ? 0.18 : 0.117, 'triangle', master, 0.004, 59)
      rush(t, hurt ? 0.29 : 0.115, hurt ? 615 : 1900, 0.17)
    } else if (name === 'warn') {
      tone(244, t, 0.29, 0.095, 'triangle', master, 0.028, 291)
      tone(244, t + 0.18, 0.29, 0.095, 'triangle', master, 0.028, 291)
    }
  }

  return {
    start,
    sfx,
    setMuted(value) {
      if (muted === !!value) return
      muted = !!value
      activate()
    },
    zone(name) {
      if (Object.hasOwn(arrangements, name)) location = name
    },
  }
}
