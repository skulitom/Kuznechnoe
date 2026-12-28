import { Ellipsis, Hand, Layers, Search } from 'lucide'
import { tr } from './language.js'
import { folderTitle } from './paperIndex.js'
import { moveButton } from './inventoryMove.js'
import { frontItem, itemLabel } from './stackView.js'

// Always show the full identity of the selected square, even where there
// isn't room for a name under every picture.
export function guide(place, icon, { walking, inspect }) {
  if (!place) return ''
  const item = frontItem(place), group = place.items, folder = place.slot === 'papers'
  const many = group.length > 1, ready = item.count !== 0 || item.held
  const count = many ? item.count : place.count
  const name = folder ? folderTitle() : itemLabel(item) + (count > 1 ? ' ×' + count : '')
  const amount = item.portions > 1 && item.rest < item.portions ? `<small>${item.rest} / ${item.portions}</small>` : ''
  const at = many && !folder ? `<small>${icon(Layers, 14)} ${group.indexOf(item) + 1} / ${group.length}</small>` : ''
  const actions = tr('Действия', 'Actions')
  const examine = tr('Осмотреть', 'Inspect')
  const hand = item.held ? tr('Убрать', 'Put away') : tr('Взять', 'Hold')
  return `<strong>${name}</strong>${amount}${at}
    ${!folder && ready && walking && !place.wear ? `<button data-bar-hold="${item.id}" aria-label="${hand} · ${name}" title="${hand}">${icon(Hand, 16)}<b>${hand}</b></button>` : ''}
    ${!folder && ready && inspect ? `<button data-bar-inspect="${item.id}" aria-label="${examine} · ${name}" title="${examine} · R">${icon(Search, 16)}<kbd>R</kbd></button>` : ''}
    ${moveButton(place.slot, icon)}
    <button data-bar-actions="${place.slot}" aria-label="${actions} · ${name}" title="${actions}" aria-haspopup="dialog">${icon(Ellipsis, 19)}</button>`
}
