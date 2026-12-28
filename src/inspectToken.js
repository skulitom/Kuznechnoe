import './inspectToken.css'
import { tr } from './language.js'
import { claimStamp } from './claimPaper.js'
import { readerTracks } from './readerTracks.js'

const tag = 'M14 61L62 10H160L209 61V187L165 232H56L14 187Z M111 32a11 11 0 1 0 .01 0'
const slot = 'M47 88h127v92l-22 22H69l-22-22Z'
const hammer = 'M-5 42L-4-27H-26L-20-44H17L35-34L12-27H5L4 42Z'
const ear = 'M-14 18C-34-2-17-32 6-27C27-23 31 1 13 12C2 19 10 28-6 27C-12 26-14 22-14 18ZM-12 2C-18-14 0-24 10-14Q22-5 6 4L0 14M-9 11C-13 6-6 3-8-1'

function foil(mark) {
  const traces = []
  readerTracks((points, r) => {
    traces.push(`<polyline points="${points.join(' ')}"/>
      <circle cx="${points.at(-2)}" cy="${points.at(-1)}" r="${r}" fill="#254840"/>`)
  })
  const ink = claimStamp(mark, 78, 168, .28)
  return `<g class="tagFoil">
    <g transform="translate(101 182) scale(.54 -.54)" stroke="#fbd37c" fill="none"
        stroke-linejoin="round" stroke-linecap="round" stroke-width="2.3">${traces.join('')}</g>
    ${ink ? `<circle cx="78" cy="168" r="10.3" fill="#f1d481"/>${ink}` : ''}
  </g>`
}

// Two sides of one solid tag. The cover slides up to the brass stop.
function brass(reverse, mark) {
  const name = reverse ? 'inside' : 'outside'
  const sides = `<path fill="url(#brass-${name})" fill-rule="evenodd" stroke="#ffefb7" stroke-width="1.7" d="${tag}"/>
    <path d="M21 65L65 17H157L202 65V184L162 225H59L21 184Z" stroke="#6c3a1b" stroke-width="2.1" fill="none"/>
    <path d="M23 68L67 20H155L200 67V182L160 222H61L23 182Z" stroke="#ffe5ac" stroke-width="1.2" fill="none"/>
    <circle cx="111" cy="43" r="14" stroke="#764524" stroke-width="4" fill="none"/>
    <path d="M97 45A14 14 0 0 0 125 45" stroke="#fee2a0" stroke-width="2.5" fill="none"/>`
  const rivets = [41, 181].flatMap(x => [73, 178].map(y => `<g transform="translate(${x} ${y})">
    <circle cy="2" r="4" fill="#fff5c3"/><circle r="4" fill="#774122"/>
    <path d="M-2 2L2-2" stroke="#e7b169" stroke-width="1.7"/></g>`)).join('')
  const pins = [59, 157].flatMap(x => [105, 120, 135, 150, 165].map(y =>
    `<path fill="#f5d281" d="M${x} ${y}h5v6h-5z"/>`)).join('')
  const lid = `<path d="${slot}" stroke="#764121" stroke-width="2" fill="url(#brass-${name})"/>
    <g transform="translate(111 136) rotate(-17) scale(.95)">
      <path d="${ear}" fill="none" stroke="#80502a" stroke-width="3.6" stroke-linecap="round"/>
      <rect x="-38" y="-12" width="10" height="26" rx="5" fill="#7b4321"/>
      <path d="M-52 0h12m-5-5 5 5-5 5" stroke="#7b4321" stroke-width="2" fill="none"/>
    </g>
    <rect x="76" y="177" width="70" height="16" rx="8" fill="#ffe8a3"/>
    <rect class="tagTrack" x="76" y="174.5" width="70" height="16" rx="8" fill="#4a2113"/>
    <rect x="78" y="180" width="66" height="11" rx="5.5" fill="#703c22"/>
    <g class="tagCatch">
      <rect x="78" y="176" width="32" height="15" rx="7" fill="#6c2415"/>
      <rect x="78" y="174" width="32" height="14" rx="7" fill="#ce4932" stroke="#802815"/>
      <path d="M81 179Q82 176 86 176H102Q106 176 107 179" fill="none" stroke="#ffac7d" stroke-linecap="round"/>
      <path d="M90 178v6m4-6v6m4-6v6" stroke="#8c2c1d" stroke-linecap="round" stroke-width="2"/>
      <path d="M91 179v5m4-5v5m4-5v5" stroke="#ff8e5f" stroke-linecap="round"/>
    </g>`
  const face = reverse ? `<path d="${slot}" fill="#352f27" stroke="#fff2ae" stroke-width="2"/>
    <rect x="58" y="97" width="105" height="80" rx="10" fill="#151f20"/>
    ${pins}
    <g class="tagContacts">
      <path d="M65 100h92v86l-10 10H75l-10-10Z" fill="#355b51" stroke="#b4bc76" stroke-width="1.4"/>
      <path d="M72 110H85L96 120M72 153H86L97 142M152 111H135L126 120M152 164H141L125 148M72 130H95M152 130H119" fill="none" stroke="#abbb74" stroke-width="1.3"/>
      <rect x="93" y="113" width="36" height="47" rx="12" fill="#112829" stroke="#d6bf71" stroke-width="1.7"/>
      <g transform="translate(112 136) scale(.45)" fill="none" stroke="#e8edb9" stroke-width="3.4" stroke-linecap="round">
        <path d="${ear}"/>
        <path d="M-31 -8v16" stroke-width="7"/>
      </g>
      ${foil(mark)}
      <circle class="tagIndicator" cx="111" cy="154" r="3" fill="#b4ffe8"/>
    </g>
    <g class="tagLid">${lid}</g>` :
    `<g transform="translate(111 114)" fill="#734021" stroke="#ffdfa1" stroke-width="1.1">
      <path d="${hammer}" transform="rotate(46)"/><path d="${hammer}" transform="rotate(-46) scale(-1 1)"/>
    </g>
    <path d="M51 163H171M68 204H154" stroke="#854820" stroke-width="1.8"/>
    <text x="111" y="196" text-anchor="middle" font-family="monospace" font-size="35" letter-spacing="1" font-weight="bold" fill="#5b321e">7–20</text>`
  return `<svg class="tagSide ${name}" viewBox="0 0 222 244" aria-hidden="true">
    <defs><linearGradient id="brass-${name}" x2=".88" y2=".98">
      <stop stop-color="#845126"/><stop offset=".16" stop-color="#f5d277"/><stop offset=".36" stop-color="#ffc66c"/>
      <stop offset=".58" stop-color="#b57335"/><stop offset=".81" stop-color="#e7a14d"/><stop offset="1" stop-color="#865322"/>
    </linearGradient></defs>
    ${sides}${rivets}${face}
    <path d="M39 54l36-30M47 50l8-6M21 101l29-30M39 133l-6 6M196 146l-8 8M98 224l21-14M145 219l25-22" stroke="#ffedc8" stroke-opacity=".5" fill="none"/>
  </svg>`
}

const profile = `<svg class="tagProfile" viewBox="0 0 380 320" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <g stroke="#b4d7c7" stroke-width="2">
    <path fill="#244442" d="M48 317Q123 294 127 263L125 240Q84 192 83 127C82 59 127 17 201 20Q295 21 298 121L294 140L313 177Q316 185 296 187L298 198L293 204L295 212L288 218Q294 247 266 248L231 249L238 282L327 317"/>
    <path d="M85 164Q117 105 208 103Q262 102 297 86M93 192Q135 155 174 157M100 205Q139 180 174 178M246 246L221 236M236 281L232 314M285 147L267 147"/>
    <path d="${ear}" transform="translate(202 163) scale(1.4)"/>
    <path d="M125 262L152 284L232 314M81 302L123 313"/>
  </g>
  <g class="tagGraft">
    <rect x="142" y="142" width="21" height="47" rx="10" fill="#ebb364" stroke="#fbdf98" stroke-width="2"/>
    <path d="M150 152V179" stroke="#335c52" stroke-width="5"/>
    <circle cx="150" cy="163" r="3" fill="#83ffde"/>
  </g>
  <circle class="tagPulse" cx="152" cy="165" r="14" stroke="#85f4dc"/>
  <path class="tagCircuit" d="M151 163L131 130V106L159 78H190L206 62H238L260 84V104L282 126" stroke="#85f4dc" stroke-width="3"/>
</svg>`

// Join the two plates. A rim remains visible when the tag is edge-on.
function rim() {
  const corners = [[14, 61], [62, 10], [160, 10], [209, 61], [209, 187], [165, 232], [56, 232], [14, 187]]
  return corners.map(([x, y], i) => {
    const [u, v] = corners[(i + 1) % corners.length]
    return `<i style="left:${x / 222 * 100}%;top:${y / 244 * 100}%;width:${Math.hypot(u - x, v - y) / 222 * 100}%;
      transform:translateY(-50%) rotateZ(${Math.atan2(v - y, u - x)}rad) rotateX(90deg)"></i>`
  }).join('')
}

export function inspectToken({ panel, bag, equip, reduced }) {
  const calm = reduced || matchMedia('(prefers-reduced-motion: reduce)').matches
  const paper = panel.querySelector('.inspectPaper'), stage = panel.querySelector('.inspectStage')
  const surface = stage.querySelector('canvas'), dock = panel.querySelector('.inspectDock')
  paper.hidden = false
  paper.setAttribute('aria-hidden', 'false')
  paper.classList.add('tokenPaper')
  paper.innerHTML = `<div class="tokenDisc">${brass(false)}${rim()}${brass(true, bag.claim?.mark)}</div>`
  const disc = paper.firstElementChild, latch = disc.querySelector('.tagCatch')
  const track = disc.querySelector('.tagTrack')
  disc.classList.toggle('still', calm)
  disc.classList.toggle('unsealed', !!bag.tokenOpen)
  const initialYaw = bag.tokenOpen && !bag.linked ? Math.PI : 0
  const strip = document.createElement('aside')
  strip.className = 'tokenAction'
  strip.setAttribute('role', 'status')
  strip.hidden = true
  dock.prepend(strip)
  let clear = false, switched = false, sliding, animation, timer, current, lastView, disposed = false

  function controls(next) {
    if (disposed || next === current) return
    current = next
    const active = next === 'latch'
    latch.setAttribute('tabindex', active ? '0' : '-1')
    latch.setAttribute('aria-disabled', String(!active))
    if (surface.style) surface.style.cursor = ''
    strip.hidden = !next || active
    strip.replaceChildren()
    if (!next || active) return
    if (next === 'worn') strip.textContent = tr('На связи · 7–20', 'Connected · 7–20')
    else if (next === 'fitting') strip.textContent = tr('Проверка слуха. Слышите этот текст?', 'Hearing test. Can you hear this sentence?')
    else if (next === 'failed') strip.textContent = tr('Не удалось сохранить. Попробуй ещё раз.', 'Couldn’t save. Please try again.')
    else if (next === 'opening') strip.textContent = tr('Щёлк.', 'Click.')
    else {
      const button = document.createElement('button')
      button.type = 'button'
      button.setAttribute('aria-keyshortcuts', 'E')
      button.setAttribute('data-install-chip', '')
      button.textContent = tr('Закрепить за ухом', 'Attach behind ear') + ' · E'
      button.onclick = () => { if (button.parentNode === strip) act() }
      strip.append(button)
    }
  }

  function refresh() {
    if (animation || switched || disposed) return
    controls(!bag.hasToken ? '' : bag.neural ? 'worn' : !clear ? '' : bag.tokenOpen ? 'attach' : 'latch')
  }

  function wait(ms) {
    switched = true
    timer = setTimeout(() => {
      animation?.remove()
      animation = null
      switched = false
      if (lastView) draw(lastView)
    }, ms)
  }

  function act() {
    if (!clear || disposed || switched || !bag.hasToken || bag.neural || !panel.closest('dialog')?.open) return
    if (current === 'latch' && !bag.tokenOpen) {
      if (!bag.studyToken()) {
        controls('failed')
        return wait(1300)
      }
      disc.classList.add('unsealed')
      controls('opening')
      wait(calm ? 450 : 560)
    } else if (current === 'attach' && bag.tokenOpen) {
      if (!equip()) {
        controls('failed')
        return wait(1300)
      }
      if (disposed) return
      stage.insertAdjacentHTML('beforeend', profile)
      animation = stage.lastElementChild
      animation.classList.toggle('still', calm)
      controls('fitting')
      wait(calm ? 1350 : 2450)
    }
  }

  function draw(view) {
    if (disposed) return
    lastView = view
    const { pitch, zoom, panX, panY } = view
    const yaw = view.yaw + initialYaw
    paper.style.transform = `translate(${panX * 100}%, ${panY * 100}%) scale(${zoom})`
    disc.style.transform = `rotateX(${-pitch}rad) rotateY(${yaw}rad)`
    clear = -Math.cos(yaw) * Math.cos(pitch) >= .7
    if (clear && zoom > 1.25) {
      const part = (bag.tokenOpen ? disc.querySelector('.tagIndicator') : latch).getBoundingClientRect()
      const rect = stage.getBoundingClientRect()
      clear = part.right > rect.left && part.left < rect.right && part.bottom > rect.top && part.top < rect.bottom
    }
    refresh()
  }

  latch.setAttribute('role', 'button')
  latch.setAttribute('aria-label', tr('Красная защёлка', 'Red catch'))
  latch.closest?.('svg')?.removeAttribute('aria-hidden')

  // Keep the hit area attached to the projected brass face through pan and zoom.
  function underPointer(e, box) {
    const pad = e.pointerType === 'touch' ? 19 : 10
    return Math.abs(e.clientX - (box.left + box.right) / 2) <= box.width / 2 + pad &&
      Math.abs(e.clientY - (box.top + box.bottom) / 2) <= box.height / 2 + pad
  }
  function release() {
    sliding = null
    latch.style.removeProperty('transition')
    latch.style.removeProperty('transform')
  }
  function drag(e) {
    if (sliding && (!surface.hasPointerCapture(sliding.id) ||
        e.type === 'pointerdown' && e.pointerId === sliding.id)) release()
    if (e.type === 'pointermove' && !sliding && !e.buttons && current === 'latch' && surface.style)
      surface.style.cursor = underPointer(e, latch.getBoundingClientRect()) ? 'pointer' : ''
    if (e.type === 'pointerdown') {
      if (sliding || e.button || current !== 'latch' || !e.isPrimary || e.shiftKey) return
      const box = latch.getBoundingClientRect(), rail = track.getBoundingClientRect()
      const x = box.left + box.width / 2, y = box.top + box.height / 2
      if (!underPointer(e, box)) return
      const dx = rail.left + rail.right - 2 * x, dy = rail.top + rail.bottom - 2 * y
      sliding = { id: e.pointerId, x: e.clientX, y: e.clientY, dx, dy, t: 0, tap: true }
      surface.setPointerCapture(e.pointerId)
      latch.style.transition = 'none'
    }
    if (sliding?.id !== e.pointerId) return
    e.stopImmediatePropagation()
    if (e.type === 'pointermove') {
      const { x, y, dx, dy } = sliding
      const t = ((e.clientX - x) * dx + (e.clientY - y) * dy) / Math.max(1, dx * dx + dy * dy)
      if (Math.hypot(e.clientX - x, e.clientY - y) > (e.pointerType === 'touch' ? 10 : 5)) sliding.tap = false
      sliding.t = Math.max(0, Math.min(1, t))
      latch.style.transform = `translateX(${sliding.t * 34}px)`
    } else if (e.type !== 'pointerdown') {
      const done = e.type === 'pointerup' && (sliding.t >= .65 ||
        sliding.tap && underPointer(e, latch.getBoundingClientRect()))
      release()
      if (done && current === 'latch') act()
    }
  }
  const events = ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'lostpointercapture']
  for (const name of events) surface.addEventListener(name, drag, true)
  return {
    draw,
    key(k) {
      if (current === 'latch') {
        if (document.activeElement !== latch || (k !== 'enter' && k !== ' ')) return false
        surface.focus?.({ preventScroll: true })
      } else if (k !== 'e' && k !== 'KeyE') return false
      act()
      return true
    },
    dispose() {
      disposed = true
      clearTimeout(timer)
      for (const name of events) surface.removeEventListener(name, drag, true)
      strip.remove()
      animation?.remove()
      disc.remove()
      paper.setAttribute('aria-hidden', 'true')
      paper.classList.remove('tokenPaper')
      paper.style.removeProperty('transform')
    },
  }
}
