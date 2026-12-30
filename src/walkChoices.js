import './walkChoices.css'
import { Layers } from 'lucide'
import { tr } from './language.js'
import { sameIntent } from './offers.js'
import { slotKey } from './pocket.js'
import { walkPrompt } from './walkPrompt.js'

// The normal action is always first. Hold only matters when this particular
// target accepts more than one action. Nothing happens on opening the list.
export function walkChoices({ button, modal, show, icon, device, shortcut, prompt, describe, use, available }) {
  const extra = document.createElement('small')
  extra.hidden = true
  button.append(extra)
  const active = () => modal.open && modal.classList.contains('walkChoices')
  function sync(here) {
    const count = here?.more?.length ?? 0
    if (!count) {
      if (!extra.hidden) {
        extra.hidden = true
        extra.replaceChildren()
        delete extra.dataset.hint
      }
      return
    }
    if (extra.hidden) extra.hidden = false
    const hint = tr('Зажать', 'Hold')
    if (extra.dataset.hint !== hint) {
      extra.dataset.hint = hint
      extra.innerHTML = icon(Layers, 15)
      extra.append(hint)
    }
  }
  function open(origin) {
    if (!available()) return
    const current = prompt.action()
    if (!current?.more || !sameIntent(origin, current)) return
    const list = [current, ...current.more]
    const title = tr('Что сделать?', 'Choose an action')
    show(`<section class="walkOptions" data-device="${device()}">
      <h2>${icon(Layers, 18)}${title}</h2><div></div></section>`, 'walkChoices')
    modal.setAttribute('aria-label', title)
    const panel = modal.querySelector('.walkOptions > div')
    for (const [i, offer] of list.entries()) {
      const row = document.createElement('button')
      row.dataset.intent = offer.intent
      row.type = 'button'
      if (i < 10 && device() === 'keys') {
        const key = String((i + 1) % 10)
        row.setAttribute('aria-keyshortcuts', key)
        row.innerHTML = '<kbd>' + key + '</kbd>'
      }
      const label = document.createElement('span')
      walkPrompt(label, icon)(...describe(offer))
      row.append(label)
      row.onclick = () => {
        if (!active() || !modal.contains(row)) return
        modal.close()
        // Reacquire the actual target and supplies, including for a guest
        // whose session continued while this dialog was open.
        if (available()) use(offer)
      }
      panel.append(row)
    }
    panel.firstElementChild.focus({ preventScroll: true })
  }
  function key(e, k) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return
    const digit = slotKey(e)
    const list = [...modal.querySelectorAll('[data-intent]')]
    if (digit || k === 'e') {
      e.preventDefault()
      if (!e.repeat) (digit ? list[digit === '0' ? 9 : +digit - 1] : list.find(b => b === document.activeElement))?.click()
    } else if (k === 'home' || k === 'end') {
      e.preventDefault()
      list.at(k === 'home' ? 0 : -1)?.focus()
    } else if (k === 'arrowup' || k === 'arrowdown') {
      e.preventDefault()
      const at = list.indexOf(document.activeElement)
      const index = k === 'arrowup' ? Math.max(0, at) - 1 : at + 1
      list[(index + list.length) % list.length]?.focus()
    }
  }
  function start(key, frameTime) {
    const here = prompt.shown
    if (!here?.more) return use()
    shortcut.start(key, () => available() && use(here), () => open(here), frameTime)
  }
  // Keep a normal click for keyboard activation and for a single offer.
  // Capture the choice on pointer-down so a moving target can't swap it.
  let down
  button.onpointerdown = e => {
    if (e.button !== 0) return
    down = { origin: prompt.shown, id: e.pointerId, badge: extra.contains(e.target) }
    if (!down.origin?.more) return
    const press = down
    shortcut.start(e.pointerId, () => { press.tap = true }, () => open(press.origin))
  }
  function cancel(e) {
    if (down?.id !== e.pointerId || down.tap || down.cancelled) return
    down.cancelled = true
    shortcut.cancel(e.pointerId)
  }
  button.onpointermove = e => {
    // Capture can send a click back to the button after even a short
    // slide off its edge, including when there's only one action.
    if (down?.id !== e.pointerId || down.cancelled || e.pointerType === 'mouse') return
    const r = button.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) cancel(e)
  }
  button.onpointerleave = e => { if (e.buttons & 1) cancel(e) }
  button.onpointercancel = cancel
  button.onpointerup = e => {
    // A mouse click across the divider goes to the parent. Touch can
    // keep the original target even with a finger now over Hold.
    if (down?.id === e.pointerId && !down.cancelled) {
      const end = e.pointerType === 'mouse' ? e.target : document.elementFromPoint(e.clientX, e.clientY)
      if (!button.contains(end)) cancel(e)
      else if (down.origin?.more && extra.contains(end)) down.badge = true
    }
    shortcut.release(e.pointerId)
  }
  // A touch click is hit-tested again on release. After a hold it could
  // select a row underneath the finger or dismiss the new dialog.
  button.ontouchend = e => {
    if (e.cancelable && (down?.cancelled || down?.origin?.more && !down.tap)) e.preventDefault()
  }
  button.onclick = e => {
    const press = e.detail && down
    const badge = press?.badge || extra.contains(e.target)
    down = undefined
    if (!press) return badge ? open(prompt.shown) : use()
    if (press.cancelled || !press.origin || !available() || press.origin.more && !press.tap) return
    if (badge) open(press.origin)
    else use(press.origin)
  }
  return { active, key, start, sync }
}
