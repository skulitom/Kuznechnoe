import { Hand, Search, SearchX, X } from 'lucide'
import { itemPicture } from './craftMaterials.js'
import { kindName, shared } from './items.js'
import { tr } from './language.js'
import { itemLabel, portions } from './stackView.js'
import { choiceIndex } from './stackInput.js'
import './inventoryIndex.css'

const title = () => tr('Найти предмет', 'Find an item')
export const indexButton = icon => `<button data-bag-index aria-keyshortcuts="/" aria-haspopup="dialog"
  title="${title()} · /" aria-label="${title()}">${icon(Search, 18)}<kbd>/</kbd></button>`

const clean = s => s.normalize('NFC').toLowerCase().replaceAll('ё', 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

// Flatten only what was actually packed, in grid order. Include the
// contents of stacks, but no item descriptions or text from sheets.
export function indexedItems(grid) {
  const rows = []
  for (const place of grid) {
    if (!place) continue
    const { slot, key } = place, family = shared(slot) ? kindName(slot) : ''
    for (const item of place.items) {
      const label = itemLabel(item), count = place.items.length === 1 ? place.count : item.count
      rows.push({ item, slot, key, label, count, words: clean([label, family, key].join(' ')) })
    }
  }
  return rows
}

export function matchesQuery(rows, query) {
  const terms = clean(query).split(' ')
  return rows.filter(row => terms.every(term => row.words.includes(term)))
}

export function indexState(root) {
  const panel = root.querySelector('.bagIndex')
  if (!panel) return
  const input = panel.querySelector('input')
  return { query: input.value, typing: input === document.activeElement, caret: input.selectionStart,
    at: panel.querySelector('[data-result]:focus')?.dataset.result, top: panel.querySelector('.bagResults').scrollTop }
}

export function showIndex(root, grid, icon, choose, cancel, state = {}) {
  const rows = indexedItems(grid)
  const fine = matchMedia('(pointer: fine)').matches
  const menu = document.createElement('section')
  menu.className = 'itemMenu bagIndex'
  menu.setAttribute('role', 'dialog')
  menu.setAttribute('aria-label', title())
  menu.innerHTML = `<div class="bagQuery">${icon(Search, 18)}
    <input type="search" autocomplete="off" spellcheck="false" aria-label="${title()}" placeholder="${title()}">
    <span role="status"></span>
    <button data-close-actions aria-label="${tr('Закрыть', 'Close')}">${icon(X, 18)}</button>
  </div><div class="bagResults"></div>
  <div class="bagEmpty">${icon(SearchX, 32)}${tr('Ничего не найдено', 'No matches')}</div>`
  const results = menu.querySelector('.bagResults'), input = menu.querySelector('input')
  // Build each small picture just once, on demand. Filtering leaves the
  // surviving buttons and their accessible names in place.
  for (const row of rows) {
    const { item, label, count, key } = row
    const b = row.button = document.createElement('button')
    b.dataset.result = item.id
    b.setAttribute('aria-haspopup', 'dialog')
    b.title = label
    b.setAttribute('aria-label', label + (count > 1 ? ' ×' + count : '') + (item.held ? tr(' · В руке', ' · In hand') : ''))
    if (item.colour) b.style.setProperty('--paint', item.colour)
    b.innerHTML = `<u>${item.art || itemPicture(item.id) || icon(item.shape, 30)}</u>
      ${fine && key ? `<kbd>${key}</kbd>` : ''}${item.held ? icon(Hand, 15) : ''}
      ${count > 1 ? `<small>×${count}</small>` : ''}<b></b>${portions(item)}`
    b.querySelector('b').textContent = label
    b.onclick = e => { e.stopPropagation(); choose(row.slot, item.id) }
    results.append(b)
  }
  let visible
  function filter() {
    visible?.[0]?.button.removeAttribute('data-first')
    visible = matchesQuery(rows, input.value)
    visible[0]?.button.setAttribute('data-first', '')
    const keep = new Set(visible)
    for (const row of rows) row.button.hidden = !keep.has(row)
    menu.querySelector('[role=status]').textContent = visible.length + ' / ' + rows.length
    menu.querySelector('.bagEmpty').hidden = !!visible.length
    results.hidden = !visible.length
    results.scrollTop = 0
  }
  input.value = state.query ?? ''
  input.oninput = filter
  filter()
  root.querySelector('.inventoryBag').append(menu)
  results.scrollTop = state.top ?? 0
  const focus = row => {
    if (!row) return input.focus({ preventScroll: true })
    row.button.focus({ preventScroll: true })
    row.button.scrollIntoView({ block: 'nearest' })
  }
  if (state.typing || !visible.length) {
    input.focus({ preventScroll: true })
    if (state.caret != null) input.setSelectionRange(state.caret, state.caret)
  } else focus(visible.find(row => row.item.id === state.at) ?? visible[0])
  // Clicking the count or empty results must not focus the bag behind us.
  menu.onmousedown = e => {
    if (!e.target.closest('input,button')) e.preventDefault()
  }
  menu.onkeydown = e => {
    // Typing and navigating this index must never remap a slot or use it.
    e.stopPropagation()
    if (e.isComposing || e.ctrlKey || e.altKey || e.metaKey) return
    if (e.key === 'Tab') {
      e.preventDefault()
      const stops = [input, menu.querySelector('[data-close-actions]'), ...visible.map(row => row.button)]
      const next = stops.indexOf(e.target) + (e.shiftKey ? -1 : 1)
      stops[(next + stops.length) % stops.length].focus()
    } else if (e.key === 'Escape') {
      e.preventDefault()
      cancel()
    } else if (e.target === input) {
      if (e.key === 'ArrowDown' || e.key === 'Enter') {
        e.preventDefault()
        if (e.key === 'ArrowDown') focus(visible[0])
        else if (!e.repeat) visible[0]?.button.click()
      }
    } else if (e.code === 'Slash') {
      e.preventDefault()
      input.focus()
      input.select()
    } else if (/^(Arrow(Up|Down|Left|Right)|Home|End)$/.test(e.key)) {
      e.preventDefault()
      const at = visible.findIndex(row => row.button === e.target)
      const cols = getComputedStyle(results).gridTemplateColumns.split(' ').length
      const direction = e.key.replace('Arrow', '').toLowerCase()
      if (direction === 'up' && at < cols) focus()
      else focus(visible[choiceIndex(Math.max(0, at), visible.length, cols, direction)])
    }
  }
}
