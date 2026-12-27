import { Backpack, ChevronDown, Coffee, Cookie, CookingPot, EggFried, FileText, Footprints, NotebookPen, Package, House, Salad, Soup, Ticket, Trash2, WifiOff } from 'lucide'
import { bagArt } from './bagArt.js'
import { tokenArt } from './collection.js'
import { garmentArt } from './equipmentPortrait.js'
import { discoveryList, savedDiscoveries } from './fieldNotes.js'
import { tr } from './language.js'
import { inspectionName } from './pocketMirror.js'
import { observationSheet, paperLink } from './paperLinks.js'

const shapes = {
  backpack: Backpack, 'home-tea': Coffee, vatrushka: Cookie, felt: Footprints,
  'home-borsch': Soup, 'home-pancakes': EggFried, 'home-peppers': CookingPot, 'home-olivier': Salad,
}
const papers = {
  grandma: [House, 'Бабушка', 'Grandma'],
  bin: [Trash2, 'Мусорный бак', 'Rubbish bin'],
  shift: [FileText, 'Бумаги со смены', 'Shift papers'],
  rail: [Ticket, 'Билет', 'Rail ticket'],
}

export function notebook(s, bag, icon) {
  if (!bag.linked) return ''
  const archive = new Set(bag.archive)
  if (bag.neural) {
    for (const page of discoveryList(s, bag)) for (const note of page.notes) archive.add(note.id)
  }
  const pages = savedDiscoveries(archive)
  const offline = bag.neural ? '' : `<aside data-notebook-offline>${icon(WifiOff, 17)}
    ${tr('Нет связи · Последняя копия', 'Offline · Last synced copy')}</aside>`
  const rows = pages.map(({ id, notes }, index) => {
    const paper = papers[id]
    const title = paper ? tr(paper[1], paper[2]) : inspectionName(id)
    const art = id === 'token' ? tokenArt : bagArt({ id }) || garmentArt(id) || icon(paper?.[0] || shapes[id] || Package, 21)
    return `<details data-note-item="${id}" ${index === 0 ? 'open' : ''}>
      <summary><i>${art}</i><b>${title}</b><span>${notes.length}</span>${icon(ChevronDown, 15)}</summary>
      <dl>${notes.map(note => `<div data-observation="${note.id}">
        <dt>${note.name}</dt><dd>${paperLink(observationSheet(note.id), bag, icon(FileText, 16)) || note.detail}</dd>
      </div>`).join('')}</dl>
    </details>`
  })
  const total = pages.reduce((n, page) => n + page.notes.length, 0)
  return `<section class="fieldNotebook">${offline}<div>${icon(NotebookPen, 17)}
    ${tr('Полевые записи', 'Field notes')} · ${total}</div>${rows.join('')}</section>`
}
