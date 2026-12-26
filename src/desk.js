import gsap from 'gsap'
import { Draggable } from 'gsap/Draggable'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import signature from './signature.txt?raw'
gsap.registerPlugin(Draggable)

const shirt = (fill, inside, extra = '') => `<path d="M34 10l-25 13 9 23 11-5v47h42V41l11 5 9-23-25-13c-4 9-28 9-32 0z" fill="${fill}"/><path d="M34 10c4 13 28 13 32 0l-4-2c-5 6-19 6-24 0z" fill="${inside}"/>${extra}`
const ITEMS = [
  ['black shirt', 'The uniform.', shirt('#23262e', '#0d0f14', '<path d="M50 20v68" stroke="#0d0f14" stroke-width="1.6"/><g fill="#5b606d"><circle cx="50" cy="34" r="1.6"/><circle cx="50" cy="48" r="1.6"/><circle cx="50" cy="62" r="1.6"/><circle cx="50" cy="76" r="1.6"/></g>')],
  ['white tee', 'The other uniform.', shirt('#f4f4f1', '#d9d9d4', '<path d="M29 41c3 9 1 22 3 47M71 41c-3 9-1 22-3 47" stroke="#dcdcd7" stroke-width="1.6" fill="none"/>')],
  ['linen shirt', 'For fancy days.', shirt('#8a5a3c', '#5e3a24', '<path d="M50 20v68M40 13l10 14 10-14" stroke="#5e3a24" stroke-width="1.8" fill="none"/>')],
  ['the glasses', 'I can see the 1px. Always.', '<g fill="#dfe8ff88" stroke="#28334d" stroke-width="5"><rect x="7" y="36" width="36" height="29" rx="12"/><rect x="57" y="36" width="36" height="29" rx="12"/><path d="M43 46c4-4 10-4 14 0" fill="none"/></g>'],
  ['gold shades', 'Too bright in here.', '<g stroke="#c99a35" stroke-width="3"><path d="M8 36h35c1 22-6 30-17 30S7 56 8 36zM57 36h35c1 20-7 30-18 30S56 58 57 36z" fill="#4a3322"/><path d="M43 40c4-4 10-4 14 0M43 34h14" fill="none"/></g>'],
  ['earbuds', 'Do not disturb. Unless it’s fun.', '<rect x="20" y="30" width="60" height="48" rx="20" fill="#fff" stroke="#d8d8d3" stroke-width="2"/><path d="M20 48h60" stroke="#d8d8d3" stroke-width="2"/><circle cx="50" cy="58" r="2.4" fill="#0b9a4a"/><path d="M34 34V17a7 7 0 0 1 14 0v5h-6v12zM66 34V17a7 7 0 0 0-14 0v5h6v12z" fill="#f7f7f4" stroke="#d8d8d3" stroke-width="2"/>'],
  ['pen tool', 'Click, drag, swear, undo.', '<path d="M50 6L26 48l12 24h24l12-24z" fill="#9f1230"/><path d="M50 6v36" stroke="#fff" stroke-width="3"/><circle cx="50" cy="46" r="6" fill="#fff"/><rect x="36" y="76" width="28" height="14" rx="4" fill="#141414"/>'],
  ['cursor', 'Hey, that’s mine.', '<path d="M18 10l68 34-30 9-10 31z" fill="#ee2a7b" stroke="#fff" stroke-width="5" stroke-linejoin="round"/>'],
  ['swatches', 'Yes, that maroon again.', '<g stroke="#fff" stroke-width="2"><rect x="30" y="12" width="26" height="70" rx="6" fill="#ffd23f" transform="rotate(-24 43 78)"/><rect x="32" y="12" width="26" height="70" rx="6" fill="#ee2a7b"/><rect x="34" y="12" width="26" height="70" rx="6" fill="#9f1230" transform="rotate(24 47 78)"/></g><circle cx="46" cy="75" r="3" fill="#fff"/>'],
  ['undo', 'My most used feature.', '<rect x="12" y="22" width="76" height="62" rx="14" fill="#c9c9c4"/><rect x="12" y="16" width="76" height="60" rx="14" fill="#fff" stroke="#dcdcd7" stroke-width="2"/><text x="50" y="57" text-anchor="middle" font-family="Bricolage" font-weight="700" font-size="30">⌘Z</text>'],
  ['autograph', 'Worth very little. For now.', `<rect x="5" y="22" width="90" height="58" rx="5" fill="#fff" stroke="#e2e2de" stroke-width="1.5"/><path d="${signature}" transform="translate(17 30) scale(.215)" fill="none" stroke="#9f1230" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`],
  ['reminder', 'Fun by design. It’s a rule.', '<path d="M12 12h76v58L70 88H12z" fill="#ffe066"/><path d="M88 70H70v18z" fill="#e0bd3a"/><text x="48" y="42" text-anchor="middle" font-family="Reenie" font-size="27">fun by</text><text x="48" y="64" text-anchor="middle" font-family="Reenie" font-size="27">design!</text>'],
]
// a mess that looks accidental: x, y as shares of the free space, then the tilt
const MESS = [[0.12, 0.26, -12], [0.64, 0.42, 20], [0.3, 0.74, -24], [0.05, 0.62, 9], [0.84, 0.2, -10], [0.92, 0.72, 14], [0.42, 0.16, 28], [0.52, 0.62, -8], [0.7, 0.86, -18], [0.24, 0.5, 12], [0.78, 0.58, -13], [0.46, 0.92, 8]]

export function setupDesk(still) {
  const desk = document.querySelector('.desk'), toggle = desk.querySelector('.desk_toggle'), box = desk.querySelector('.desk_items')
  box.innerHTML = ITEMS.map(([name, , art], i) => `<button class="item" type="button" aria-label="${name}"><svg viewBox="0 0 100 100" aria-hidden="true">${art}</svg><span aria-hidden="true">${String(i + 1).padStart(2, '0')} ${name}</span><em></em></button>`).join('')
  const items = [...box.children]
  let tidy = still, hush

  function spot(i, neat) {
    const W = desk.clientWidth, H = desk.clientHeight, s = items[i].offsetWidth
    if (!neat) return { x: 14 + MESS[i][0] * (W - s - 28), y: 70 + MESS[i][1] * (H - s - 90), rotation: MESS[i][2] }
    const cols = W < 700 ? 3 : 6, rows = 12 / cols, cw = Math.min(170, (W - 24) / cols), ch = cols === 3 ? (H - 80) / rows : 230
    return { x: (W - cw * cols) / 2 + (i % cols) * cw + (cw - s) / 2, y: (H + 30 - ch * rows) / 2 + Math.floor(i / cols) * ch + (ch - s - 24) / 2, rotation: 0 }
  }
  const resize = () => items.forEach((el) => el.style.setProperty('--s', `${Math.min(116, desk.clientWidth / 4.6)}px`))
  function arrange(neat, quick) {
    tidy = neat
    desk.classList.toggle('is-tidy', neat)
    toggle.setAttribute('aria-pressed', neat)
    items.forEach((el, i) => gsap.to(el, { ...spot(i, neat), duration: quick || still ? 0 : 0.9, delay: quick || still ? 0 : i * 0.03, ease: neat ? 'back.out(1.3)' : 'power3.out', overwrite: true }))
  }
  function talk(el, i) {
    clearTimeout(hush)
    items.forEach((o) => o.classList.toggle('is-talking', o === el))
    el.lastElementChild.textContent = ITEMS[i][1]
    // keep the bubble inside the desk
    const b = el.lastElementChild, over = el.offsetWidth / 2 + b.offsetWidth / 2, x = gsap.getProperty(el, 'x')
    b.style.translate = `${Math.max(0, over - el.offsetWidth - x + 8) - Math.max(0, x + over - desk.clientWidth + 8)}px 0`
    hush = setTimeout(() => el.classList.remove('is-talking'), 2200)
    if (!still) gsap.fromTo(el.firstElementChild, { scale: 0.8, rotation: -8 }, { scale: 1, rotation: 0, duration: 0.9, ease: 'elastic.out(1.3, .4)' })
  }

  resize()
  arrange(tidy, true)
  toggle.addEventListener('click', () => arrange(!tidy))
  items.forEach((el, i) => {
    Draggable.create(el, { type: 'x,y', bounds: desk, onClick: () => talk(el, i), onDragStart: () => { tidy = false; desk.classList.remove('is-tidy'); toggle.setAttribute('aria-pressed', false) } })
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); talk(el, i) } })
  })
  let width = desk.clientWidth
  new ResizeObserver(() => { if (desk.clientWidth !== width) { width = desk.clientWidth; resize(); arrange(tidy, true) } }).observe(desk)
  if (!still) ScrollTrigger.create({ trigger: desk, start: 'center 58%', once: true, onEnter: () => arrange(true) })
}
