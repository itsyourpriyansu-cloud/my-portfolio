import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import signature from './signature.txt?raw'
import { createFace } from './face.js'
import { setupProcess } from './process.js'
import { setupDemos } from './demos.js'
import { setupDesk } from './desk.js'

gsap.registerPlugin(ScrollTrigger)
const $ = (s, el = document) => el.querySelector(s)
const $$ = (s, el = document) => [...el.querySelectorAll(s)]
const still = matchMedia('(prefers-reduced-motion: reduce)').matches
document.documentElement.classList.toggle('is-still', still)

if (!still) {
  const lenis = new Lenis({ anchors: true })
  lenis.on('scroll', ScrollTrigger.update)
  gsap.ticker.add((t) => lenis.raf(t * 1000))
  gsap.ticker.lagSmoothing(0)
}

/* nav */
$$('[data-signature]').forEach((svg) => {
  svg.setAttribute('viewBox', '-4 -4 313 208')
  svg.innerHTML = `<path pathLength="1" d="${signature}"/>`
})
let last = 0
addEventListener('scroll', () => {
  if (Math.abs(scrollY - last) < 6) return
  $('#nav').classList.toggle('is-away', scrollY > last && scrollY > 120)
  last = scrollY
}, { passive: true })
const mail = $('[data-copy]'), copyLabel = $('[data-copy-label]')
mail.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(mail.dataset.copy)
    copyLabel.textContent = 'Copied!'
    setTimeout(() => { copyLabel.textContent = 'Copy' }, 1800)
  } catch { location.href = `mailto:${mail.dataset.copy}` } // clipboard blocked: open the mail app instead
})
mail.setAttribute('aria-label', `Copy ${mail.dataset.copy}`)

/* music: starts with the page. Most browsers block sound until a click, so then a welcome screen asks for one */
const sound = $('[data-sound]'), audio = Object.assign(new Audio(sound.dataset.sound), { loop: true })
const wake = (e) => { if (!sound.contains(e.target)) play() } // the button has its own handler
const wakers = ['pointerup', 'keydown']
const play = () => audio.play().then(() => wakers.forEach((n) => removeEventListener(n, wake)), (e) => e.name === 'NotAllowedError')
;['play', 'pause'].forEach((n) => audio.addEventListener(n, () => sound.setAttribute('aria-pressed', !audio.paused)))
sound.addEventListener('click', () => (audio.paused ? play() : audio.pause()))
wakers.forEach((n) => addEventListener(n, wake))
// a refusal comes back at once; a slow download must not hold the page up
if (await Promise.race([play(), new Promise((r) => setTimeout(r, 300))])) {
  const enter = $('.enter')
  enter.showModal()
  await new Promise((done) => {
    enter.addEventListener('click', () => enter.close())
    enter.addEventListener('close', done, { once: true })
  })
}

/* hero */
const words = ['⌘Z', 'v7_final_final', '8pt', 'npm run fun', 'aha!', '{ }', '</>', '#1f3dff', 'A/B', 'auto layout', 'AA ✓', 'git push', '1px more', ':hover', '60fps', 'why?', '=>', 'ease-out', 'Aa', 'ship it']
const bits = words.map((text, i) => {
  const el = document.createElement('span'), left = i % 2 === 0
  const x = left ? 2 + ((i * 37) % 27) : 71 + ((i * 41) % 25), y = 30 + ((i * 53) % 64), depth = 0.3 + ((i * 29) % 70) / 100
  el.textContent = text
  el.style.cssText = `left:${x}%;top:${y}%;font-size:${11 + depth * 10}px;filter:blur(${Math.abs(depth - 0.65) * 4}px);opacity:${0.35 + depth * 0.5}`
  $('.bits').append(el)
  if (!still) gsap.to(el, { yPercent: 60, rotation: (i % 5) - 2, duration: 3 + (i % 4), repeat: -1, yoyo: true, ease: 'sine.inOut', delay: -i })
  return { el, depth, left }
})
if (!still) {
  const move = bits.map(({ el }) => gsap.quickTo(el, 'x', { duration: 1.2, ease: 'power3' }))
  addEventListener('pointermove', (e) => { if (scrollY < innerHeight * 3) move.forEach((to, i) => to((0.5 - e.clientX / innerWidth) * 50 * bits[i].depth)) }, { passive: true })
}

const face = await document.fonts.load('700 10px JetBrains').then(() => createFace($('.face canvas'), still))
if (!still) {
  gsap.from('.hero_title:not(.hero_title--b), .hero_sub', { y: 30, autoAlpha: 0, duration: 0.9, stagger: 0.1, ease: 'power3.out' })
  gsap.from('.face_note, .face_hi', { scale: 0.4, autoAlpha: 0, duration: 0.7, stagger: 0.15, delay: 1.1, ease: 'back.out(2)' })
  const state = { p: 0 }
  gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom bottom', scrub: true } })
    .fromTo('[data-hero="a"]', { opacity: 1, translate: '0 0' }, { opacity: 0, translate: '0 -40px', duration: 0.2, immediateRender: false }, 0.02)
    .fromTo('.bits', { opacity: 1, scale: 1 }, { opacity: 0, scale: 1.5, duration: 0.4 }, 0)
    .to(state, { p: 1, duration: 0.6, onUpdate: () => { face.progress = state.p } }, 0.12)
    .fromTo('[data-hero="b"]', { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.18 }, 0.52)
    .to({}, { duration: 0.16 })
}
const hellos = ['Hi, I’m Priyansu', 'Namaste!', 'Hey hey!', 'You clicked. Nice.', 'Tickles!']
let hello = 0
$('.face_hi').addEventListener('click', () => { $('[data-hi]').textContent = hellos[++hello % hellos.length]; face.ripple() })

/* intro */
$$('[data-lit]').forEach((line) => {
  if (still) return line.classList.add('is-lit')
  ScrollTrigger.create({ trigger: line, start: 'top 62%', onToggle: (s) => line.classList.toggle('is-lit', s.isActive || s.progress > 0), end: 'max' })
})

setupProcess(still)

/* story: the line climbs through one point per era */
const heights = [205, 176, 150, 108, 66, 34]
const points = [...heights.map((y, i) => [i * (1120 / 6), y]), [1120, 8]]
const line = points.reduce((d, [x, y], i) => {
  if (!i) return `M${x} ${y}`
  const [px, py] = points[i - 1], mid = (px + x) / 2
  return `${d}C${mid} ${py} ${mid} ${y} ${x} ${y}`
}, '')
$('.curve_line').setAttribute('d', line)
$('.curve_fill').setAttribute('d', `${line}V250H0Z`)
const eras = $$('.eras li')
eras.forEach((li, i) => li.style.setProperty('--y', heights[i] * 0.92))
if (still) eras.forEach((li) => li.classList.add('is-on'))
else {
  gsap.fromTo('.curve svg', { clipPath: 'inset(-20px 100% -20px -10px)' }, { clipPath: 'inset(-20px -10% -20px -10px)', ease: 'none',
    scrollTrigger: { trigger: '.curve', start: 'top 82%', end: 'top 30%', scrub: 0.6, onUpdate: (s) => eras.forEach((li, i) => li.classList.toggle('is-on', s.progress >= i / 6.2 + 0.02)) } })
  gsap.from('.curve_tag', { autoAlpha: 0, x: 20, scrollTrigger: { trigger: '.curve', start: 'top 32%' } })
}

/* blocks slide up as they arrive */
if (!still) {
  gsap.set('.card, .demo, .head > *', { y: 36, autoAlpha: 0 })
  ScrollTrigger.batch('.card, .demo, .head > *', { start: 'top 92%', once: true, onEnter: (els) => gsap.to(els, { y: 0, autoAlpha: 1, duration: 0.8, stagger: 0.08, ease: 'power3.out', clearProps: 'transform' }) })
  $$('.board_pill').forEach((el, i) => gsap.fromTo(el, { y: 60 + i * 26 }, { y: -30 - i * 12, ease: 'none', scrollTrigger: { trigger: '.board', start: 'top bottom', end: 'bottom top', scrub: 1 } }))
}

setupDemos(still)
setupDesk(still)

/* footer */
const cities = [['Hyderabad', 'Asia/Kolkata'], ['London', 'Europe/London'], ['New York', 'America/New_York'], ['Singapore', 'Asia/Singapore']]
$('.clocks').innerHTML = cities.map(([name], i) => `<div class="clock">${i ? '' : '<b>home</b>'}${name}<strong></strong><small></small><i></i></div>`).join('')
const clocks = $$('.clock')
function tick() {
  cities.forEach(([, timeZone], i) => {
    const time = new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date())
    const [h, m] = time.split(':').map(Number)
    $('strong', clocks[i]).textContent = time
    $('small', clocks[i]).textContent = h < 7 || h > 22 ? 'fast asleep' : h < 9 ? 'coffee first' : h < 18 ? 'work hours' : 'winding down'
    $('i', clocks[i]).style.setProperty('--t', (h + m / 60) / 24)
  })
}
tick()
setInterval(tick, 10000)

const name = $('.foot_name')
name.innerHTML = Array.from(name.textContent, (c) => `<span aria-hidden="true">${c}</span>`).join('')
if (!still) {
  const letters = $$('span', name)
  gsap.from(letters, { yPercent: 70, rotation: (i) => (i % 2 ? 9 : -9), stagger: 0.05, duration: 1.1, ease: 'elastic.out(1, .55)', scrollTrigger: { trigger: name, start: 'top 98%' } })
  name.addEventListener('pointermove', (e) => letters.forEach((l) => {
    const b = l.getBoundingClientRect(), near = Math.max(0, 1 - Math.abs(e.clientX - b.left - b.width / 2) / (b.width * 1.6))
    gsap.to(l, { yPercent: -13 * near, rotation: near * 5, duration: 0.4, overwrite: true })
  }))
  name.addEventListener('pointerleave', () => gsap.to(letters, { yPercent: 0, rotation: 0, duration: 1.1, ease: 'elastic.out(1, .4)', overwrite: true }))
}
document.fonts.ready.then(() => ScrollTrigger.refresh())
