import { story } from './gameMode.js'
import { tr } from './language.js'
import { copiedChalk, keyCount, keyInterval, observerFace, radioAt, returnedSignal } from './observerPlan.js'

export function writerRadioTarget(s, eye, offBy) {
  if (s.wallChalk?.strip !== 'joined' || !story() || !copiedChalk(s) || s.mode !== 'walk' ||
      s.target || s.seat || s.ride || s.jump || s.wave || s.swimming || s.onShoulders || s.hold ||
      s.cast || s.binoculars || s.climb) return
  const dx = s.x - radioAt.x, dz = s.z - radioAt.z
  if (dx * dx + dz * dz > 5.76 || dx * Math.sin(observerFace) + dz * Math.cos(observerFace) < -.08) return
  const distance = Math.hypot(dx, dz, eye() - radioAt.y)
  if (distance > 2.4) return
  const off = offBy(radioAt)
  if (off < .05 + Math.atan2(.21, distance)) return { kind: 'writerRadio', what: 'keys', at: radioAt, off }
}

export function radioCaption(signal, answered) {
  if (answered) return tr(
    'В 05:59 я услышал твой стук. Клавиши запали в ' + signal.time + '. Ложку я завернул в тряпку. Стакан всё равно звякнул дважды.',
    'I heard you at 05:59. The keys went down at ' + signal.time + '. I wrapped the spoon in a rag. The glass still rang twice.')
  if (signal) return tr(
    signal.time + ' · Клавиши останутся так до утра. В 06:14 послушай у календаря.',
    signal.time + ' · The keys will stay down overnight. Listen by the calendar at 06:14.')
  return tr('Клавиша внизу — стук. Вверху — пауза. Я буду слушать в 05:59.',
    'Down for a knock. Up for a pause. I’ll be listening at 05:59.')
}

export function openWriterRadio({ s, bag, modal, walkDialog, valid, sound }) {
  const day = s.watch.day, answered = !!returnedSignal(s)
  let mark = bag.wallChalk, keys = mark.signal?.keys ?? 0
  const title = tr('Приёмник без батареек', 'The batteryless radio')
  const buttons = Array.from({ length: keyCount }, (_, i) =>
    `<button type="button" data-band-key aria-label="${tr('Клавиша ', 'Key ')}${i + 1}" ${answered ? 'disabled' : ''}>
      <i></i>${i + 1}</button>`).join('')
  walkDialog(`<h2>${title}</h2>
    <div class="bandBox">
      <div class="bandKeys" role="group" aria-label="${tr('Ритм стука', 'Knock pattern')}">${buttons}</div>
      <div class="bandScale" aria-hidden="true"><b>05:59</b><b>06:00</b><b>06:01</b><i></i></div>
      <div class="bandGrille" aria-hidden="true"><i></i><i></i></div>
    </div>
    <p data-radio-note aria-live="polite"></p>
    <div class="bandActions">
      <button type="button" data-listen>${tr('Послушать', 'Listen')}</button>
      ${answered ? '' : `<button type="button" data-transmit>${tr('Оставить до утра', 'Leave until morning')}</button>`}
    </div>`, 'writerRadio')
  modal.setAttribute('aria-label', title)
  const panel = modal.querySelector('.bandBox')
  const rows = [...panel.querySelectorAll('[data-band-key]')]
  const note = modal.querySelector('[data-radio-note]')
  const listen = modal.querySelector('[data-listen]'), leave = modal.querySelector('[data-transmit]')
  const current = () => panel.isConnected && modal.open && day === s.watch.day && mark === bag.wallChalk && valid()
  let timer, active
  listen.setAttribute('aria-pressed', 'false')
  function stop() {
    clearTimeout(timer)
    active?.removeAttribute('data-beat')
    panel.style.removeProperty('--needle')
    listen.setAttribute('aria-pressed', 'false')
  }
  function refresh() {
    rows.forEach((row, i) => row.setAttribute('aria-pressed', String(!!(keys & 1 << i))))
    listen.disabled = !keys
    if (leave) leave.disabled = !keys || keys === mark.signal?.keys
    note.textContent = radioCaption(keys === mark.signal?.keys && mark.signal, answered)
  }
  rows.forEach((row, i) => {
    row.onclick = () => {
      if (answered || !current()) return
      stop()
      keys ^= 1 << i
      sound('plasticTap')
      refresh()
    }
  })
  listen.onclick = () => {
    if (!current() || !keys) return
    if (listen.getAttribute('aria-pressed') === 'true') return stop()
    listen.setAttribute('aria-pressed', 'true')
    let i = 0
    function beat() {
      active?.removeAttribute('data-beat')
      if (!current() || i === keyCount) return stop()
      active = rows[i]
      active.setAttribute('data-beat', '')
      panel.style.setProperty('--needle', (i + .5) * 100 / keyCount + '%')
      if (keys & 1 << i) sound('knock')
      i++
      timer = setTimeout(beat, keyInterval * 1000)
    }
    beat()
  }
  if (leave) leave.onclick = () => {
    if (!current() || leave.disabled) return
    stop()
    if (!bag.leaveSignal(s.watch, keys)) {
      note.textContent = tr('Не удалось сохранить. Попробуй ещё раз.', 'Couldn’t save the pattern. Try again.')
      return
    }
    mark = bag.wallChalk
    sound('lid')
    refresh()
    listen.focus()
  }
  refresh()
}
