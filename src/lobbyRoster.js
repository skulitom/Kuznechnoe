import { Check, UserRoundPlus } from 'lucide'
import { seatPortrait } from './equipmentPortrait.js'
import { markerColor } from './partyPlayers.js'
import { tr } from './language.js'

const player = (slot, name) => name || tr('Игрок ', 'Player ') + (slot + 1)

// The host's size is a minimum. Even extra friends who arrive before
// launch need to finish loading and agree to start.
export function preparation(players, self, size) {
  const missing = size - players.size
  const mine = players.get(self)
  if (!mine) return tr('Подключаемся…', 'Connecting…')
  if (missing > 0) {
    if (players.size === 1 && !mine[2]) return tr(
      'Пригласите друзей. Отметить готовность можно уже сейчас.',
      'Invite your friends. You can get ready while the town loads.',
    )
    return tr(['', 'Ждём ещё одного игрока.', 'Ждём ещё двоих.', 'Ждём ещё троих.'][missing],
      missing === 1 ? 'Waiting for one more player.' : `Waiting for ${missing} more players.`)
  }
  const waiting = [], loading = []
  for (const [n, [name, percent, ready]] of players) {
    if (!ready) waiting.push(player(n, name))
    if (percent < 100) loading.push(player(n, name))
  }
  if (!mine[2]) return waiting.length === 1
    ? tr('Осталось только вам подтвердить готовность.', 'Your friends are ready. Confirm when you’re ready.')
    : tr('Начнём, когда все будут готовы и посёлок загрузится.', 'We’ll start when everyone’s ready and the town has loaded.')
  if (waiting.length === 1) return tr(`Ещё собирается · ${waiting[0]}`, `Waiting for ${waiting[0]} to get ready.`)
  if (waiting.length) return tr(`Ещё не готовы · ${waiting.length}`, `Waiting for ${waiting.length} more players to get ready.`)
  if (!loading.length) return tr('Начинаем вместе…', 'Starting together…')
  if (loading.length === 1 && mine[1] === 100) return tr(
    `Посёлок ещё загружается · ${loading[0]}`, `Waiting for ${loading[0]} to finish loading.`,
  )
  return tr('Все готовы. Посёлок ещё загружается.', 'Everyone’s ready. The town is still loading.')
}

// Keep each seat (and the active name input) in place across progress
// reports. Only arrivals and departures add or remove a portrait.
export function lobbyRoster(box, icon) {
  const me = box.querySelector('.mine')
  const yes = icon(Check, 15) + tr('Готово', 'Ready')
  const vacant = `<div class="lobbySeat vacant"><i>${icon(UserRoundPlus, 20)}</i>${tr('Ждём друга', 'Waiting for a friend')}</div>`
  const update = (element, text) => {
    if (element.textContent !== text) element.textContent = text
  }
  function seat(row, slot, percent, detail, ready) {
    if (row.style.order !== String(slot)) {
      row.style.order = slot
      row.style.setProperty('--dye', markerColor(slot))
      row.querySelector('i').innerHTML = seatPortrait(slot)
    }
    row.style.setProperty('--filled', percent + '%')
    update(row.querySelector('small'), detail)
    const status = row.querySelector('b')
    if (status.classList.contains('confirmed') !== ready || !status.textContent) {
      status.classList.toggle('confirmed', ready)
      status.innerHTML = ready ? yes : tr('Ждём', 'Waiting')
    }
  }
  return ({ players, slot, lead, host, showing, size, percent, ready }) => {
    seat(me, slot, percent, host ? tr('Вы · Ведущий', 'You · Host') : tr('Вы', 'You'), ready)
    me.querySelector('b').hidden = !showing
    for (const row of box.querySelectorAll('[data-slot]')) {
      const n = +row.dataset.slot
      if (!showing || slot === n || !players.has(n)) row.remove()
    }
    if (showing) {
      for (const [n, [name, loaded, willing]] of players) {
        if (n === slot) continue
        let row = box.querySelector(`[data-slot="${n}"]`)
        if (!row) {
          row = document.createElement('div')
          row.className = 'lobbySeat'
          row.dataset.slot = n
          row.innerHTML = '<i></i><div><strong></strong><small></small></div><b></b>'
          box.append(row)
        }
        update(row.querySelector('strong'), player(n, name))
        const detail = n === lead ? tr('Ведущий · ', 'Host · ') + loaded + '%'
          : loaded === 100 ? tr('Посёлок загружен', 'Town loaded') : tr('Загрузка ', 'Loading ') + loaded + '%'
        seat(row, n, loaded, detail, willing)
      }
    }
    const blanks = [...box.querySelectorAll('.vacant')]
    const count = showing ? Math.max(0, size - players.size) : 0
    for (const extra of blanks.slice(count)) extra.remove()
    for (let i = blanks.length; i < count; i++) box.insertAdjacentHTML('beforeend', vacant)
  }
}
