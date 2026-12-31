import { ArrowLeft, ChevronRight, FolderOpen, Globe, Link2, MessagesSquare, Play, Plus, Save, Settings, Trees, UserRound, UsersRound } from 'lucide'
import { openCrew } from './crewSave.js'
import { menuJoin } from './menuJoin.js'
import { crew, enterGame, game, gameLink } from './gameMode.js'
import { toggleLanguage, tr } from './language.js'
import { menuSaves, saveClock } from './menuSaves.js'
import { saveEntry, slotName, stillListed, unavailableSave, wireRemoval } from './saveList.js'
import { lakeside } from './menuLandscape.js'
import { resumeGame, takeResume } from './resume.js'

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
  if (go || url.hash.startsWith('#together=')) return false
  if (resumeGame(browser)) return true
  if (url.hash || crew) return false
  return game === 'tuesday' || !['season', 'sky', 'weather', 'time', 'event'].some(k => url.searchParams.has(k))
}

export function mainMenu({ app, icon, begin, language, settings, multiplayer, paused = false, save, discard, dialogue }) {
  const menu = document.createElement('main')
  menu.id = 'mainMenu'
  app.inert = true
  document.body.append(menu)
  menu.innerHTML = lakeside() + '<div class="menuSky"></div><div class="menuBody"></div>'
  const body = menu.querySelector('.menuBody')
  const interrupted = paused ? null : resumeGame()
  const active = paused || interrupted ? game : null
  const inStory = active === 'tuesday'
  let saves, current, listing = false, joining = false, deletedOriginal = false
  const button = (id, shape, label, note, attrs = '', end = ChevronRight) =>
    `<button id="${id}" ${attrs}>${icon(shape, 22)}<span>${label}${note ? '<small>' + note + '</small>' : ''}</span>${icon(end, 17)}</button>`
  function draw(notice = '') {
    if (joining) {
      menuJoin(body, icon)
      menu.scrollTop = 0
      return
    }
    saves = menuSaves()
    current = inStory ? saves.find(row => row.id === crew) : saves[0]
    const showContinue = inStory ? paused : !!current
    const recent = !listing && dialogue?.title()
    if (!saves.length) listing = false
    const title = tr('Снова вторник', 'Tuesday Again')
    const lobby = interrupted?.lobby
    const resumeLabel = lobby ? tr('Вернуться в лобби', 'Return to lobby') : tr('Продолжить игру', 'Resume game')
    const session = lobby ? [
      title, lobby.host ? tr('Ведущий', 'Host') : tr('Гость', 'Guest'), lobby.size + tr(' игрока', ' players'),
    ].join(' · ') : interrupted && [
      inStory ? title : tr('Просто гулять', 'Explore'),
      interrupted.together ? tr('Вместе', 'Together') : tr('В одиночку', 'Solo'),
      crew && slotName({ id: crew }),
    ].filter(Boolean).join(' · ')
    const rows = listing && saves.map((row, i) => {
      const saved = row.at && new Date(row.at).toLocaleString(tr('ru', 'en'), { dateStyle: 'medium', timeStyle: 'short' })
      const kind = inStory && row.id === crew ? tr('Сейчас', 'Playing') :
        row.together ? tr('Вместе', 'Together') : tr('В одиночку', 'Solo')
      return saveEntry(row, button('saved' + i, row.together ? UsersRound : UserRound, slotName(row) + ' · ' + saveClock(row),
        kind + (saved ? ' · ' + saved : ''), 'data-slot="' + i + '"' + (inStory && row.id === crew ? ' aria-current="true"' : '')), icon)
    })
    body.innerHTML = `<section class="frontPage" aria-labelledby="frontTitle">
      <h1 id="frontTitle">${tr('Кузнечное', 'Kuznechnoe')}</h1>
      ${notice ? `<p role="alert" tabindex="-1">${notice}</p>` : ''}
      ${listing ? `<button id="menuBack">${icon(ArrowLeft)}${tr('Назад', 'Back')}</button>
        <h2>${tr('Загрузить игру', 'Load game')}</h2>
        <div class="menuActions savedGames">${rows.join('')}</div>`
        : `${interrupted ? '<div class="menuActions resumeGame">' + button('menuResume', Play, resumeLabel, session, '', interrupted.together ? UsersRound : UserRound) + '</div>' : ''}
        ${paused && active === 'explore' ? '<div class="menuActions resumeWalk">' + button('menuExplore', Play, tr('Продолжить прогулку', 'Resume exploring'), 'Esc') + '</div>' : ''}
        <h2>${title}</h2>
        <div class="menuActions">
          ${showContinue ? button('menuContinue', Play, tr('Продолжить', 'Continue'), current ? slotName(current) + ' · ' + saveClock(current) : title) : ''}
          ${paused && inStory ? button('menuSave', Save, tr('Сохранить игру', 'Save game'), '', 'aria-haspopup="dialog"') : ''}
          ${button('menuNewGame', current || active ? Plus : Play, tr('Новая игра', 'New game'), current || inStory ? '' : tr('В одиночку', 'Solo story'))}
          ${button('menuLoad', FolderOpen, tr('Загрузить игру', 'Load game'), '', saves.length ? '' : 'disabled')}
          ${multiplayer ? `<div class="coopActions">
            ${button('menuTogether', UsersRound, tr('Начать вместе', 'Start together'), tr('Лобби на 2–4 игроков', 'Lobby for 2–4 players'))}
            ${button('menuJoin', Link2, tr('Войти', 'Join'), tr('Ссылка или код', 'Link or code'))}
          </div>` : ''}
        </div>
        ${active === 'explore' ? '' : '<div class="menuActions freeWalk">' + button('menuExplore', Trees, tr('Просто гулять', 'Explore'), tr('Свободная прогулка', 'Free roam')) + '</div>'}`}
      <div class="menuTools">
        <button id="menuSettings" aria-haspopup="dialog">${icon(Settings, 18)}${tr('Настройки', 'Settings')}</button>
        ${recent ? `<button id="pauseDialogue" title="${recent} · F2" aria-label="${recent}" aria-haspopup="dialog" aria-keyshortcuts="F2">${icon(MessagesSquare, 18)}${tr('Разговоры', 'Dialogue')}</button>` : ''}
        <button id="menuLanguage" lang="${tr('en', 'ru')}">${icon(Globe, 18)}${tr('English', 'Русский')}</button>
      </div>
    </section>`
    if (!listing) menu.querySelector('.menuActions button').classList.add('primary')
    else wireRemoval(body, saves, id => {
      if (inStory && id === crew) return discard()
      // The title may already have read the original bag before deletion.
      if (!id) deletedOriginal = true
      const index = saves.findIndex(row => row.id === id)
      draw()
      menu.querySelector(listing ? '#saved' + Math.min(index, saves.length - 1) : '.primary').focus()
    }, inStory ? crew : undefined)
    menu.scrollTop = 0
  }
  function launch(mode) {
    if (mode !== game) return enterGame(mode)
    if (interrupted && !takeResume(interrupted)) {
      // Another tab took the seat or removed this save. Drop the stale slot
      // from the address before returning to the title.
      const url = new URL(gameLink(game))
      url.searchParams.set('menu', '1')
      return location.replace(url.href)
    }
    menu.remove()
    app.inert = false
    begin(interrupted)
  }
  function resume(row) {
    if (!stillListed(row.id, row.together)) {
      draw(unavailableSave())
      menu.querySelector('[role="alert"]').focus()
      return
    }
    if (inStory && row.id === crew) return launch(game)
    if (row.id) openCrew(row.id, row.together)
    else if (crew) enterGame('tuesday')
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
      case 'menuResume': return launch(game)
      case 'menuContinue': return inStory ? launch(game) : resume(current)
      case 'menuSave': return save(() => {
        draw()
        menu.querySelector('#menuSave').focus()
      })
      case 'menuNewGame':
        // An empty title may have been left open while another window started the original story.
        return saves.length || inStory || deletedOriginal || crew || menuSaves().length ? openCrew() : launch('tuesday')
      case 'menuTogether': return openCrew(null, true)
      case 'menuJoin':
        joining = true
        draw()
        return
      case 'menuExplore': return launch('explore')
      case 'menuLoad': return list(true)
      case 'menuBack': return back()
      case 'menuSettings': return settings()
      case 'pauseDialogue': return dialogue.read()
      case 'menuLanguage':
        toggleLanguage()
        language()
        draw()
        menu.querySelector('#menuLanguage').focus()
    }
  }
  function back() {
    if (joining) {
      joining = false
      draw()
      menu.querySelector('#menuJoin').focus()
    } else if (listing) list(false)
    else if (paused) launch(game)
  }
  menu.onkeydown = e => {
    if (e.key === 'Escape') {
      e.preventDefault()
      if (!e.repeat) back()
      return
    }
    if (joining) return
    if (e.target.closest('.coopActions') && ['ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault()
      menu.querySelector(e.key === 'ArrowRight' ? '#menuJoin' : '#menuTogether').focus()
      return
    }
    if (!['ArrowDown', 'ArrowUp'].includes(e.key)) return
    e.preventDefault()
    const choices = [...menu.querySelectorAll('button:not(:disabled)')]
    const i = choices.indexOf(document.activeElement)
    choices[(i + (e.key === 'ArrowUp' ? -1 : 1) + choices.length) % choices.length].focus()
  }
  draw()
  menu.querySelector('.menuActions button').focus({ preventScroll: true })
  return { back, get depth() { return listing || joining ? 2 : 1 } }
}
