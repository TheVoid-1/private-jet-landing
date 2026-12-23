import Lenis from 'lenis'

const root = document.documentElement
const $ = s => document.querySelector(s)
const calm = matchMedia('(prefers-reduced-motion: reduce)')
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const span = (p, a, b) => clamp((p - a) / (b - a))

/* ---------- through the window ---------- */
const stage = $('.stage'), sky = $('.sky'), frame = $('.frame'), frameImg = $('.frame img')
const canvas = $('.zoom'), ctx = canvas.getContext('2d')
const lines = $('.lines'), top = $('.top'), jet = $('.jet'), soft = $('.soft'), land = $('.land'), mist = $('.mist')
const tall = matchMedia('(max-aspect-ratio: 1/1)')
const END = 0.46          // share of the scroll spent going through the window
const REACH = 6.4         // how far the frame grows before it is entirely behind you
let plate = null, plateKey = '', W = 0, H = 0, last = -1, lenis

async function loadPlate () {
  const dpr = Math.min(devicePixelRatio || 1, 3)
  const key = tall.matches ? 'window-tall-2000' : `window-wide-${innerWidth * dpr > 2000 ? 6490 : 3840}`
  if (key === plateKey) return
  plateKey = key
  const img = new Image()
  img.src = `/img/${key}.avif`
  try { await img.decode() } catch { img.src = `/img/${key}.webp`; await img.decode().catch(() => {}) }
  if (key !== plateKey || !img.naturalWidth) return
  plate = await createImageBitmap(img).catch(() => img)
  last = -1; draw()
}

function size () {
  const r = canvas.getBoundingClientRect()
  const dpr = Math.min(devicePixelRatio || 1, 3840 / r.width, 3)
  W = canvas.width = Math.round(r.width * dpr)
  H = canvas.height = Math.round(r.height * dpr)
  ctx.imageSmoothingQuality = 'high'
  last = -1
}

function paintFrame (z) {
  const src = plate, iw = src.width || src.naturalWidth, ih = src.height || src.naturalHeight
  const s = Math.max(W / iw, H / ih) * z
  const w = W / s, h = H / s
  ctx.clearRect(0, 0, W, H)
  ctx.drawImage(src, (iw - w) / 2, (ih - h) / 2, w, h, 0, 0, W, H)
}

function draw () {
  if (calm.matches) return
  const p = clamp(scrollY / (stage.offsetHeight - innerHeight))
  if (Math.abs(p - last) < 1e-5) return
  last = p

  const a = span(p, 0, END)
  const z = Math.exp(Math.log(REACH) * (a * a * (1.55 - 0.55 * a)))   // eases off the wall, then an even walk forward
  const inside = a < 1
  const useCanvas = plate && z > 1.0005 && inside
  if (useCanvas) paintFrame(z)
  canvas.style.visibility = useCanvas ? 'visible' : 'hidden'
  frame.style.visibility = useCanvas || !inside ? 'hidden' : 'visible'
  if (!plate) frame.style.transform = z > 1.0005 ? `scale(${z})` : ''; else frame.style.transform = ''

  lines.style.transform = `scale(${1 + (z - 1) * 1.15})`
  const out = tall.matches ? 1.32 : 1.95
  lines.style.opacity = 1 - span(z, tall.matches ? 1.04 : 1.25, out)
  lines.style.visibility = z < out ? 'visible' : 'hidden'
  top.style.color = z > 1.85 && z < 3.6 ? 'var(--ink)' : ''
  sky.style.transform = `scale(${0.8 + 0.1 * Math.min(1, (z - 1) / (REACH - 1)) + 0.1 * span(p, END * .9, 1)})`

  mist.style.opacity = span(p, 0.72, 1)

  // the jet comes in on the same scroll and never quite stops
  const b = span(p, END - 0.03, 0.8), e = 1 - Math.pow(1 - b, 3)
  const drift = span(p, 0.6, 1)
  const on = b > 0 ? 'visible' : 'hidden'
  jet.style.visibility = soft.style.visibility = land.style.visibility = on
  jet.style.transform = `translate3d(${(1 - e) * 118 - drift * 5}vw, ${(1 - e) * -26 + drift * 3}vh, 0) scale(${0.62 + 0.38 * e})`
  const w = 1 - Math.pow(1 - span(p, END + 0.02, 0.76), 3)
  soft.style.transform = `translate3d(${(1 - w) * -60}vw,0,0)`
  land.style.transform = `translate3d(${(1 - w) * 90}vw,0,0)`
}

function mode () {
  root.classList.toggle('still', calm.matches)
  root.classList.toggle('js', !calm.matches)
  if (calm.matches) {
    lenis?.destroy(); lenis = null
    for (const el of [sky, frame, lines, top, jet, soft, land, canvas, mist]) el.removeAttribute('style')
    return
  }
  if (!lenis) lenis = new Lenis({ lerp: 0.095, anchors: true })
  size(); draw()
  const go = () => loadPlate()
  frameImg.complete ? go() : frameImg.addEventListener('load', go, { once: true })
}
mode()
calm.addEventListener('change', mode)
addEventListener('resize', () => { if (!calm.matches) { size(); loadPlate(); draw() } })
requestAnimationFrame(function tick (t) { lenis?.raf(t); draw(); requestAnimationFrame(tick) })

/* ---------- flight request: checks in the browser, sends nothing ---------- */
const form = $('form'), done = $('.done')
const F = Object.fromEntries(['seats', 'from', 'to', 'date', 'email'].map(k => [k, form.elements[k]]))
const iso = d => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10)
F.date.min = iso(new Date())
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
  msg ? F[k].setAttribute('aria-invalid', 'true') : F[k].removeAttribute('aria-invalid')
  return !msg
}
let tried = false
for (const k in F) F[k].addEventListener('input', () => {
  if (k === 'date') F.date.classList.toggle('set', !!F.date.value)
  done.textContent = ''
  if (tried) { check(k); if (k === 'from' && F.to.value) check('to') }
})
form.addEventListener('submit', ev => {
  ev.preventDefault(); tried = true
  const bad = Object.keys(F).filter(k => !check(k))
  if (bad.length) { done.textContent = ''; F[bad[0]].focus(); return }
  const day = new Date(F.date.value + 'T12:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })
  done.textContent = `${F.from.value.trim()} to ${F.to.value.trim()}, ${day}: everything checks out. Nothing was sent, because Halvane does not exist.`
  done.focus({ preventScroll: true })
})
