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
    if (!tile || !root.querySelector('.slots')) return
    drag = { tile, pointer: e.pointerId, x: e.clientX, y: e.clientY }
    tile.setPointerCapture(e.pointerId)
  }
  root.onpointermove = e => {
    if (e.pointerId !== drag?.pointer) return
    if (!drag.tile.isConnected) return clear()
    if (!drag.ghost) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return
      const ghost = drag.ghost = document.createElement('div')
      ghost.className = 'movingItem'
      ghost.setAttribute('aria-hidden', 'true')
      const art = drag.tile.querySelector('svg')
      if (art) ghost.append(art.cloneNode(true))
      root.append(ghost)
      drag.tile.classList.add('lifting')
    }
    const box = root.getBoundingClientRect()
    drag.ghost.style.translate = (e.clientX - box.left) + 'px ' + (e.clientY - box.top) + 'px'
    drag.over?.classList.remove('over')
    drag.over = destination(e)
    if (drag.over !== drag.tile) drag.over?.classList.add('over')
  }
  root.onpointerup = e => {
    if (e.pointerId !== drag?.pointer) return
    const { tile, ghost } = drag, to = destination(e)
    clear()
    if (!ghost) return
    suppress = e.pointerId
    if (to && tile.isConnected && root.contains(to) && tile !== to) drop(tile, to)
  }
  root.onpointercancel = root.onlostpointercapture = e => {
    if (drag?.pointer === e.pointerId) clear()
  }
}

// Notes and stacked items can be longer than a phone screen. Page whole
// controls across columns, without moving the slots or scrolling the dialog.
export function sizeCards(root) {
  for (const view of root.querySelectorAll('.cardWindow')) {
    const flow = view.firstElementChild
    if (!flow.offsetWidth) continue
    const pane = view.parentNode
    let nav = pane.querySelector('.cardNav')
    if (nav) nav.hidden = true
    const width = flow.offsetWidth + 16
    if (flow.scrollWidth <= flow.offsetWidth + 2) {
      flow.style.translate = ''
      continue
    }
    if (!nav) {
      nav = document.createElement('div')
      nav.className = 'cardNav'
      nav.innerHTML = '<button>‹</button><span></span><button>›</button>'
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
    flow.onfocusin = e => select(Math.floor((e.target.getBoundingClientRect().left - flow.getBoundingClientRect().left) / width))
    select(+nav.dataset.page || 0)
  }
}
