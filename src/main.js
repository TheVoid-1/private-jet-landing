import Lenis from 'lenis'
import { calendar, iso, parse } from './calendar.js'

const root = document.documentElement
const $ = s => document.querySelector(s)
const calm = matchMedia('(prefers-reduced-motion: reduce)')
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const span = (p, a, b) => clamp((p - a) / (b - a))

/* ---------- through the window ---------- */
const stage = $('.stage'), sky = $('.sky'), frame = $('.frame'), frameImg = $('.frame img')
const canvas = $('.zoom'), ctx = canvas.getContext('2d'), airC = $('.air'), airX = airC.getContext('2d', { alpha: false })
const lines = $('.lines'), top = $('.top'), jet = $('.jet'), soft = $('.soft'), land = $('.land'), mist = $('.mist')
const tall = matchMedia('(max-aspect-ratio: 1/1)')
const END = 0.46          // share of the scroll spent going through the window
const TALL = 2.95         // phones: the plate's glass fills the screen at 2.7
let plates = null, key = '', W = 0, H = 0, last = -1, lenis

/* Landscape. Two layers cut from one 6000px photograph, both pinned to a point in the glass.
   Lengths are in that photograph's pixels, scales in canvas pixels per photo pixel.
   The move ends on a 3840px wide piece of open sky, so a 4K screen never sees it enlarged. */
const PW = 6000, PH = 4000, AX = 2760, AY = 1500, NEAR = 1 / 0.74
let g = null
function plan () {
  const w = Math.min(3840, 2160 * W / H), h = w * H / W
  const s0 = Math.max(W / PW, H / PH), s1 = W / w
  const ox = (PW - W / s0) / 2, oy = PH - H / s0
  g = {
    s0, s1, grow: Math.max(s1, Math.min(1, s0 * 2.7)) / s0,
    x0: (AX - ox) * s0, y0: (AY - oy) * s0,
    x1: (AX - (2700 - w / 2)) * s1, y1: (AY - (2160 - h) / 2) * s1
  }
}

const load = async name => {
  const img = new Image()
  img.src = `/img/${name}.avif`
  try { await img.decode() } catch { img.src = `/img/${name}.webp`; await img.decode() }
  return createImageBitmap(img).catch(() => img)
}
async function loadPlates () {
  let names
  if (tall.matches) names = ['window-tall-' + (W > 900 ? 3000 : 2000)]
  else { const need = g.s1 * PW * 0.999, w = [2400, 3840, 6000].find(v => v >= need) || 6000; names = [`frame-${w}`, `air-${w}`] }
  const k = names.join()
  if (k === key) return
  key = k
  try {
    const got = await Promise.all(names.map(load))
    if (k === key) { plates = got; last = -1; draw() }
  } catch { if (k === key) key = '' }
}

function size () {
  const r = canvas.getBoundingClientRect()
  const dpr = Math.min(devicePixelRatio || 1, 3840 / r.width, tall.matches ? 2 : 3)
  W = canvas.width = airC.width = Math.round(r.width * dpr)
  H = canvas.height = airC.height = Math.round(r.height * dpr)
  for (const c of [ctx, airX]) c.imageSmoothingQuality = 'high'
  airKey = ''; plan(); last = -1
}

const wide = src => src.width || src.naturalWidth, high = src => src.height || src.naturalHeight
function blit (c, src, s, px, py) {         // photo point A lands on (px, py) at scale s
  const k = wide(src) / PW
  let x = AX - px / s, y = AY - py / s, w = W / s, h = H / s, dx = 0, dy = 0
  // never read outside the photo: a few browsers blur or drop the edge
  if (x < 0) { dx = -x * s; w += x; x = 0 } if (y < 0) { dy = -y * s; h += y; y = 0 }
  w = Math.min(w, PW - x); h = Math.min(h, PH - y)
  c.drawImage(src, x * k, y * k, w * k, h * k, dx, dy, w * s, h * s)
}
let airKey = ''
function paintWide (a, p) {
  const m = a * a * (3 - 2 * a), n = a * a * (1.6 - 0.6 * a)
  const sF = g.s0 * Math.pow(g.grow, n)
  // once outside, drift on only where the photograph has pixels to spare
  const sS = (g.s0 * NEAR + (g.s1 - g.s0 * NEAR) * m) * (1 + Math.max(0, Math.min(0.06, 1 / g.s1 - 1)) * span(p, END, 1))
  // the photo's top edge must never drop into view
  const px = g.x0 + (g.x1 - g.x0) * m, py = Math.min(g.y0 + (g.y1 - g.y0) * m, AY * sF, AY * sS)
  const k = [px, py, sS].map(v => v.toFixed(3)).join()
  if (k !== airKey) { airKey = k; blit(airX, plates[1], sS, px, py) }
  if (a < 1) { ctx.clearRect(0, 0, W, H); blit(ctx, plates[0], sF, px, py) }
  return { r: sF / g.s0, px, py }
}
function paintTall (z) {
  const src = plates[0], iw = wide(src), ih = high(src), s = Math.max(W / iw, H / ih) * z, w = W / s, h = H / s
  ctx.clearRect(0, 0, W, H)
  ctx.drawImage(src, (iw - w) / 2, (ih - h) / 2, w, h, 0, 0, W, H)
}

function draw () {
  if (calm.matches) return
  const p = clamp(scrollY / (stage.offsetHeight - innerHeight))
  if (Math.abs(p - last) < 1e-5) return
  last = p

  const a = span(p, 0, END), inside = a < 1, t = tall.matches
  const ready = plates && plates.length === (t ? 1 : 2)
  let hold = p > 0 && !t            // until the plates arrive the opening photograph stays put
  if (ready) {
    hold = false
    if (t) {
      const z = Math.exp(Math.log(TALL) * (a * a * (1.55 - 0.55 * a)))
      if (inside) paintTall(z)
      lines.style.transform = `scale(${1 + (z - 1) * 1.15})`
      lines.style.opacity = 1 - span(z, 1.03, 1.22)
      lines.style.visibility = z < 1.22 ? 'visible' : 'hidden'
    } else {
      const f = paintWide(a, p), d = canvas.clientWidth / W
      // the statements stay on the glass and pass you with it
      lines.style.transformOrigin = '0 0'
      lines.style.transform = `translate(${(f.px - f.r * g.x0) * d}px,${(f.py - f.r * g.y0) * d}px) scale(${f.r})`
      lines.style.opacity = 1 - span(a, 0.34, 0.66)
      lines.style.visibility = a < 0.66 ? 'visible' : 'hidden'
    }
  }
  canvas.style.visibility = ready && inside ? 'visible' : 'hidden'
  airC.style.visibility = ready && !t ? 'visible' : 'hidden'
  frame.style.visibility = ready || (!inside && !hold) ? 'hidden' : 'visible'
  top.style.color = t && a > 0.7 && a < 0.96 ? 'var(--ink)' : ''
  if (t) sky.style.transform = `scale(${0.8 + 0.1 * a + 0.1 * span(p, END * 0.9, 1)})`

  mist.style.opacity = span(p, 0.72, 1)

  // the jet comes in on the same scroll and never quite stops
  const b = span(p, t ? END - 0.03 : END - 0.1, 0.8), e = 1 - Math.pow(1 - b, 3)
  const drift = span(p, 0.6, 1)
  const on = b > 0 ? 'visible' : 'hidden'
  jet.style.visibility = soft.style.visibility = land.style.visibility = on
  jet.style.transform = `translate3d(${(1 - e) * 118 - drift * 5}vw, ${(1 - e) * -26 + drift * 3}vh, 0) scale(${0.62 + 0.38 * e})`
  const w = 1 - Math.pow(1 - span(p, t ? END + 0.02 : END - 0.06, 0.76), 3)
  soft.style.transform = `translate3d(${(1 - w) * -60}vw,0,0)`
  land.style.transform = `translate3d(${(1 - w) * 90}vw,0,0)`
}

function mode () {
  root.classList.toggle('still', calm.matches)
  root.classList.toggle('js', !calm.matches)
  if (calm.matches) {
    lenis?.destroy(); lenis = null
    for (const el of [sky, airC, frame, lines, top, jet, soft, land, canvas, mist]) el.removeAttribute('style')
    return
  }
  if (!lenis) lenis = new Lenis({ lerp: 0.095, anchors: true })
  size(); draw()
  const go = () => loadPlates()
  frameImg.complete ? go() : frameImg.addEventListener('load', go, { once: true })
}
mode()
calm.addEventListener('change', mode)
addEventListener('resize', () => { if (!calm.matches) { size(); loadPlates(); draw() } })
requestAnimationFrame(function tick (t) { lenis?.raf(t); draw(); requestAnimationFrame(tick) })

/* ---------- flight request: checks in the browser, sends nothing ---------- */
const form = $('form'), done = $('.done')
const F = Object.fromEntries(['seats', 'from', 'to', 'date', 'email'].map(k => [k, form.querySelector(`[name=${k}]`)]))
const day = $('#date'), field = k => k === 'date' ? day : F[k]
calendar({ button: day, input: F.date, dialog: $('#cal') })
$('.go').disabled = false

// long entries shrink to stay whole in their field, down to 16px
const pen = document.createElement('canvas').getContext('2d')
function fit (el) {
  el.style.fontSize = ''
  const c = getComputedStyle(el), full = parseFloat(c.fontSize), room = el.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight) - 2
  pen.font = `${c.fontWeight} ${full}px ${c.fontFamily}`
  const need = pen.measureText(el.value).width + el.value.length * (parseFloat(c.letterSpacing) || 0)
  if (need > room) el.style.fontSize = Math.max(16, Math.floor(full * room / need * 10) / 10) + 'px'
}
const words = [F.from, F.to, F.email], fitAll = () => words.forEach(fit)
words.forEach(el => ['input', 'change'].forEach(t => el.addEventListener(t, () => fit(el))))
addEventListener('resize', fitAll)
document.fonts.ready.then(fitAll)
const rules = {
  seats: v => /^\d+$/.test(v) && +v >= 1 && +v <= 16 ? '' : 'Enter how many of you are flying, from 1 to 16.',
  from: v => v.length > 1 ? '' : 'Enter the city or airfield you are leaving from.',
  to: v => v.length < 2 ? 'Enter the city or airfield you are going to.'
    : v.toLowerCase() === F.from.value.trim().toLowerCase() ? 'Choose a destination that differs from where you start.' : '',
  date: v => !v ? 'Choose a departure date.' : v < iso(new Date()) ? 'Choose today or a later date.' : '',
  email: v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Enter an email address like name@example.com.'
}
const check = k => {
  const msg = rules[k](F[k].value.trim())
  $(`#${k}-e`).textContent = msg
  k === 'date' ? day.classList.toggle('bad', !!msg) : msg ? F[k].setAttribute('aria-invalid', 'true') : F[k].removeAttribute('aria-invalid')
  return !msg
}
let tried = false
for (const k in F) F[k].addEventListener('input', () => {
  done.textContent = ''
  if (tried) { check(k); if (k === 'from' && F.to.value) check('to') }
})
form.addEventListener('submit', ev => {
  ev.preventDefault(); tried = true
  const bad = Object.keys(F).filter(k => !check(k))
  if (bad.length) { done.textContent = ''; field(bad[0]).focus(); return }
  const when = parse(F.date.value).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
  done.textContent = `${F.from.value.trim()} to ${F.to.value.trim()}, ${when}: everything checks out. Nothing was sent, because Halvane does not exist.`
  done.focus({ preventScroll: true })
})
