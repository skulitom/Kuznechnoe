import { ArrowLeft, ChevronRight, FolderOpen, Globe, Play, Plus, Settings, Trees, UserRound, UsersRound } from 'lucide'
import { openCrew } from './crewSave.js'
import { crew, enterGame, game, gameLink } from './gameMode.js'
import { toggleLanguage, tr } from './language.js'
import { menuSaves } from './menuSaves.js'
import { lakeside } from './menuLandscape.js'
import { hadGroup } from './resume.js'

// A mode or slot already chosen by the player can require a navigation.
// Consume the launch flag once so copied links still open the ordinary menu.
export function showTitle(browser) {
  const url = new URL(browser.location.href)
  const go = url.searchParams.get('play') === '1'
  const menu = url.searchParams.has('menu')
  if (go || menu) {
    url.searchParams.delete('play')
    url.searchParams.delete('menu')
    try { browser.history.replaceState(browser.history.state, '', url) } catch { /* Local file. */ }
  }
  if (menu) return true
  // A saved position can wait until a game is chosen. A shared session
  // reconnects straight away so friends needn't wait at the title screen.
  if (go || url.hash || crew || hadGroup(browser)) return false
  return game === 'tuesday' || !['season', 'sky', 'weather', 'time', 'event'].some(k => url.searchParams.has(k))
}

export function returnToMenu() {
  const url = new URL(gameLink(game))
  url.searchParams.set('menu', '1')
  location.assign(url.href)
}

const slotName = row => row.id ? '№ ' + row.id.slice(-4).toUpperCase() : tr('Первая история', 'Original story')
const clock = row => tr('День ', 'Day ') + row.day + ' · ' + row.time

export function mainMenu({ app, icon, begin, language, settings, multiplayer }) {
  const menu = document.createElement('main')
  menu.id = 'mainMenu'
  app.inert = true
  document.body.append(menu)
  menu.innerHTML = lakeside() + '<div class="menuSky"></div><div class="menuBody"></div>'
  const body = menu.querySelector('.menuBody')
  const saves = menuSaves()
  let listing = false
  const button = (id, shape, label, note, attrs = '') =>
    `<button id="${id}" ${attrs}>${icon(shape, 22)}<span>${label}${note ? '<small>' + note + '</small>' : ''}</span>${icon(ChevronRight, 17)}</button>`
  function draw() {
    const current = saves[0], title = tr('Снова вторник', 'Tuesday Again')
    const rows = saves.map((row, i) => {
      const saved = row.at && new Date(row.at).toLocaleString(tr('ru', 'en'), { dateStyle: 'medium', timeStyle: 'short' })
      return button('saved' + i, row.together ? UsersRound : UserRound, slotName(row) + ' · ' + clock(row),
        (row.together ? tr('Вместе', 'Together') : tr('В одиночку', 'Solo')) + (saved ? ' · ' + saved : ''), 'data-slot="' + i + '"')
    })
    body.innerHTML = `<div class="menuTools">
      <button id="menuLanguage">${icon(Globe, 17)}${tr('English', 'Русский')}</button>
      <button id="menuSettings" aria-label="${tr('Настройки', 'Settings')}" aria-haspopup="dialog">${icon(Settings, 19)}</button>
    </div>
    <section class="frontPage" aria-labelledby="frontTitle">
      <div class="menuRegion">${tr('Ленинградская область', 'Leningrad Oblast')}</div>
      <h1 id="frontTitle">${tr('Кузнечное', 'Kuznechnoe')}</h1>
      ${listing ? `<button id="menuBack">${icon(ArrowLeft)}${tr('Назад', 'Back')}</button>
        <h2>${tr('Загрузить игру', 'Load game')}</h2>
        <div class="menuActions savedGames">${rows.join('')}</div>`
        : `<h2>${title}</h2>
        <div class="menuActions">
          ${current ? button('menuContinue', Play, tr('Продолжить', 'Continue'), slotName(current) + ' · ' + clock(current)) : ''}
          ${button('menuNewGame', current ? Plus : Play, tr('Новая игра', 'New game'), current ? '' : tr('В одиночку', 'Solo story'))}
          ${button('menuLoad', FolderOpen, tr('Загрузить игру', 'Load game'), '', current ? '' : 'disabled')}
          ${multiplayer ? button('menuTogether', UsersRound, tr('Начать вместе', 'Start together')) : ''}
        </div>
        <div class="menuActions freeWalk">
          ${button('menuExplore', Trees, tr('Просто гулять', 'Explore'), tr('Свободная прогулка', 'Free roam'))}
        </div>`}
    </section>`
    menu.scrollTop = 0
  }
  function launch(mode) {
    if (mode !== game) return enterGame(mode)
    menu.remove()
    app.inert = false
    begin()
  }
  function resume(row) {
    if (row.id) openCrew(row.id, row.together)
    else launch('tuesday')
  }
  function list(open) {
    listing = open
    draw()
    menu.querySelector(open ? '[data-slot]' : '#menuLoad')?.focus()
  }
  menu.onclick = event => {
    const b = event.target.closest('button')
    if (!b || b.disabled) return
    if (b.dataset.slot != null) return resume(saves[+b.dataset.slot])
    switch (b.id) {
      case 'menuContinue': return resume(saves[0])
      case 'menuNewGame': return saves.length ? openCrew() : launch('tuesday')
      case 'menuTogether': return openCrew(null, true)
      case 'menuExplore': return launch('explore')
      case 'menuLoad': return list(true)
      case 'menuBack': return list(false)
      case 'menuSettings': return settings()
      case 'menuLanguage':
        toggleLanguage()
        language()
        draw()
        menu.querySelector('#menuLanguage').focus()
    }
  }
  menu.onkeydown = e => {
    if (e.key === 'Escape' && listing) return list(false)
    if (!['ArrowDown', 'ArrowUp'].includes(e.key)) return
    e.preventDefault()
    const choices = [...menu.querySelectorAll('button:not(:disabled)')]
    const i = choices.indexOf(document.activeElement)
    choices[(i + (e.key === 'ArrowUp' ? -1 : 1) + choices.length) % choices.length].focus()
  }
  draw()
  menu.querySelector('.menuActions button').focus({ preventScroll: true })
}
