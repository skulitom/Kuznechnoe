import { Search, X, Signpost, CornerDownLeft } from 'lucide'
import { previewURL } from './assets.js'
import { tr, english } from './language.js'
import { searchIndex, mapScale, labelSpace, matchingGifts } from './mapLayout.js'
import { money } from './money.js'
import './map.css'

const priority = ['station', 'beach', 'town', 'rail', 'church', 'power', 'quarry', 'lake', 'pionerskaya', 'ruins', 'stone', 'vulkan', 'volkovskoye']
const order = p => priority.includes(p.id) ? priority.indexOf(p.id) : priority.length

export function mapGuide(places, chart, icon, invalidate) {
  const root = document.getElementById('mapGuide')
  const meter = document.getElementById('mapScale')
  const sorted = [...places].sort((a, b) => order(a) - order(b))
  const lookup = searchIndex(sorted, chart.streets)
  let selected, input, list, clear, thumbnails
  const name = p => tr(p.shortRu || p.ru, p.name)
  function updateClear() {
    clear.hidden = !input.value && list.hidden
    root.querySelector('kbd').hidden = !clear.hidden
  }
  function close() {
    thumbnails?.disconnect()
    list.hidden = true
    input.setAttribute('aria-expanded', 'false')
    input.removeAttribute('aria-activedescendant')
    updateClear()
  }
  function dismiss() {
    close()
    if (root.contains(document.activeElement)) document.activeElement.blur()
  }
  root.addEventListener('focusout', e => {
    if (!list.hidden && !root.contains(e.relatedTarget)) close()
  })
  function choose(p) {
    if (!p) return
    selected = p
    const [x, z] = p.pose
    const scale = p.lines ? Math.max(.7, Math.min(2.4, innerWidth * .66 / p.length)) : 1.85
    Object.assign(chart.view, { x, z, scale })
    input.value = name(p)
    dismiss()
    invalidate(p)
  }
  function mount() {
    const hint = tr('Место или улица', 'Place or street')
    root.innerHTML = `<div class="mapField">${icon(Search, 19)}
      <input type="text" id="mapQuery" role="combobox" aria-autocomplete="list"
        autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search" aria-controls="mapResults" aria-expanded="false"
        aria-label="${hint}" placeholder="${hint}" aria-keyshortcuts="/">
      <kbd>/</kbd><button id="mapClear" aria-label="${tr('Очистить поиск', 'Clear search')}">${icon(X, 18)}</button></div>
      <div id="mapResults" role="listbox" aria-label="${tr('Результаты поиска', 'Search results')}" hidden></div>`
    input = root.querySelector('input')
    list = root.querySelector('#mapResults')
    clear = root.querySelector('button')
    // An empty search includes the entire town. Only request thumbnails
    // for the few options in view, never the whole photo catalogue.
    thumbnails?.disconnect()
    thumbnails = new window.IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting || list.hidden || !list.contains(target)) continue
        thumbnails.unobserve(target)
        target.src = previewURL(target.dataset.preview)
      }
    }, { root: list })
    let results, index
    function active(i) {
      if (!results.length) return
      list.children[index]?.setAttribute('aria-selected', 'false')
      index = (i + results.length) % results.length
      const row = list.children[index]
      input.setAttribute('aria-activedescendant', row.id)
      row.setAttribute('aria-selected', 'true')
      row.scrollIntoView({ block: 'nearest' })
    }
    function resultsForQuery() {
      results = lookup(input.value)
      index = -1
      thumbnails.disconnect()
      list.replaceChildren()
      // Keep the address under a Russian place name, or show the other language for a bilingual search.
      const latin = /[a-z]/i.test(input.value)
      for (const [i, p] of results.entries()) {
        const row = document.createElement('div')
        row.id = 'result-' + i
        row.setAttribute('role', 'option')
        row.innerHTML = icon(p.icon || Signpost, 18) + '<div><b></b><small></small></div>' + icon(CornerDownLeft, 14)
        if (p.photos?.length) {
          const image = document.createElement('img')
          image.alt = ''
          image.decoding = 'async'
          image.dataset.preview = p.photos[0]
          row.prepend(image)
          thumbnails.observe(image)
        }
        row.querySelector('b').textContent = name(p)
        const address = p.shortRu && p.shortRu !== p.ru && !latin
        const [gift, more] = matchingGifts(p.id, input.value)
        // Explore's map doubles as a price guide. The story uses a separate map.
        row.querySelector('small').textContent = gift && !more && input.value.trim().length >= 3
          ? tr(...gift.name) + ' · ' + money(gift.price) + tr(' в «Снова вторник»', ' in Tuesday Again')
          : english || address ? p.ru : p.name
        list.append(row)
      }
      if (!results.length) list.textContent = tr('Ничего не найдено', 'No matches')
      list.hidden = false
      list.scrollTop = 0
      input.setAttribute('aria-expanded', 'true')
      input.removeAttribute('aria-activedescendant')
      if (input.value.trim()) active(0)
      updateClear()
    }
    clear.onclick = () => {
      reset()
      invalidate()
    }
    // Keep input focused until an option's click, including a tap on touchscreens.
    list.onmousedown = e => e.preventDefault()
    list.onclick = e => {
      const row = e.target.closest('[role=option]')
      if (row) choose(results[Number(row.id.slice(7))])
    }
    input.onfocus = () => {
      input.select()
      resultsForQuery()
    }
    input.oninput = () => {
      selected = null
      resultsForQuery()
      invalidate()
    }
    input.onkeydown = e => {
      e.stopPropagation()
      if (e.isComposing) return
      if (e.key === 'Escape') {
        e.preventDefault()
        input.value = selected ? name(selected) : ''
        dismiss()
      } else if (e.key === 'Enter') choose(results[index < 0 ? 0 : index])
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        active(index < 0 ? (e.key === 'ArrowDown' ? 0 : results.length - 1) : index + (e.key === 'ArrowDown' ? 1 : -1))
      }
    }
    input.value = selected ? name(selected) : ''
    close()
  }
  function reset() {
    selected = null
    input.value = ''
    dismiss()
  }
  // `mark` is something that was looked up on the phone, and `signed` the tops where the notebook has been signed.
  function layout(state, pins, origin, friends, spot, open, mark, signed) {
    const w = innerWidth, h = innerHeight
    const small = w <= 760
    const { metres, pixels } = mapScale(chart.view.scale, small ? 69 : 122)
    const distance = metres >= 1000 ? metres / 1000 + tr(' км', ' km') : metres + tr(' м', ' m')
    meter.style.setProperty('--length', pixels + 'px')
    if (meter.textContent !== distance) meter.textContent = distance
    const blocked = ['header', 'nav', '#controls', '#bottom', '.mapField', 'footer', '#together']
      .map(q => document.querySelector(q)?.getBoundingClientRect()).filter(r => r?.width)
    for (const p of [origin, ...friends, spot]) {
      if (!p) continue
      const [x, y] = chart.point(p.x, p.z)
      blocked.push({ left: x - 35, top: y - 48, right: x + 35, bottom: y + 19 })
    }
    if (mark) {
      const [x, y] = chart.point(mark.x, mark.z), half = chart.textWidth(tr(...mark.name), 14) / 2 + 6
      blocked.push({ left: x - half, top: y - 40, right: x + half, bottom: y + 18 })
    }
    const space = labelSpace(w, h, blocked), labelledPeaks = new Set()
    const focus = open || selected
    let streetLabel
    if (focus?.lines) {
      const [u, v] = chart.point(...focus.pose)
      const text = name(focus), width = chart.textWidth(text, 14) + 12
      const angle = focus.angle
      if (space.reserve(u, v, width * Math.abs(Math.cos(angle)) + 16, width * Math.abs(Math.sin(angle)) + 16))
        streetLabel = { text, u, v, angle }
    }
    if (!state.picking) {
      // chart.point reads the viewport. Finish measuring before changing any
      // pin, otherwise the browser can lay out the page once per marker.
      const visible = new Map(), compact = []
      const markers = [...pins].sort((a, b) => (a === focus ? -1 : order(a)) - (b === focus ? -1 : order(b)))
      for (const p of markers) {
        if (!state.labels && p !== open) continue
        const [x, y] = chart.point(...p.pose)
        if (x < 10 || y < 10 || x > w - 10 || y > h - 10) continue
        const label = p.number == null && space.pin(x, y,
          chart.textWidth(p.node.title, small ? 11 : 12) + (small ? 47 : 53), small ? 30 : 34)
        if (label) visible.set(p, { x, y, label })
        else compact.push([p, x, y])
      }
      for (const [p, x, y] of compact) {
        if (space.reserve(x, y, 32, 32, 7)) visible.set(p, { x, y })
      }
      for (const p of pins) {
        const n = p.node, place = visible.get(p)
        n.toggleAttribute('hidden', !place)
        if (!place) continue
        const { x, y, label } = place
        n.classList.toggle('dot', !label)
        n.classList.toggle('below', !!label?.below)
        n.classList.toggle('focus', p === focus)
        if (label && p.summit) labelledPeaks.add(p.summit)
        if (label) n.style.setProperty('--shift', label.shift + 'px')
        n.style.left = x + 'px'
        n.style.top = y + 'px'
      }
    }
    return { space, focus, streetLabel, mark, signed, labelledPeaks }
  }
  return { mount, reset, layout, choose, get selected() { return selected }, focus: () => input.focus(), dismiss, get searching() { return !list.hidden } }
}
