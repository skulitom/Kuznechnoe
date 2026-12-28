import { Hand } from 'lucide'
import { tr } from './language.js'
import { lobbyWaveMs } from './lobbySeats.js'
import './lobbyWave.css'

export function waveButton(icon) {
  const label = tr('Помахать друзьям', 'Wave to friends')
  return `<button id="waveLobby" type="button" aria-label="${label}" title="${label} · V" aria-keyshortcuts="V">
    ${icon(Hand, 20)}<kbd aria-hidden="true">V</kbd>
  </button><span class="spoken lobbyGreeting" role="status"></span>`
}

export function waveKey(event, button) {
  if (event.code !== 'KeyV' || event.repeat || event.isComposing || event.ctrlKey || event.altKey || event.metaKey ||
    event.target.tagName === 'INPUT' || !button || button.hidden) return
  event.preventDefault()
  button.click()
}

// Put the wave on the portrait itself. A new occupant gets a new
// portrait, so nobody inherits the last visitor's greeting.
export function showWave(root, icon, slot, name, mine) {
  const seat = mine ? '.lobbySeat.mine i' : `.lobbySeat[data-slot="${slot}"] i`
  const portrait = root.querySelector(seat + `, .companion[data-slot="${slot}"] .partyHead`)
  const news = root.querySelector('.lobbyGreeting')
  if (!portrait || !news) return
  const badge = document.createElement('span')
  badge.className = 'lobbyHello'
  badge.setAttribute('aria-hidden', 'true')
  badge.innerHTML = icon(Hand, 16)
  portrait.append(badge)
  const who = name || tr('Игрок ', 'Player ') + (slot + 1)
  news.textContent = mine ? tr('Вы помахали друзьям', 'You waved') : who + tr(' машет рукой', ' waved')
  const button = mine && root.querySelector('#waveLobby')
  if (button) button.setAttribute('aria-disabled', 'true')
  setTimeout(() => {
    badge.remove()
    if (button) button.removeAttribute('aria-disabled')
    if (!root.querySelector('.lobbyHello')) news.textContent = ''
  }, lobbyWaveMs)
}
