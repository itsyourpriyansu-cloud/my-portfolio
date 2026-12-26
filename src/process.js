// The pinned story: 12 opinions come in, 5 are worth keeping, and one screen answers them.
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

const KEEP = [
  ['Customer', 'Where is my lunch right now?', '−41%', '“where is it” calls'],
  ['Kitchen', 'Everyone orders at 11:59.', '2.1×', 'orders before 11'],
  ['Founder', 'People love us, then forget us.', '+18%', 'come back weekly'],
  ['Support', '“Can I swap the curry?” 60 times a day.', '9 / day', 'and dropping'],
  ['Mum', 'The text is too small.', 'Fixed', 'she called to say so'],
]
const CUT = [['Investor', 'Can it be more AI?'], ['Sales', 'Make the logo bigger.'], ['Marketing', 'A popup on every page?'], ['A cousin', 'I could do this in Word.'], ['Ops', 'Just one more step in checkout.'], ['Competitor', 'They have a spinning wheel.'], ['Someone', 'Can we make it pop?']]
// where each opinion lands, as a share of the window
const SPOTS = [[-0.04, 0.12], [0.36, 0.17], [0.7, 0.1], [0.08, 0.63], [0.66, 0.64]]
const CUT_SPOTS = [[0.17, 0.03], [0.55, 0.02], [0.86, 0.32], [-0.07, 0.4], [0.27, 0.42], [0.53, 0.4], [0.39, 0.72]]
const SAY = ['<b>Listen.</b> Everyone has an opinion. I write them all down.', '<b>Sort.</b> Seven are noise. Five are the actual problem.', '<b>Design &amp; build.</b> One screen that answers all five, drawn and coded by me.', '<b>Launch.</b> Checked, tested, out the door.', '<b>Check.</b> Did it help? Ask the numbers, then ask Mum.']
const STARTS = [0, 0.25, 0.49, 0.78, 0.9]

const APP = `<div class="app_side"><b>tiffin</b><span>Today</span><span>Menu</span><span>My week</span><span>Swaps</span><span>Settings</span></div>
<div class="app_main"><p class="app_hi">Lunch is on its way<small>Dal, two rotis, something green. You chose well.</small></p>
<div class="box"><small>Today’s tiffin</small><strong>12:40</strong><small>arriving, give or take a traffic light</small><div class="row"><span>Track it</span><span>Swap curry</span></div>
<svg class="meal" viewBox="0 0 90 90"><rect x="18" y="14" width="54" height="22" rx="7" fill="#ffd23f"/><rect x="14" y="36" width="62" height="22" rx="7" fill="#ee2a7b"/><rect x="18" y="58" width="54" height="22" rx="7" fill="#a5db36"/><path d="M32 14V8a6 6 0 0 1 6-6h14a6 6 0 0 1 6 6v6" fill="none" stroke="#141414" stroke-width="4"/></svg></div>
<div class="box"><small>Ravi is cycling over</small><strong style="font-size:2em">2.1 km away</strong><div class="track"><span>Cooked</span><span>Packed</span><span>Riding</span><span>Yum</span></div></div>
<div class="box"><small>Lunches this week</small><strong>5 of 5</strong><div class="bars"><i style="--v:62"></i><i style="--v:78"></i><i style="--v:55"></i><i style="--v:88"></i><i style="--v:100"></i><i style="--v:22"></i><i style="--v:14"></i></div></div>
<div class="box box--accent"><small>Same again next week?</small><strong>Set it once, eat all week.</strong><div class="row"><span>Repeat my week</span></div></div></div>`

export function setupProcess(still) {
  const $ = (s) => document.querySelector(`.process ${s}`)
  const stage = $('.stage'), win = $('.win'), body = $('.win_body')
  const app = (cls) => { const el = document.createElement('div'); el.className = `app ${cls}`; el.setAttribute('aria-hidden', 'true'); el.innerHTML = APP; body.append(el); return el }
  const wire = app('app--wire'), full = app('')
  const add = ([who, text, win_, detail], cut) => {
    const el = document.createElement('div')
    el.className = `note${cut ? ' note--cut' : ''}`
    el.innerHTML = `<small>${who}</small><p>${text}</p>${cut ? '' : `<div class="note_win"><span><b>${win_}</b>${detail}</span></div>`}`
    stage.append(el)
    return el
  }
  const keep = KEEP.map((n) => add(n)), cut = CUT.map((n) => add(n, true))

  // kept notes rest beside the window, or in two columns under it when there is no room beside it
  function place() {
    const left = win.offsetLeft, top = win.offsetTop, W = win.offsetWidth, H = win.offsetHeight, S = stage.clientWidth, nw = keep[0].offsetWidth
    const under = innerWidth < 900 && innerHeight > 520, row = Math.max(80, Math.min(108, innerHeight * 0.125)), spread = under ? 1.9 : 1
    stage.style.height = under ? `${H + row * 3 + 14}px` : ''
    keep.forEach((el, i) => {
      const gap = (left - nw) / 2
      el.home = under
        ? { x: i % 2 ? S / 2 + 5 : S / 2 - nw - 5, y: top + H + 14 + Math.floor(i / 2) * row }
        : { x: i < 3 ? gap : S - nw - gap, y: top + (i < 3 ? H * (0.03 + i * 0.33) : H * (0.16 + (i - 3) * 0.4)) }
      el.spot = { x: gsap.utils.clamp(4, S - nw - 4, left + W * SPOTS[i][0]), y: top + H * SPOTS[i][1] * spread }
    })
    cut.forEach((el, i) => { el.spot = { x: gsap.utils.clamp(4, S - el.offsetWidth - 4, left + W * CUT_SPOTS[i][0]), y: top + H * CUT_SPOTS[i][1] * spread } })
  }
  place()

  const steps = [...document.querySelectorAll('.steps button')], count = $('[data-count]'), live = $('[data-live]')
  let step = -1
  function update(p) {
    const now = STARTS.findLastIndex((s) => p >= s)
    if (now !== step) {
      step = now
      steps.forEach((b, i) => { b.classList.toggle('is-on', i === step); b.classList.toggle('is-done', i < step); b.setAttribute('aria-pressed', i === step) })
      $('.process_say').innerHTML = SAY[step]
      keep.forEach((el, i) => { el.style.transitionDelay = `${i * 80}ms`; el.classList.toggle('is-won', step === 4) })
    }
    const heard = Math.min(12, Math.ceil(p / 0.018))
    count.textContent = p < 0.25 ? heard === 1 ? '1 opinion' : `${heard} opinions` : p < 0.44 ? 'sorting…' : p < 0.86 ? '5 that matter' : 'live ✓'
    live.textContent = p > 0.85 ? 'It’s live ✓' : 'Go live'
  }

  if (still) { // no scroll scene: show how it ends
    gsap.set(keep, { autoAlpha: 1, x: (i, el) => el.home.x, y: (i, el) => el.home.y }); gsap.set(full, { visibility: 'visible' })
    return update(1)
  }

  const all = [], tilt = gsap.utils.wrap([-5, 3, 5, -3, 4, -4, 2])
  for (let i = 0; i < 7; i++) { if (keep[i]) all.push(keep[i]); all.push(cut[i]) }
  const at = { x: (i, el) => el.spot.x, y: (i, el) => el.spot.y }
  const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.process', start: 'top top', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true, onUpdate: (s) => update(s.progress) } })
  ScrollTrigger.addEventListener('refreshInit', place)
  all.forEach((el, i) => tl.fromTo(el, { autoAlpha: 0, scale: 0.5, rotation: tilt(i) * 4, x: at.x, y: at.y }, { autoAlpha: 1, scale: 1, rotation: tilt(i), duration: 0.03, ease: 'back.out(1.8)' }, i * 0.018))
  cut.forEach((el, i) => tl.fromTo(el, { '--cut': '0%' }, { '--cut': '100%', duration: 0.03 }, 0.26 + i * 0.012)
    .to(el, { y: () => el.spot.y + innerHeight * 0.8, rotation: tilt(i) * 9, duration: 0.09, ease: 'power2.in' }, 0.32 + i * 0.012)
    .to(el, { autoAlpha: 0, duration: 0.02 }, 0.39 + i * 0.012))
  tl.to(keep, { x: (i, el) => el.home.x, y: (i, el) => el.home.y, rotation: (i) => [-2, 1.5, -1, 2, -2][i], duration: 0.08, stagger: 0.008, ease: 'power3.inOut' }, 0.36)
    .fromTo('.win_big', { opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1, duration: 0.03 }, 0.43).to('.win_big', { opacity: 0, duration: 0.02 }, 0.49)
    .fromTo(wire, { visibility: 'visible', clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 0.11 }, 0.5)
    .to('.win_wipe', { opacity: 1, duration: 0.01 }, 0.62)
    .fromTo(full, { visibility: 'visible', clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.12 }, 0.63)
    .fromTo('.win_wipe', { left: '0%' }, { left: '100%', duration: 0.12 }, 0.63).to('.win_wipe', { opacity: 0, duration: 0.01 }, 0.75)
    .fromTo('.launch', { autoAlpha: 0, y: 50, scale: 0.9 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.035, ease: 'back.out(1.6)' }, 0.78)
    .to('.launch', { autoAlpha: 0, y: -40, duration: 0.025 }, 0.88)
    .fromTo('.cube_in', { rotationX: -22, rotationY: 30 }, { rotationX: 338, rotationY: 1110, duration: 1 }, 0)
  update(0)

  steps.forEach((b, i) => b.addEventListener('click', () => {
    const { start, end } = tl.scrollTrigger
    scrollTo({ top: start + (end - start) * (i === 4 ? 0.98 : (STARTS[i] + STARTS[i + 1]) / 2 + 0.03), behavior: 'smooth' })
  }))
}
