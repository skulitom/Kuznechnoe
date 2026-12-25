import './belt.css'
import { Backpack, Ellipsis } from 'lucide'
import { pockets } from './items.js'
import { heldItem } from './pocket.js'
import { tr } from './language.js'

// The things you carry, along the bottom of a walk. It comes up when something
// changes and goes away by itself, so nothing covers the view for long. It has
// all that has a number. What has none only counts, unless it is in the hand or
// has just been picked up. `uses` is what can be done without looking for a key.
export function makeBelt({ root, s, bag, icon, touch, pick, uses = () => [], openBag }) {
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
    const all = pockets(s, bag).filter(i => i.count !== 0 || i.held)
    const gained = item => item.items.reduce((n, i) => n + (gains[i.id] ?? 0), 0)
    const items = all.filter(i => i.key || i.held || gained(i)), more = all.length - items.length, ways = uses()
    const look = JSON.stringify([items.map(i => [i.id, i.key, i.count, i.held, i.name, gained(i)]), more, ways.map(u => [u.key, u.name])])
    if (look === drawn) return
    drawn = look
    root.setAttribute('aria-label', tr('Предметы', 'Items'))
    root.innerHTML = (ways.length ? `<div class="uses">${ways.map(({ key, shape, name }, n) =>
      `<button data-use="${n}" aria-label="${name}">${touch() ? '' : `<kbd>${key}</kbd>`}${icon(shape, 16)}${name}</button>`).join('')}</div>` : '') +
      '<div class="things">' + items.map(item => {
        const { id, slot, key, shape, name, colour, count, held } = item, more = gained(item)
        return `<button data-item="${id}" data-slot="${slot}" aria-pressed="${held}" title="${name}" aria-label="${name}${count === null ? '' : ', ' + count}"
        ${touch() || !key ? '' : `aria-keyshortcuts="${key}"`} ${colour ? `style="--paint:${colour}"` : ''}>
        ${key ? `<kbd>${key}</kbd>` : ''}${icon(shape, 22)}${held ? `<b>${name}</b>` : ''}
        ${count === null ? '' : `<span>${count}</span>`}${more ? `<em>+${more}</em>` : ''}</button>`
      }).join('') +
      (touch() || more ? `<button data-bag aria-label="${tr('Открыть инвентарь', 'Open inventory')}">${more ? '+' + more : icon(Ellipsis, 20)}</button>` : '') + '</div>'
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
    if (b.dataset.use) uses()[b.dataset.use]?.run()
    else if (b.dataset.item) pick(b.dataset.slot)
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
      // picture changes. Some kinds share a number key.
      const look = s.food || heldItem(s) || 'bag'
      if (b.dataset.look === look) return
      const held = look !== 'bag' && pockets(s, bag).find(i => i.held)
      b.dataset.look = look
      b.innerHTML = icon(held?.shape ?? Backpack)
      b.style.setProperty('--paint', held?.colour ?? '')
    },
  }
}
