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
const songs = $$('[data-song]'), list = $('.player_list'), keys = $('.player_play'), audio = new Audio(songs[0].dataset.song)
const labels = ['var(--accent)', '#f2a71b', 'var(--pink)', 'var(--green)', '#e8562a']
let song = 0, misses = 0
const wake = (e) => { if (!e.target.closest('.disc, .player')) play() } // the player has its own buttons
const wakers = ['pointerup', 'keydown']
const play = () => audio.play().then(() => wakers.forEach((n) => removeEventListener(n, wake)), () => {})
const toggle = () => (audio.paused ? play() : audio.pause())
const reveal = () => list.scrollTo({ top: songs[song].offsetTop - list.clientHeight / 2 + 24 })
const show = () => {
  songs.forEach((b, i) => b.setAttribute('aria-current', i === song))
  $('.player_count').textContent = `Song ${song + 1} of ${songs.length}`
  $('.player_song').textContent = $('b', songs[song]).textContent
  $('.player_by').textContent = $('small', songs[song]).textContent
  $$('.vinyl').forEach((v) => v.style.setProperty('--label', labels[song % labels.length]))
  reveal()
}
// always the same player: phones block sound from a new one
const pick = (n) => { song = (n + songs.length) % songs.length; audio.src = songs[song].dataset.song; show(); play() }
;['play', 'pause'].forEach((n) => audio.addEventListener(n, () => {
  document.documentElement.classList.toggle('is-playing', !audio.paused)
  keys.setAttribute('aria-label', audio.paused ? 'Play' : 'Pause')
}))
audio.addEventListener('ended', () => pick(song + 1))
audio.addEventListener('playing', () => { misses = 0 })
audio.addEventListener('error', () => { if (++misses < songs.length) pick(song + 1) }) // skip a song that will not load, but never loop forever
audio.addEventListener('timeupdate', () => $$('.vinyl').forEach((v) => v.style.setProperty('--at', audio.currentTime / audio.duration || 0))) // the arm travels inwards
keys.addEventListener('click', toggle)
$$('[data-step]').forEach((b) => b.addEventListener('click', () => pick(song + +b.dataset.step)))
songs.forEach((b, i) => b.addEventListener('click', () => (i === song ? toggle() : pick(i))))
$('.player').addEventListener('toggle', reveal)
show()
wakers.forEach((n) => addEventListener(n, wake))
play()
// still paused means the browser refused; its error can come late, and a slow download must not hold the page up
if (audio.paused) {
  const enter = $('.enter')
  enter.showModal()
  await new Promise((done) => {
    enter.addEventListener('click', () => enter.close())
    enter.addEventListener('close', done, { once: true })
  })
}

/* hero */
const words = ['⌘Z', 'v7_final_final', '8pt', 'npm run fun', 'aha!', '{ }', '</>', '#9f1230', 'A/B', 'auto layout', 'AA ✓', 'git push', '1px more', ':hover', '60fps', 'why?', '=>', 'ease-out', 'Aa', 'ship it']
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

/* a tapping hand on everything you can play with, gone once you have */
const hints = [['.face', 'tap me for magic'], ['.steps', 'tap to see the magic'], ['.art--smile', 'drag me'], ['.phone', 'tap for magic'], ['.demo_stage--type', 'touch for magic'], ['.tabs', 'tap for magic'], ['.hold', 'hold for magic'], ['.board', 'swipe for magic'], ['.desk', 'tap or drag me'], ['.disc', '']]
hints.forEach(([name, text]) => {
  const el = document.createElement('span'), host = $(name)
  const box = host.closest('.demo_stage') ?? host
  el.className = `tap tap--${name.replace(/\W+/g, '')}`
  el.ariaHidden = true
  if (name === '.face') el.dataset.hero = 'a' // leaves with the rest of the first screen
  el.innerHTML = `<i></i><svg viewBox="0 0 24 24"><path d="M9 11.5V4.6a1.6 1.6 0 0 1 3.2 0v5.2l5 1c1.3.3 2.1 1.4 1.9 2.7l-.7 4.3a4 4 0 0 1-4 3.4h-2.3a4 4 0 0 1-3.3-1.7l-3.5-5.1a1.5 1.5 0 0 1 2.3-1.9z"/></svg><b class="hand">${text}</b>`
  box.append(el)
  ;['pointerdown', 'keydown'].forEach((n) => host.addEventListener(n, () => el.remove(), { once: true }))
})

const face = await document.fonts.load('700 10px JetBrains').then(() => createFace($('.face canvas'), still))
if (!still) {
  gsap.from('.hero_title:not(.hero_title--b), .hero_sub', { y: 30, autoAlpha: 0, duration: 0.9, stagger: 0.1, ease: 'power3.out' })
  gsap.from('.face_note, .face_hi, .tap--face', { scale: 0.4, autoAlpha: 0, duration: 0.7, stagger: 0.15, delay: 1.1, ease: 'back.out(2)' })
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
$('.face').addEventListener('click', () => { $('[data-hi]').textContent = hellos[++hello % hellos.length]; face.ripple() })

/* intro */
$$('[data-lit]').forEach((line) => {
  if (still) return line.classList.add('is-lit')
  ScrollTrigger.create({ trigger: line, start: 'top 62%', onToggle: (s) => line.classList.toggle('is-lit', s.isActive || s.progress > 0), end: 'max' })
})

setupProcess(still)

/* story: the line climbs through one point per era */
const heights = [205, 184, 162, 134, 100, 64, 34]
const points = [...heights.map((y, i) => [i * (1120 / heights.length), y]), [1120, 8]]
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
    scrollTrigger: { trigger: '.curve', start: 'top 82%', end: 'top 30%', scrub: 0.6, onUpdate: (s) => eras.forEach((li, i) => li.classList.toggle('is-on', s.progress >= i / (eras.length + 0.2) + 0.02)) } })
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
