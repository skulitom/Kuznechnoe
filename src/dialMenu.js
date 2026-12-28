import { Clock3, Cloud, Leaf, Plug, UsersRound } from 'lucide'
import { canSet, contacts, dialId, dialTrials, sharedDial, sockets } from './dialPlan.js'
import { itemPicture } from './craftMaterials.js'
import { food } from './foodPlan.js'
import { tr } from './language.js'

export const socketSymbols = [Clock3, Cloud, Leaf]
export function socketRows(bag, icon, disabled) {
  return sockets.slice(0, bag.dial + 1).map((id, i) => {
    const insert = i === bag.dial, missing = insert && !bag.portions(id)
    const action = insert ? tr('Вставить', 'Put in') : tr('Вынуть', 'Take out')
    return `<div class="deckFace fitted">${icon(socketSymbols[i], 19)}
      <i class="partSeat ${insert ? 'vacant' : ''}" data-part-seat="${id}">${missing ? icon(Plug, 18) : itemPicture(id)}</i>
      <span>${tr(...(missing ? contacts[i] : food(id).name))}</span>
      ${i < bag.dial - 1 ? '' : `<button data-socket="${insert ? id : ''}" ${disabled || (missing ? 'disabled' : '')}>${action}</button>`}</div>`
  }).join('')
}

// Only a device in my bag can be opened for repairs. Linked walkers can share the controls.
export function dialMenu({ s, bag, menu, company, close, icon }) {
  const panel = document.createElement('div')
  panel.className = 'dialPanel'
  menu.prepend(panel)
  const groups = [...menu.querySelectorAll('[role=group]')].map(group => {
    const [key] = Object.keys(group.querySelector('button').dataset)
    return [group, key === 'time' ? 'timeOfDay' : key]
  })
  const level = () => bag.neural ? sharedDial(bag.dial, company()) : -1
  let last, mine, available, mode
  function sync() {
    const own = bag.dial, best = level(), next = sockets[own], ready = !!next && !!bag.portions(next)
    if (last === best && mine === own && available === ready && mode === s.mode) return
    mode = s.mode
    last = best
    mine = own
    available = ready
    const hidden = mode !== 'walk' || best < 0 || best === 0 && own === undefined
    menu.parentElement.hidden = hidden
    if (hidden && !menu.hidden) close()
    for (const [group, key] of groups) group.hidden = !canSet(best, key)
    if (hidden) return
    const shared = best > (own ?? -1)
    const strip = socketSymbols.map((symbol, i) => `<i class="${i < best ? 'on' : ''}">${icon(symbol, 17)}</i>`).join('')
    panel.innerHTML = `<div>${shared ? icon(UsersRound, 17) : ''}<strong>${tr(...food(dialId).name)}</strong>${strip}</div>
      ${next ? `<button data-socket="${next}" ${ready ? '' : 'disabled'}>${icon(Plug, 18)}
        ${ready ? tr('Вставить ', 'Put in the ') + tr(...food(next).ask) : tr(...contacts[own])}
        ${icon(socketSymbols[own], 18)}</button>` : ''}`
  }
  return { sync, level, ...dialTrials(s, bag) }
}
