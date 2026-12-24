import './belt.css'
import { Backpack, Ellipsis } from 'lucide'
import { carried } from './items.js'
import { heldItem } from './pocket.js'
import { tr } from './language.js'

// The things you carry, along the bottom of a walk. It comes up when something
// changes and goes away by itself, so nothing covers the view for long. A whole
// shopping bag would, so only some of it is shown.
const mostFood = 4
export function makeBelt({ root, s, bag, icon, touch, pick, openBag }) {
  let timer, drawn, opened = false, gains = {}
  const visible = () => root.classList.contains('show')
  function hide() {
    clearTimeout(timer)
    root.classList.remove('show')
    opened = false
    gains = {}
    drawn = ''
  }
  function draw() {
    const all = carried(s, bag).filter(i => i.count !== 0 || i.held)
    // What is in the hand, then the latest shopping.
    const fresh = Object.keys(gains), rank = i => i.held ? fresh.length : fresh.indexOf(i.id)
    const shopping = all.filter(i => i.food).sort((a, b) => rank(b) - rank(a)).slice(0, mostFood)
    const items = all.filter(i => !i.food || shopping.includes(i)), more = all.length - items.length
    const look = JSON.stringify([items.map(i => [i.id, i.key, i.count, i.held, i.name]), more, gains])
    if (look === drawn) return
    drawn = look
    root.setAttribute('aria-label', tr('Предметы', 'Items'))
    root.innerHTML = items.map(({ id, key, shape, name, colour, count, held }) =>
      `<button data-item="${id}" aria-pressed="${held}" title="${name}" aria-label="${name}${count === null ? '' : ', ' + count}"
        ${touch() ? '' : `aria-keyshortcuts="${key}"`} ${colour ? `style="--paint:${colour}"` : ''}>
        <kbd>${key}</kbd>${icon(shape, 22)}${held ? `<b>${name}</b>` : ''}
        ${count === null ? '' : `<span>${count}</span>`}${gains[id] ? `<em>+${gains[id]}</em>` : ''}</button>`).join('') +
      (touch() || more ? `<button data-bag aria-label="${tr('Открыть инвентарь', 'Open inventory')}">${more ? '+' + more : icon(Ellipsis, 20)}</button>` : '')
  }
  function show(ms = 2400, gained = {}) {
    if (s.mode !== 'walk') return
    gains = visible() ? { ...gains, ...gained } : gained
    draw()
    root.classList.add('show')
    opened = false
    clearTimeout(timer)
    timer = setTimeout(hide, ms)
  }
  root.onclick = (e) => {
    const b = e.target.closest('button')
    if (!b) return
    // Space should jump again, not press this button.
    b.blur()
    if (b.dataset.item) pick(b.dataset.item)
    else {
      hide()
      openBag()
    }
  }
  return {
    show,
    hide,
    // Called up by hand, not by itself.
    get opened() { return opened },
    // It may already be up because something changed. The first tap keeps it there.
    toggle() {
      if (opened) return hide()
      show(6000)
      opened = visible()
    },
    sync() {
      if (!visible()) return
      if (s.mode === 'walk') draw()
      else hide()
    },
    // The button on a touchscreen shows what is in your hand.
    button(b) {
      // This runs on every step. Only assemble the inventory when the
      // picture changes. Food and wild finds share a number key.
      const slot = heldItem(s)
      const look = (slot === 'finds' ? s.food || s.finds : slot) || 'bag'
      if (b.dataset.look === look) return
      const held = slot && carried(s, bag).find(i => i.held)
      b.dataset.look = look
      b.innerHTML = icon(held?.shape ?? Backpack)
      b.style.setProperty('--paint', held?.colour ?? '')
    },
  }
}
