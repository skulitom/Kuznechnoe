import { hasReturnAddress } from './claimPlan.js'
import { useTime } from './busyPlan.js'
import { beamHitsStamp } from './carbonLight.js'
import { food, mealTime } from './foodPlan.js'
import { granitePlate } from './granitePlate.js'
import { tr } from './language.js'
import { loadHatch, loadHatchTarget, nearHatch } from './loadHatchPlan.js'
import { carbonLabel, drawPencil, pencilStrip } from './pencil.js'
import { benchLanding } from './returnVisit.js'

export const hatchLabel = act => act === 'open' ? tr('Открыть люк для проб', 'Open sample hatch')
  : tr('Рассмотреть гранит', 'Examine granite')
export const trainLabel = () => tr('На весовую · Уступ 7', 'Ride to the scales · Bench 7')
const failed = () => tr('Не удалось сохранить. Попробуй ещё раз.', 'Couldn’t save. Please try again.')

// The rider can keep the printed train until the end of this Tuesday.
// Never spend the ordinary bin ticket or affect a friend's pinned sheets.
export function ridePrint(s, bag, leaf, player, others, blocked) {
  if (s.mode !== 'walk' || !s.watch || leaf !== bag.calendar || !bag.trainReady(s.watch.day)) return
  if (blocked) return { error: blocked }
  const at = benchLanding(player, others.flatMap(p => p.told ? [p, p.told] : [p]))
  if (!at) return { error: tr('На весовой тесно. Поезд подождёт.', 'No room at the scales. The train will wait.') }
  if (!bag.punchTrain(s.watch.day, leaf)) return { error: failed() }
  return { at }
}

export function hatchPlay({ s, eye, offBy, sound }) {
  let day, timer = 0, reaching = 0
  function target() {
    if (!s.watch || s.offer || s.fling < Infinity || s.food && s.mealAge < mealTime[food(s.food)?.way]) return
    const part = loadHatchTarget(s, eye, offBy)
    if (part) return { ...part, act: s.loadOpen ? 'examine' : 'open' }
  }
  function open() {
    timer = 25
    s.loadOpen = true
    s.loadTouch = 1
    sound('clunk', loadHatch, .65)
  }
  function use(shown) {
    const part = target()
    if (!part || shown?.kind !== part.kind || shown.act !== part.act || day !== s.watch.day) return
    if (part.act === 'open') {
      s.use = { ...loadHatch, left: useTime }
      open()
    } else {
      timer = 25
      sound('clink', loadHatch, .5)
    }
    return part.act
  }
  function step(dt, others, turning, reduced, inspecting) {
    const near = s.mode === 'walk' && !turning && s.watch && nearHatch(s)
    const opened = s.loadOpen, lit = s.loadLit
    if (!near || day !== s.watch.day) {
      day = near ? s.watch.day : undefined
      timer = reaching = s.loadTouch = 0
      s.loadOpen = s.loadLit = false
      if (!near) return !!(opened || lit)
    }
    let hands = 0
    for (const friend of others) {
      const p = friend.told ?? friend
      if (!p.use || p.busy || p.hid || p.climbing || p.swimming || !nearHatch(p)) continue
      if (Math.hypot(p.use.x - loadHatch.x, p.use.y - loadHatch.y, p.use.z - loadHatch.z) < .015)
        hands |= 1 << friend.slot
    }
    if (hands & ~reaching) open()
    reaching = hands
    if (!inspecting) timer = Math.max(0, timer - dt)
    s.loadOpen = timer > 0
    s.loadLit = beamHitsStamp(s, eye, others, reduced, loadHatch, 0, nearHatch)
    const touch = s.loadTouch
    s.loadTouch = Math.max(0, touch - dt)
    if (touch > .42 && s.loadTouch <= .42) sound('clink', loadHatch, .4)
    return !!touch || opened !== s.loadOpen || lit !== s.loadLit
  }
  return { step, target, use }
}

export function openLoad({ s, bag, icon, modal, dialog, valid, sound }) {
  const pending = bag.loadPending
  const title = tr('Ровное · Гранит', 'Rovnoye · Granite')
  const layer = tr('Слой', 'Layer')
  const label = tr('Нацарапать метку', 'Scratch a mark')
  const buttons = ['I', 'II', 'III'].map((n, i) =>
    `<button data-layer="${i}" type="button" aria-label="${layer} ${n}">${n}</button>`).join('')
  dialog(`<section class="stoneTray">
    <h2>${title}</h2>
    <div class="loadFace">
      <div data-rock></div>
      <div data-engrave hidden>${pending ? carbonLabel(pending) : pencilStrip(icon, label)}</div>
    </div>
    <div class="loadBar"><div role="group" aria-label="${layer}">${buttons}</div>
      <span data-load-status role="status"></span>
      ${pending ? '' : `<button class="accent pill" data-load-send hidden>${tr('Вернуть пробу', 'Return sample')}</button>`}
    </div>
  </section>`, 'graniteTray')
  modal.setAttribute('aria-label', title)
  const tray = modal.querySelector('.stoneTray')
  const image = tray.querySelector('[data-rock]'), strip = tray.querySelector('[data-engrave]')
  const tabs = [...tray.querySelectorAll('[data-layer]')]
  const status = tray.querySelector('[data-load-status]'), send = tray.querySelector('[data-load-send]')
  const active = () => modal.open && modal.contains(tray) && valid() && pending === bag.loadPending
  let cut, origin
  const line = pending || drawPencil(strip, refresh)
  function refresh() {
    if (send) send.hidden = cut !== 2 || line.length === 0
    status.textContent = cut !== 2 ? tr('Повернуть срез', 'Turn the stone')
      : pending ? tr('Проба сдана', 'Sample returned') : !line.length ? label : ''
  }
  function show(i) {
    if (cut === i || !active()) return
    if (cut != null) sound('clink')
    cut = i
    const addressed = hasReturnAddress(bag)
    image.innerHTML = granitePlate(i, s.discoveries, addressed, bag.claim?.mark)
    tabs.forEach((tab, k) => tab.setAttribute('aria-pressed', String(i === k)))
    strip.hidden = i !== 2
    refresh()
    const scene = i === 0 ? 'sample' : i === 1 ? 'spill' : addressed ? 'granite' : 'blank-granite'
    if (!bag.knows(scene) && !bag.learn(scene, true)) status.textContent = failed()
  }
  tabs.forEach((tab, i) => { tab.onclick = () => show(i) })
  tray.onkeydown = e => {
    if (!['ArrowRight', 'ArrowLeft'].includes(e.key)) return
    e.preventDefault()
    show((cut + (e.key === 'ArrowRight' ? 1 : 2)) % 3)
    tabs[cut].focus({ preventScroll: true })
  }
  image.onpointerdown = e => {
    if (e.button !== 0 || origin) return
    image.setPointerCapture(e.pointerId)
    origin = { id: e.pointerId, x: e.clientX, cut }
  }
  image.onpointermove = e => {
    if (origin?.id !== e.pointerId) return
    const delta = (e.clientX - origin.x) / image.clientWidth
    show(Math.min(2, Math.max(0, origin.cut + Math.round(delta * 4))))
  }
  image.onlostpointercapture = e => { if (origin?.id === e.pointerId) origin = undefined }
  if (send) {
    send.onclick = () => {
      if (!active() || cut !== 2 || !line.length) return
      if (!bag.scratchLoad(line)) {
        status.textContent = failed()
        return
      }
      sound('clunk')
      modal.close()
    }
  }
  show(0)
  tabs[0].focus({ preventScroll: true })
}
