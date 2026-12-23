// Date picker for the flight request: a modal dialog holding one month as an ARIA grid.
const pad = n => String(n).padStart(2, '0')
export const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) }
const say = (d, o) => d.toLocaleDateString('en-GB', o)
const add = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
const addMonths = (d, n) => {
  const last = new Date(d.getFullYear(), d.getMonth() + n + 1, 0).getDate()
  return new Date(d.getFullYear(), d.getMonth() + n, Math.min(d.getDate(), last))
}

export function calendar ({ button, input, dialog }) {
  const title = dialog.querySelector('.cal-month'), body = dialog.querySelector('tbody')
  const [back, on] = dialog.querySelectorAll('.cal-step')
  let at                                   // the day that holds focus, and so the month on show
  const today = () => parse(iso(new Date()))
  const floor = d => d < today() ? today() : d

  function render (focus) {
    const now = iso(today()), first = new Date(at.getFullYear(), at.getMonth(), 1)
    const start = add(first, -((first.getDay() + 6) % 7))
    title.textContent = say(at, { month: 'long', year: 'numeric' })
    back.setAttribute('aria-disabled', iso(first) <= now)
    body.replaceChildren(...Array.from({ length: 6 }, (_, r) => {
      const tr = document.createElement('tr')
      for (let c = 0; c < 7; c++) {
        const d = add(start, r * 7 + c), k = iso(d), td = document.createElement('td')
        tr.append(td)
        if (d.getMonth() !== at.getMonth()) continue
        td.textContent = d.getDate()
        td.dataset.day = k
        td.setAttribute('role', 'gridcell')
        td.setAttribute('aria-label', say(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))
        td.setAttribute('aria-selected', k === input.value)
        if (k < now) td.setAttribute('aria-disabled', 'true')
        if (k === now) td.setAttribute('aria-current', 'date')
        td.tabIndex = k === iso(at) ? 0 : -1
      }
      return tr
    }))
    if (focus) body.querySelector('[tabindex="0"]').focus({ preventScroll: true })
  }

  // sits under the field where there is room, otherwise wherever it fits whole
  function place () {
    const f = button.getBoundingClientRect(), w = dialog.offsetWidth, h = dialog.offsetHeight, gap = 12
    const vw = document.documentElement.clientWidth, vh = innerHeight
    let top = f.bottom + gap
    if (top + h > vh - gap) top = f.top - gap - h >= gap ? f.top - gap - h : Math.max(gap, vh - gap - h)
    dialog.style.left = Math.max(gap, Math.min(f.left, vw - w - gap)) + scrollX + 'px'
    dialog.style.top = top + scrollY + 'px'
  }
  function open () {
    at = floor(input.value ? parse(input.value) : today())
    render(false)
    dialog.style.top = scrollY + 'px'        // showModal moves focus, which would otherwise scroll the page
    dialog.showModal(); place(); render(true)
    button.setAttribute('aria-expanded', 'true')
  }
  function pick (k) {
    if (!k || k < iso(today())) return
    input.value = k
    button.textContent = say(parse(k), { day: 'numeric', month: 'short', year: 'numeric' })
    button.classList.add('set')
    button.setAttribute('aria-label', `Date of departure, ${say(parse(k), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}`)
    dialog.close()
    input.dispatchEvent(new Event('input', { bubbles: true }))
  }
  const step = n => { at = floor(addMonths(at, n)); render(false) }

  button.addEventListener('click', open)
  back.addEventListener('click', () => { if (back.getAttribute('aria-disabled') !== 'true') step(-1) })
  on.addEventListener('click', () => step(1))
  body.addEventListener('click', e => pick(e.target.closest('td')?.dataset.day))
  body.addEventListener('keydown', e => {
    const wd = (at.getDay() + 6) % 7
    const to = {
      ArrowLeft: () => add(at, -1), ArrowRight: () => add(at, 1), ArrowUp: () => add(at, -7), ArrowDown: () => add(at, 7),
      Home: () => add(at, -wd), End: () => add(at, 6 - wd),
      PageUp: () => addMonths(at, e.shiftKey ? -12 : -1), PageDown: () => addMonths(at, e.shiftKey ? 12 : 1)
    }[e.key]
    if (to) { e.preventDefault(); at = floor(to()); render(true) }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(iso(at)) }
  })
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close() })
  dialog.addEventListener('close', () => { button.setAttribute('aria-expanded', 'false'); button.focus({ preventScroll: true }) })
  addEventListener('resize', () => dialog.open && place())
}
