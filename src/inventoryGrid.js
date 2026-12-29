import { tr } from './language.js'
import { slotKeys } from './pocket.js'

// Keep empty destinations. Items exempt from the weight limit still need
// visible cells when every ordinary place is occupied.
export function inventoryGrid(items, capacity, bag) {
  const cells = Array(Math.max(capacity, items.length)).fill(null), spare = []
  for (const item of items) {
    const pos = item.key ? slotKeys.indexOf(item.key) : bag.position(item.slot)
    if (pos >= 0 && pos < cells.length && !cells[pos]) cells[pos] = item
    else spare.push(item)
  }
  for (const item of spare) {
    const loose = cells.indexOf(null, slotKeys.length)
    cells[loose >= 0 ? loose : cells.indexOf(null)] = item
  }
  return cells
}

// A grid cell can represent several items. The stack's top item follows
// what is in hand, unless a specific row in the menu was pointed out.
export function inspectionTarget(entries, selected, tile, variant) {
  if (tile?.equipped) return tile.equipped
  const stack = entries.find(i => i.slot === (tile?.item ?? selected))
  const item = variant ? stack?.items.find(i => i.id === variant) : stack
  if (item && (item.count !== 0 || item.held)) return item.id
}

// The drag image lives inside the modal so it stays over both panes.
// Decide on release, using the actual destination even with touch capture.
export function inventoryDrag(root, drop) {
  let drag, suppress
  const destination = e => document.elementFromPoint(e.clientX, e.clientY)?.closest('.slot, .mirrorWear summary')
  const clear = () => {
    if (!drag) return
    drag.ghost?.remove()
    drag.tile.classList.remove('lifting')
    drag.over?.classList.remove('over')
    drag = null
  }
  function captured(e) {
    if (!drag || e.pointerId !== drag.pointer) return false
    if (drag.tile.isConnected && drag.tile.hasPointerCapture(e.pointerId)) return true
    // A capture taken before the first move can disappear without a
    // lostpointercapture. A later hover must not revive that drag.
    clear()
    return false
  }
  root.addEventListener('click', e => {
    if (suppress === e.pointerId && e.detail) {
      e.preventDefault()
      e.stopPropagation()
    }
    suppress = null
  }, true)
  root.onpointerdown = e => {
    if (!e.isPrimary || e.button) return
    clear()
    suppress = null
    const tile = e.target.closest('.slot[data-item], .mirrorWear summary[data-equipped]')
    if (!tile || !root.querySelector('.slots:not(.placing)')) return
    drag = { tile, pointer: e.pointerId, x: e.clientX, y: e.clientY }
    tile.setPointerCapture(e.pointerId)
  }
  root.onpointermove = e => {
    if (!captured(e)) return
    if (!drag.ghost && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return
    // Hit-test before moving the ghost or changing highlights. A write
    // between geometry reads can force another layout on every pointer move.
    const box = root.getBoundingClientRect(), over = destination(e)
    if (!drag.ghost) {
      const ghost = drag.ghost = document.createElement('div')
      ghost.className = 'movingItem'
      ghost.setAttribute('aria-hidden', 'true')
      const art = drag.tile.querySelector('svg')
      if (art) ghost.append(art.cloneNode(true))
      root.append(ghost)
      drag.tile.classList.add('lifting')
    }
    drag.ghost.style.translate = (e.clientX - box.left) + 'px ' + (e.clientY - box.top) + 'px'
    if (over === drag.over) return
    drag.over?.classList.remove('over')
    drag.over = over
    if (over !== drag.tile) over?.classList.add('over')
  }
  root.onpointerup = e => {
    if (!captured(e)) return
    if (!drag.ghost) return clear()
    const { tile } = drag, to = destination(e)
    clear()
    suppress = e.pointerId
    if (to && tile.isConnected && root.contains(to) && tile !== to) drop(tile, to)
  }
  root.onpointercancel = root.onlostpointercapture = e => {
    if (drag?.pointer === e.pointerId) clear()
  }
  // The browser can still deliver a release and click to the captured
  // tile after focus leaves or a different input takes over the bag.
  return () => {
    if (!drag) return false
    suppress = drag.pointer
    clear()
    return true
  }
}

// Search and gifts both sit over a grid with its own keyboard shortcuts.
// Keep clicks on labels and messages from focusing the list underneath.
export function keepFormFocus(menu, cancel, navigate) {
  const controls = 'input:enabled,select:enabled,button:enabled'
  menu.onmousedown = e => {
    if (!e.target.closest(controls)) e.preventDefault()
  }
  menu.onkeydown = e => {
    e.stopPropagation()
    if (e.isComposing || e.ctrlKey || e.altKey || e.metaKey) return
    // Slash is the bag's search key. On a button it can also open Firefox
    // Quick Find, taking focus away on the following keystroke.
    if (e.key === '/' && e.target.tagName !== 'INPUT') e.preventDefault()
    if (e.key === 'Tab') {
      e.preventDefault()
      const stops = [...menu.querySelectorAll(controls)].filter(el => el.getClientRects().length)
      const at = stops.indexOf(e.target)
      const next = e.shiftKey ? (at > 0 ? at : stops.length) - 1 : (at + 1) % stops.length
      stops[next]?.focus()
    } else if (e.key === 'Escape') {
      e.preventDefault()
      cancel()
    } else navigate?.(e)
  }
}

// Chromium dispatches focusin but assigning element.onfocusin has no
// effect. Replace the listener with the new column sizes on each reflow.
const pageFocus = new WeakMap()
function followFocus(flow, listener) {
  const previous = pageFocus.get(flow)
  if (previous) flow.removeEventListener('focusin', previous)
  if (!listener) return pageFocus.delete(flow)
  flow.addEventListener('focusin', listener)
  pageFocus.set(flow, listener)
}

// Notes and stacked items can be longer than a phone screen. Page whole
// controls across columns, without moving the slots or scrolling the dialog.
export function sizeCards(root) {
  for (const view of root.querySelectorAll('.mirrorStatus[open] .cardWindow, .itemMenu.paged .cardWindow')) {
    const flow = view.firstElementChild
    const pane = view.parentNode
    let nav = pane.querySelector('.cardNav')
    if (nav) nav.hidden = true
    const column = flow.offsetWidth
    if (!column) continue
    const width = column + 16
    if (flow.scrollWidth <= column + 2) {
      flow.style.translate = ''
      followFocus(flow)
      continue
    }
    if (!nav) {
      nav = document.createElement('div')
      nav.className = 'cardNav'
      nav.innerHTML = `<button aria-label="${tr('Назад', 'Previous page')}">‹</button><span></span>
        <button aria-label="${tr('Дальше', 'Next page')}">›</button>`
      pane.append(nav)
    }
    nav.hidden = false
    const count = Math.round((flow.scrollWidth + 16) / width)
    const select = n => {
      const at = Math.max(0, Math.min(n, count - 1))
      nav.dataset.page = at
      nav.firstElementChild.disabled = at === 0
      nav.lastElementChild.disabled = at === count - 1
      nav.children[1].textContent = (at + 1) + ' / ' + count
      flow.style.translate = -at * width + 'px'
    }
    nav.onclick = e => {
      if (e.target.matches('button')) select(+nav.dataset.page + (e.target === nav.firstElementChild ? -1 : 1))
    }
    const pageOf = target => Math.floor((target.getBoundingClientRect().left - flow.getBoundingClientRect().left) / width)
    followFocus(flow, e => select(pageOf(e.target)))
    const focused = flow.ownerDocument.activeElement
    select(flow.contains(focused) ? pageOf(focused) : +nav.dataset.page || 0)
  }
}

// Keep actions near their cell without covering the close button or
// extending the list. On a narrow screen centre the card over the grid.
export function menuPosition(width, height, size, cell, margin = 8) {
  const fit = (at, room) => Math.max(margin, Math.min(at, room - margin))
  const x = width - size.width, y = height - size.height
  if (!cell) return { left: x / 2, top: y / 2 }
  const left = cell.left > width - cell.right ? cell.left - size.width - margin : cell.right + margin
  return { left: fit(left, x), top: fit((cell.top + cell.bottom - size.height) / 2, y) }
}

export function placeMenu(menu, anchor) {
  const nav = menu.querySelector('.cardNav')
  if (nav) nav.hidden = true
  menu.classList.remove('paged')
  const container = menu.offsetParent
  if (!container) return
  const area = container.getBoundingClientRect(), rect = anchor?.getBoundingClientRect()
  const cell = rect && {
    left: rect.left - area.left, right: rect.right - area.left,
    top: rect.top - area.top, bottom: rect.bottom - area.top,
  }
  const flow = menu.querySelector('.cardFlow')
  if (!menu.querySelector('.stackPicker') && flow.offsetHeight > flow.parentNode.clientHeight) menu.classList.add('paged')
  else if (nav) {
    flow.style.translate = ''
    followFocus(flow)
  }
  const { left, top } = menuPosition(area.width, area.height, menu.getBoundingClientRect(), cell)
  menu.style.left = left + 'px'
  menu.style.top = top + 'px'
}

// Skip gaps without compacting anything. Up/down aim for the same column
// in the next occupied row, and left/right read across the page.
export function nextCell(cells, current, direction, columns = 5) {
  const from = cells.indexOf(current)
  if (direction === 'home' || from < 0) return cells.find(Boolean)
  if (direction === 'end') return cells.findLast(Boolean)
  if (direction === 'right') return cells.slice(from + 1).find(Boolean) ?? current
  if (direction === 'left') return cells.slice(0, from).findLast(Boolean) ?? current
  const step = direction === 'up' ? -columns : columns
  const column = from % columns
  for (let row = from - column + step; row >= 0 && row < cells.length; row += step) {
    for (let d = 0; d < columns; d++) {
      if (column >= d && cells[row + column - d]) return cells[row + column - d]
      if (column + d < columns && cells[row + column + d]) return cells[row + column + d]
    }
  }
  return current
}

// Record the positions before the DOM patch. Only the art travels, so the
// next drag, focus target and hover hit tests use the final cells immediately.
export function gridPositions(grid) {
  return new Map([...grid.querySelectorAll('.slot[data-item]')].map(tile => [
    tile.dataset.item, { x: tile.offsetLeft, y: tile.offsetTop, front: tile.dataset.front },
  ]))
}

export function animateGrid(grid, previous, landed) {
  if (!previous) return
  const moves = []
  for (const tile of grid.querySelectorAll('.slot[data-item]')) {
    const id = tile.dataset.item, from = previous.get(id)
    const x = from && from.x - tile.offsetLeft, y = from && from.y - tile.offsetTop
    if (from && !x && !y && from.front === tile.dataset.front) continue
    const art = tile.querySelector('u')
    if (art) moves.push({ art, x, y, slide: (x || y) && id !== landed })
  }
  for (const { art, x, y, slide } of moves) {
    const frames = slide ? [
      { transform: `translate(${x}px, ${y}px) scale(.87)`, zIndex: 2 },
      { transform: 'none', zIndex: 2 },
    ] : [
      { transform: 'scale(.78)', opacity: .66 },
      { transform: 'scale(1.07)', opacity: 1, offset: .65 },
      { transform: 'none', opacity: 1 },
    ]
    art.animate?.(frames, { duration: slide ? 190 : 165, easing: 'cubic-bezier(.22,.75,.28,1)' })
  }
}
