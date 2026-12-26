import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
const $ = (s, el = document) => el.querySelector(s)
const $$ = (s, el = document) => [...el.querySelectorAll(s)]

export function setupDemos(still) {
  /* polish slider: a face that cheers up */
  const slider = $('.art--smile input'), mouth = $('.art--smile path')
  const smile = () => { const v = slider.value / 100; mouth.setAttribute('d', `M${32 - v * 4} ${70 - v * 6}Q50 ${60 + v * 32} ${68 + v * 4} ${70 - v * 6}`) }
  slider.addEventListener('input', smile)
  smile()

  /* phone */
  const phone = $('.phone'), moods = [['Calm', '#cfe3ff'], ['Loud', '#ffd0e2'], ['Sunny', '#ffe49a'], ['Fresh', '#d3f0a6'], ['Cosy', '#ffd2b3'], ['Dreamy', '#dccfff']]
  $('[data-moods]').innerHTML = moods.map(([n, c]) => `<button type="button" aria-pressed="false" style="--c:${c}">${n}</button>`).join('')
  const count = () => { const n = $$('.phone_grid [aria-pressed="true"]').length; $('[data-saved]').textContent = n; phone.classList.toggle('is-none', !n) }
  $$('.phone_grid button').forEach((b) => b.addEventListener('click', () => { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); count() }))
  const phoneTabs = $$('.phone_tabs button')
  phoneTabs.forEach((b, i) => b.addEventListener('click', () => { phone.classList.toggle('is-saved', i === 1); phoneTabs.forEach((t, j) => t.setAttribute('aria-pressed', i === j)) }))
  count()

  /* design, code, live: plays by itself until someone picks a tab */
  const mini = $('.mini'), tabs = $$('.tabs button'), titles = ['card — design', 'ChaiCard.jsx', 'priyansu.local']
  let view = 0, picked = still
  const show = (v) => { view = v; mini.dataset.v = v; $('[data-mini-title]').textContent = titles[v]; tabs.forEach((t, i) => { t.classList.toggle('is-on', i === v); t.setAttribute('aria-pressed', i === v) }) }
  tabs.forEach((t, i) => t.addEventListener('click', () => { picked = true; show(i) }))
  show(0)
  let timer
  ScrollTrigger.create({ trigger: mini, start: 'top 80%', end: 'bottom top', onToggle: (s) => { clearInterval(timer); if (s.isActive) timer = setInterval(() => { if (!picked) show((view + 1) % 3) }, 2600) } })
  let cups = 0
  $('[data-chai]').addEventListener('click', () => { picked = true; cups++; $('[data-cups]').textContent = cups > 7 ? 'okay, maybe water now' : `${cups} cup${cups > 1 ? 's' : ''}`; if (!still) gsap.fromTo('.chai svg', { rotation: -10 }, { rotation: 0, duration: 0.8, ease: 'elastic.out(1.4, .4)' }) })

  /* squishy type */
  const poke = $('.poke')
  poke.innerHTML = poke.textContent.split(' ').map((w) => `<span style="font-weight:inherit;white-space:nowrap">${Array.from(w, (c) => `<span aria-hidden="true">${c}</span>`).join('')}</span>`).join(' ')
  const letters = $$('span > span', poke), at = { x: 0, y: 0, on: 0 }
  const stageType = poke.parentElement
  stageType.addEventListener('pointermove', (e) => { at.x = e.clientX; at.y = e.clientY; at.on = 1 })
  stageType.addEventListener('pointerleave', () => { at.on = 0 })
  const weight = letters.map(() => 450)
  let boxes = []
  const squish = () => letters.forEach((l, i) => {
    const wave = 480 + Math.sin(performance.now() / 700 + i * 0.6) * 230
    const goal = at.on ? 200 + 600 * Math.max(0, 1 - Math.hypot(at.x - boxes[i].x, at.y + scrollY - boxes[i].y) / 170) : wave
    weight[i] += (goal - weight[i]) * 0.14
    l.style.fontWeight = Math.round(weight[i])
  })
  const measure = () => { boxes = letters.map((l) => { const b = l.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 + scrollY } }) }

  /* hold to launch, over a field of dots that reacts */
  const hold = $('.hold'), label = $('[data-hold]'), field = $('.field'), ctx = field.getContext('2d')
  const charge = { p: 0 }, mouse = { x: -999, y: -999 }
  let burst = -9999, w = 0, h = 0, done = false
  const size = () => { const d = Math.min(devicePixelRatio, 2); w = field.clientWidth; h = field.clientHeight; field.width = w * d; field.height = h * d; ctx.setTransform(d, 0, 0, d, 0, 0); dots() }
  function dots() {
    ctx.clearRect(0, 0, w, h)
    const ring = ((performance.now() - burst) / 1000) * 420
    for (let y = 11; y < h; y += 22) for (let x = 11; x < w; x += 22) {
      const dist = Math.hypot(x - w / 2, y - h / 2), near = Math.max(0, 1 - Math.hypot(x - mouse.x, y - mouse.y) / 100)
      const heat = Math.max(near, charge.p * Math.max(0, 1.25 - dist / 190), ring < 700 ? Math.max(0, 1 - Math.abs(dist - ring) / 46) : 0)
      ctx.fillStyle = heat > 0.06 ? `rgba(159,18,48,${Math.min(1, 0.2 + heat)})` : '#dcdcd8'
      ctx.beginPath(); ctx.arc(x, y, 1 + Math.min(1, heat) * 3.2, 0, 7); ctx.fill()
    }
  }
  new ResizeObserver(size).observe(field)
  field.parentElement.addEventListener('pointermove', (e) => { const b = field.getBoundingClientRect(); mouse.x = e.clientX - b.left; mouse.y = e.clientY - b.top })
  field.parentElement.addEventListener('pointerleave', () => { mouse.x = -999 })
  const fill = (p, duration, onComplete) => gsap.to(charge, { p, duration, ease: p ? 'none' : 'power2.out', overwrite: true, onUpdate: () => hold.style.setProperty('--p', charge.p), onComplete })
  const press = () => { if (!done) fill(1, 1.1, () => { done = true; burst = performance.now(); label.textContent = 'Launched ✦'; navigator.vibrate?.(30); if (!still) gsap.fromTo(hold, { scale: 0.92 }, { scale: 1, duration: 0.9, ease: 'elastic.out(1.4, .4)' }); setTimeout(() => { done = false; label.textContent = 'Hold to launch'; fill(0, 0.4) }, 2200) }) }
  const release = () => { if (!done) fill(0, 0.35) }
  hold.addEventListener('pointerdown', press)
  ;['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach((n) => hold.addEventListener(n, release))
  hold.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); press() } })
  hold.addEventListener('keyup', release)
  hold.addEventListener('contextmenu', (e) => e.preventDefault())

  /* the board's grain: short strokes that get combed by the pointer and slowly stand up again */
  const grain = $('.grain'), board = grain.parentElement, pen = grain.getContext('2d'), GAP = 24, HEATS = 6
  let strokes = [], gw = 0, gh = 0, wave = null, busy = 0, skip = false
  const comb = { x: -999, y: -999, dx: 0, dy: 0 }
  function brush() {
    const now = performance.now()
    // the slow sway needs only half the frames; touching it gets them all
    if ((skip = !skip) && now > busy) return
    const age = wave ? (now - wave.t) / 1000 : 9, ring = age * 620
    pen.clearRect(0, 0, gw, gh)
    const paths = Array.from({ length: HEATS + 1 }, () => new Path2D()) // one per shade: thousands of separate strokes are slow
    for (const s of strokes) {
      const near = Math.max(0, 1 - Math.hypot(s.x - comb.x, s.y - comb.y) / 150)
      s.vx += comb.dx * near * 0.05; s.vy += comb.dy * near * 0.05
      if (age < 2.5) {
        const dx = s.x - wave.x, dy = s.y - wave.y, d = Math.hypot(dx, dy) || 1, push = Math.max(0, 1 - Math.abs(d - ring) / 60) * (1 - age / 2.5)
        s.vx += dx / d * push * 0.5; s.vy += dy / d * push * 0.5
      }
      s.vx *= 0.955; s.vy *= 0.955
      const pull = Math.hypot(s.vx, s.vy), limit = pull > 1.6 ? 1.6 / pull : 1
      s.vx *= limit; s.vy *= limit
      const rest = 1.1 + Math.sin(s.x / 210 + now / 2600) * 0.45 + Math.cos(s.y / 170 - now / 3100) * 0.45
      const ax = Math.cos(rest) * 0.55 + s.vx, ay = Math.sin(rest) * 0.55 + s.vy, a = Math.atan2(ay, ax), heat = Math.min(1, Math.max(pull, near * 0.35)), half = 5 + heat * 5
      const x = Math.cos(a) * half, y = Math.sin(a) * half
      const path = paths[heat > 0.06 ? Math.ceil(heat * HEATS) : 0]
      path.moveTo(s.x - x, s.y - y); path.lineTo(s.x + x, s.y + y)
    }
    paths.forEach((path, i) => {
      pen.strokeStyle = i ? `rgba(159,18,48,${0.2 + i / HEATS * 0.75})` : '#c3c3bd'; pen.lineWidth = 1.5 + i / HEATS
      pen.stroke(path)
    })
    comb.dx *= 0.8; comb.dy *= 0.8
  }
  new ResizeObserver(() => {
    const d = Math.min(devicePixelRatio, 2)
    gw = grain.clientWidth; gh = grain.clientHeight; grain.width = gw * d; grain.height = gh * d
    pen.setTransform(d, 0, 0, d, 0, 0)
    strokes = []
    for (let y = GAP / 2, row = 0; y < gh; y += GAP, row++) for (let x = row % 2 ? GAP : GAP / 2; x < gw; x += GAP) strokes.push({ x, y, vx: 0, vy: 0 })
    skip = true; brush()
  }).observe(grain)
  if (!still) {
    const spot = (e) => { const b = grain.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top] }
    board.addEventListener('pointermove', (e) => {
      const [x, y] = spot(e)
      if (comb.x > -999) { comb.dx = gsap.utils.clamp(-30, 30, x - comb.x); comb.dy = gsap.utils.clamp(-30, 30, y - comb.y) }
      comb.x = x; comb.y = y; busy = performance.now() + 1500
    }, { passive: true })
    ;['pointerleave', 'pointercancel'].forEach((n) => board.addEventListener(n, () => { comb.x = -999 }))
    board.addEventListener('pointerdown', (e) => { const [x, y] = spot(e); wave = { x, y, t: performance.now() }; busy = wave.t + 3000 })
  }

  // these only run while they are on screen
  const whileSeen = (el, fn, first) => ScrollTrigger.create({ trigger: el, start: 'top bottom', end: 'bottom top', onToggle: (s) => { first?.(); gsap.ticker[s.isActive ? 'add' : 'remove'](fn) } })
  if (!still) { whileSeen(stageType, squish, measure); stageType.addEventListener('pointerenter', measure) }
  whileSeen(field, dots)
  if (!still) whileSeen(grain, brush)
}
