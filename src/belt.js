import './belt.css'
import { Backpack, Hand, Layers, X } from 'lucide'
import { itemPicture } from './craftMaterials.js'
import { pockets, quickItems } from './items.js'
import { frontItem, itemLabel, layers, portionLabel, portions, stackLabel } from './stackView.js'
import { heldItem } from './pocket.js'
import { garmentArt } from './equipmentPortrait.js'
import { tr } from './language.js'

// The things you carry, along the bottom of a walk. It comes up when something
// changes and goes away by itself, so nothing covers the view for long. It has
// all that has a number, plus anything in hand or just picked up. On touch,
// keep the last unnumbered item within reach even after putting it away.
export function makeBelt({ root, s, bag, icon, touch, pick, chooseStack, device = () => touch() ? 'touch' : 'keys', reduced = () => false, uses = () => [], openBag }) {
  let lastHeld, timer, drawn, trigger, recent, finger, over, opened = false, gains = {}
  const visible = () => root.classList.contains('show')
  const clothing = item => item?.wear && garmentArt(item.id, bag.jacketSlot, bag.hasLayer(item.id))
  function release() {
    over?.classList.remove('over')
    root.classList.remove('sliding')
    over = finger = undefined
  }
  // The backpack has its own space. On narrow touch screens only the
  // shortcut strip scrolls. Keep a deliberate swipe through count updates.
  function revealHand(left = 0, follow = true) {
    const row = root.querySelector('.beltItems')
    if (!row || !(row.scrollWidth > row.clientWidth)) return
    const hand = follow && (row.querySelector('[aria-pressed=true]') ?? row.querySelector('em')?.closest('button'))
    if (hand && (hand.offsetLeft < left || hand.offsetLeft + hand.offsetWidth > left + row.clientWidth))
      left = hand.offsetLeft - (row.clientWidth - hand.offsetWidth) / 2
    row.scrollLeft = left
  }
  function expanded(manual) {
    const opening = manual && !opened
    opened = manual
    root.classList.toggle('expanded', manual)
    if (opening && touch()) revealHand()
    if (!trigger) return
    trigger.setAttribute('aria-expanded', visible())
    button(trigger)
  }
  function hide() {
    release()
    clearTimeout(timer)
    root.classList.remove('show')
    expanded(false)
    gains = {}
    drawn = ''
  }
  // Another surface can take a pending capture before the backpack
  // gets a move or a loss event. Don't leave the bar waiting for that up.
  function checkCapture() {
    if (finger != null && !trigger.hasPointerCapture(finger)) hide()
  }
  // Buying or receiving an item need not put it into the hand. If the
  // stack shows a different item, show the actual pickup beside the hand.
  function receipt(items) {
    const tucked = items.flatMap(place => place.items.filter(i => i.id !== place.id && gains[i.id]))
    if (!tucked.length) return ''
    const amount = tucked.reduce((n, i) => n + gains[i.id], 0)
    const labels = tucked.map(i => '+' + gains[i.id] + ' ' + itemLabel(i)).join(', ')
    const pictures = tucked.slice(0, 3).map(i => itemPicture(i.id) || icon(i.shape, 20)).join('')
    const only = tucked.length === 1 ? tucked[0] : null
    const name = only ? `<strong>${itemLabel(only)}</strong>` : ''
    const hint = only?.key && device() === 'keys' ? `<small>${tr('Зажмите', 'Hold')} <kbd>${only.key}</kbd></small>` : ''
    return `<div class="beltPickup" role="status" title="${labels}" aria-label="${labels}">+${amount}${pictures}${name}${hint}</div>`
  }
  function caption(place, incoming) {
    if (!place) return incoming && `<div class="beltLead">${incoming}</div>`
    const item = frontItem(place), group = place.items
    const amount = item.count == null ? '' : ' ×' + item.count
    const position = group.length > 1 ? `<small>${icon(Layers, 14)} ${group.indexOf(item) + 1} / ${group.length}</small>` : ''
    const key = device() === 'pad' ? 'LB / RB' : device() === 'keys' && place.key
    const hint = !incoming && position && key ? `<small>${tr('Зажмите', 'Hold')} <kbd>${key}</kbd></small>` : ''
    const arrows = !incoming && position && device() === 'keys' ? '<kbd>[</kbd><kbd>]</kbd>' : ''
    return `<div class="beltLead">${icon(Hand, 15)}<strong>${itemLabel(item)}${amount}</strong>${position}${arrows}${hint}${incoming}</div>`
  }
  function draw(manual = opened) {
    const all = quickItems(s, bag).filter(i => i.count !== 0 || i.held)
    const gained = item => item.items.some(i => gains[i.id])
    const loose = all.filter(i => !i.key)
    recent = touch() ? (loose.find(i => i.held) ?? loose.find(i => i.slot === recent))?.slot : undefined
    const items = all.filter(i => i.key || i.held || gained(i) || i.slot === recent), more = all.length - items.length, ways = uses(manual)
    if (!all.length && !ways.length && !touch()) {
      root.innerHTML = ''
      return false
    }
    const look = JSON.stringify([items.map(i => [i.id, i.key, i.count, i.held, i.name, i.rest,
      i.items.map(member => [member.id, member.count, gains[member.id]])]), more, device(), ways.map(u => [u.key, u.name])])
    if (look === drawn) return
    const active = items.find(item => item.held), next = active?.id
    const changed = next !== lastHeld
    const swapped = next && changed && !reduced()
    const left = finger == null ? root.querySelector('.beltItems')?.scrollLeft ?? 0 : undefined
    lastHeld = next
    root.classList.toggle('still', reduced())
    drawn = look
    root.setAttribute('aria-label', tr('Предметы', 'Items'))
    root.innerHTML = caption(active, receipt(items)) + (ways.length ? `<div class="uses">${ways.map(({ key, shape, name }, n) =>
      `<button data-use="${n}" aria-label="${name}">${touch() ? '' : `<kbd>${key}</kbd>`}${icon(shape, 16)}${name}</button>`).join('')}</div>` : '') +
      '<div class="things"><div class="beltItems">' + items.map(item => {
        const { id, slot, key, shape, colour, held } = item, more = gains[id]
        const front = frontItem(item), mixed = item.items.length > 1
        const count = mixed ? front.count : item.count
        const label = (mixed ? stackLabel(item) : itemLabel(item)) + (count == null ? '' : ', ' + count) + portionLabel(front)
        return `<button ${held && swapped ? 'class="swapped"' : ''} data-item="${id}" data-slot="${slot}" aria-pressed="${held}" title="${label}" aria-label="${label}"
        ${mixed ? 'data-stack aria-haspopup="dialog"' : ''} ${touch() || !key ? '' : `aria-keyshortcuts="${key}"`} ${colour ? `style="--paint:${colour}"` : ''}>
        ${key ? `<kbd>${key}</kbd>` : ''}${clothing(item) || itemPicture(id) || icon(shape, 22)}${layers(item, icon)}${portions(front)}
        ${count === null ? '' : `<span>${count}</span>`}${more ? `<em>+${more}</em>` : ''}</button>`
      }).join('') + '</div>' +
      (touch() || more ? `<button data-bag aria-haspopup="dialog" aria-label="${tr('Открыть инвентарь', 'Open inventory')}">${icon(Backpack, 20)}${more ? '+' + more : ''}</button>` : '') + '</div>'
    if (left != null) revealHand(left, changed || !visible())
  }
  function show(ms = 2400, gained, manual = false) {
    if (s.mode !== 'walk') return
    gains = gained || {}
    if (draw(manual) === false) return hide()
    root.classList.add('show')
    expanded(manual)
    clearTimeout(timer)
    // Only automatic glimpses time out. A player who opened the bar
    // may still be looking through the items or scrolling the row.
    if (finger == null && !manual) timer = setTimeout(hide, ms)
  }
  function choose(b) {
    if (!b) return
    // Space should jump again, not press this button.
    b.blur()
    if (b.dataset.use) uses(opened)[b.dataset.use]?.run()
    else if (b.dataset.stack != null && chooseStack) chooseStack(b.dataset.slot)
    else if (b.dataset.item) pick(b.dataset.item)
    else {
      hide()
      openBag()
    }
  }
  root.onclick = e => choose(e.target.closest('button'))
  // A tap keeps the bar open. Or slide straight from the backpack to an item
  // and let go there. Keep that finger out of the walk and off the use buttons.
  function bind(b, beforeOpen) {
    if (finger != null) hide()
    trigger = b
    expanded(opened)
    const under = e => document.elementFromPoint(e.clientX, e.clientY)?.closest('button')
    const item = target => root.contains(target) && target.closest('.things')
    b.onpointerdown = e => {
      checkCapture()
      if (e.button || finger != null) return
      e.preventDefault()
      b.setPointerCapture(e.pointerId)
      finger = e.pointerId
      if (!opened) {
        // While sliding, all cells must be within reach of one finger.
        root.classList.add('sliding')
        beforeOpen()
        show()
      }
      clearTimeout(timer)
    }
    b.onpointermove = e => {
      checkCapture()
      if (finger !== e.pointerId) return
      const target = under(e)
      if (over === target) return
      over?.classList.remove('over')
      over = item(target) ? target : null
      over?.classList.add('over')
    }
    b.onpointerup = e => {
      checkCapture()
      if (finger !== e.pointerId) return
      const target = under(e)
      release()
      if (target === b && !opened) show(0, {}, true)
      else if (item(target)) {
        hide()
        choose(target)
      } else hide()
    }
    b.onpointercancel = b.onlostpointercapture = e => {
      if (finger === e.pointerId) hide()
    }
    b.oncontextmenu = e => e.preventDefault()
    b.onclick = e => {
      if (e.detail) return
      if (opened) return hide()
      beforeOpen()
      show(0, {}, true)
    }
  }
  // The button on a touchscreen shows what is in your hand. This runs on
  // every step. Only assemble the inventory when the picture changes.
  function button(b) {
    const look = opened ? 'close' : s.food || heldItem(s) || 'bag'
    if (b.dataset.look === look) return
    const held = !opened && look !== 'bag' && pockets(s, bag).find(i => i.held)
    b.dataset.look = look
    b.innerHTML = clothing(held) || (held && itemPicture(held.id)) || icon(opened ? X : held?.shape ?? Backpack)
    b.style.setProperty('--paint', held?.colour ?? '')
  }
  return {
    show,
    hide,
    bind,
    button,
    // Called up by hand, not by itself.
    get opened() { return opened },
    sync() {
      checkCapture()
      if (!visible()) return
      if (s.mode !== 'walk' || draw() === false) hide()
    },
  }
}
