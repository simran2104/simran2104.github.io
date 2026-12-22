import { createStage } from './stage.js'

const $ = q => document.querySelector(q)
const stops = [...document.querySelectorAll('[data-stop]')]
const line = $('#line'), travelling = $('#travelling'), next = $('#next'), back = $('#back')
const index = id => Math.max(0, stops.findIndex(s => s.id === id))

// Set VITE_CONTACT_EMAIL in a .env file to show an email link at the Contact stop
const email = import.meta.env.VITE_CONTACT_EMAIL
if (email) {
  for (const box of document.querySelectorAll('[data-mail]')) {
    const a = box.querySelector('a')
    a.href = 'mailto:' + email; a.textContent = email
    box.hidden = false
  }
}

let at = index(location.hash.slice(1)), going = null, stage = null

line.innerHTML = stops.map((s, i) =>
  `<li class="${s.dataset.by || ''}"><a href="#${s.id}" data-i="${i}">${s.dataset.stop}</a></li>`).join('')
const links = [...line.querySelectorAll('a')]

function show(focus) {
  const target = going ?? at
  stops.forEach((s, i) => { s.hidden = going !== null || i !== at })
  links.forEach((a, i) => {
    if (i !== target) return a.removeAttribute('aria-current')
    a.setAttribute('aria-current', 'step')
    line.scrollTo({ left: a.parentNode.offsetLeft - (line.clientWidth - a.offsetWidth) / 2, behavior: 'smooth' })
  })
  back.disabled = target === 0
  next.disabled = target === stops.length - 1
  travelling.hidden = going === null
  if (going !== null) $('#nextstop').textContent = `Next stop: ${stops[going].dataset.stop}`
  else if (focus) { stops[at].scrollTop = 0; stops[at].querySelector('h1,h2').focus({ preventScroll: true }) }
}

// The 30-second version, at #quick so it can be sent as a link
const quick = $('#quick')
function openQuick() {
  if (quick.open) return
  if (going !== null) stage?.skip()
  quick.showModal()
  quick.scrollTop = 0
  $('#quickname').focus({ preventScroll: true })
  history.replaceState(null, '', '#quick')
  stage?.pause(true)
}
quick.addEventListener('close', () => {
  stage?.pause(false)
  history.replaceState(null, '', '#' + stops[going ?? at].id)
})

function go(to) {
  if (quick.open) quick.close()
  if (going !== null) { stage?.skip(); return }
  if (to < 0 || to >= stops.length || to === at) return
  history.replaceState(null, '', '#' + stops[to].id)
  const land = () => { at = to; going = null; show(true) }
  if (!stage) return land()
  going = to
  show()
  stage.travel(to, land)
}

document.addEventListener('click', e => {
  if (e.target.closest('[data-quick]')) return openQuick()
  if (e.target.closest('[data-close]')) return quick.close()
  const a = e.target.closest('a[data-i], [data-go]')
  if (!a) return
  e.preventDefault()
  go(a.dataset.i ? +a.dataset.i : index(a.dataset.go))
})
next.onclick = () => go(at + 1)
back.onclick = () => go(at - 1)
$('#skip').onclick = () => stage?.skip()
addEventListener('hashchange', () => location.hash === '#quick' ? openQuick() : go(index(location.hash.slice(1))))
addEventListener('keydown', e => {
  if (quick.open || e.altKey || e.ctrlKey || e.metaKey) return
  if (e.key === 'ArrowRight') go(at + 1)
  else if (e.key === 'ArrowLeft') go(at - 1)
  else if (e.key === 'Escape') stage?.skip()
})

// One scroll gesture is one stop. Long panels scroll first.
let lastWheel = 0, pull = 0
addEventListener('wheel', e => {
  if (quick.open) return
  if (e.timeStamp - lastWheel > 250) pull = 0
  lastWheel = e.timeStamp
  if (going !== null) { pull = null; return }
  if (pull === null || e.ctrlKey || e.target.closest('#line')) return
  const s = e.target.closest('[data-stop]')
  if (s && s.scrollHeight > s.clientHeight + 2) {
    const room = e.deltaY > 0 ? s.scrollHeight - s.clientHeight - s.scrollTop : s.scrollTop
    if (room > 2) { pull = null; return }
  }
  pull += e.deltaY
  if (Math.abs(pull) > 50) { const d = Math.sign(pull); pull = null; go(at + d) }
}, { passive: true })

let touch = null
addEventListener('touchstart', e => { touch = quick.open || e.target.closest('footer') ? null : e.touches[0] }, { passive: true })
addEventListener('touchend', e => {
  if (!touch || going !== null) return
  const t = e.changedTouches[0], dx = t.clientX - touch.clientX, dy = t.clientY - touch.clientY
  if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.6) go(at - Math.sign(dx))
}, { passive: true })

show()
if (location.hash === '#quick') openQuick()
createStage($('#scene'), $('#fade')).then(s => { s.place(at); s.pause(quick.open); stage = s }).catch(err => {
  // No WebGL: every stop still works over the painted background
  console.error(err)
  $('#scene').hidden = true
})
