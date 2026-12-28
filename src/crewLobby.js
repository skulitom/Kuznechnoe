import { ArrowLeft, Check, Copy, Pencil, RefreshCw, UserRoundPlus, UsersRound } from 'lucide'
import { crew, discarded, discardStory, gameLink } from './gameMode.js'
import { crewStartKey, readInvite } from './crewSave.js'
import { keepGroup, lastLobby } from './resume.js'
import { loadWalkPeer, networkNotice, partyErrors, wireInvite } from './partyInvite.js'
import { walkParty } from './walkParty.js'
import { lobbySeats } from './lobbySeats.js'
import { markerColor, partySize } from './partyPlayers.js'
import { seatPortrait } from './equipmentPortrait.js'
import { longest } from './names.js'
import { tune, tuning } from './tuning.js'
import { tr } from './language.js'
import { lakeside } from './menuLandscape.js'
import './crewLobby.css'

// The player has chosen a shared save, but no part of its world is needed
// yet. Only a local host action or a resumed seat may connect immediately.
export function crewLobby({ app, icon, start }) {
  if (!crew || window.localViews?.length || start === 'solo') return
  const invite = location.hash.startsWith('#together=') && readInvite(location.hash)
  const back = !location.hash && !start && lastLobby()
  if (start !== 'host' && invite?.crew !== crew && !back) return
  let host = back ? back.host : !invite
  const guestCode = invite?.code || back?.code
  const standalone = location.protocol === 'file:'
  const copy = standalone ? tr('Скопировать код', 'Copy code') : tr('Скопировать ссылку', 'Copy link')
  const own = tr('Ваше имя', 'Your name')
  const main = document.createElement('main')
  main.id = 'crewLobby'
  main.setAttribute('aria-labelledby', 'lobbyTitle')
  main.innerHTML = lakeside() + `<div class="lobbyPage">
    <button id="leaveWalk">${icon(ArrowLeft, 17)}${tr('В главное меню', 'Main menu')}</button>
    <div class="lobbyHeading">
      <div>${icon(UsersRound, 18)}${tr('Снова вторник', 'Tuesday Again')}</div>
      <h1 id="lobbyTitle">${tr('Лобби', 'Lobby')}</h1>
    </div>
    <div class="lobbyGroup">
      <div class="lobbyPlan">
        <b id="lobbyCount"></b>
        <div role="group" aria-label="${tr('Число игроков', 'Group size')}">
          ${[2, 3, 4].map(n => `<button data-size="${n}">${n}</button>`).join('')}
        </div>
      </div>
      <div class="lobbyRoster">
        <div class="lobbySeat mine">
          <i></i>
          <div><label><input id="ownName" aria-label="${own}" placeholder="${own}" maxlength="${longest}"
            autocomplete="nickname" autocapitalize="words" enterkeyhint="done" spellcheck="false">${icon(Pencil, 13)}</label>
            <small></small></div>
          <b></b>
        </div>
      </div>
      <div class="lobbyInvite">
        <input id="inviteLink" aria-label="${tr('Приглашение', 'Invite')}" readonly>
        <button id="copyInvite">${icon(Copy, 16)}${copy}</button>
      </div>
      <p id="lobbyStatus" role="status"></p>
      <button id="joinWalk" class="lobbyAction">${icon(UsersRound)}${tr('Войти в лобби', 'Join lobby')}</button>
      <button id="readyWalk" class="lobbyAction">${icon(Check, 21)}<span></span></button>
      <button id="retryLobby" class="lobbyAction">${icon(RefreshCw)}${tr('Повторить', 'Try again')}</button>
      <details><summary>${tr('Как устроено подключение', 'How friends connect')}</summary>${networkNotice()}</details>
    </div>
    <div class="lobbyLoading">
      <div><span></span><b></b></div>
      <div role="progressbar" aria-label="${tr('Загрузка посёлка', 'Loading the town')}" aria-valuemin="0" aria-valuemax="100"><i></i></div>
    </div>
  </div>`
  app.inert = true
  document.body.append(main)
  const $ = selector => main.querySelector(selector)
  const field = $('#ownName'), roster = $('.lobbyRoster'), me = $('.mine')
  const portraits = Array.from({ length: partySize }, (_, n) => seatPortrait(n))
  const ready = $('#readyWalk'), join = $('#joinWalk'), retry = $('#retryLobby')
  const progress = $('.lobbyLoading'), bar = $('[role=progressbar]')
  const yes = icon(Check, 15) + tr('Готово', 'Ready')
  const seats = lobbySeats({ party: () => party, name: () => field.value, changed: draw })
  const party = walkParty({ loadPeer: loadWalkPeer, lobby: seats, changed: status })
  let mode = 'idle', pass, gate, lastRoster, failure, leaving = false, timer, timerVotes
  field.value = tuning.name
  function saveName() {
    clearTimeout(timer)
    if (field.value !== tuning.name) tune('name', field.value)
  }
  field.oninput = () => {
    clearTimeout(timer)
    timer = setTimeout(saveName, 500)
  }
  field.onblur = () => {
    saveName()
    field.value = tuning.name
  }
  function draw() {
    if (!seats.open || leaving) return
    const waiting = !host && mode === 'idle'
    const error = failure || partyErrors()[mode]
    const friends = seats.players(), count = friends.size
    const total = Math.max(count, seats.size)
    const choosing = host && !error
    const plan = $('.lobbyPlan')
    plan.hidden = waiting || !!error
    plan.querySelector('div').hidden = !choosing
    for (const b of plan.querySelectorAll('button')) b.setAttribute('aria-pressed', String(+b.dataset.size === seats.size))
    $('#lobbyCount').textContent = tr('Игроки', 'Players') + ' · ' + count + ' / ' + total
    const showing = !waiting && !error && (host || mode === 'connected')
    const slot = host || party.slot !== party.lead ? party.slot : 1
    friends.delete(slot)
    const layout = JSON.stringify([showing, host, slot, party.lead, total, [...friends]])
    if (layout !== lastRoster) {
      lastRoster = layout
      for (const row of [...roster.children]) if (row !== me) row.remove()
      me.style.order = slot
      me.style.setProperty('--dye', markerColor(slot))
      me.querySelector('i').innerHTML = portraits[slot]
      me.querySelector('small').textContent = host ? tr('Вы · Ведущий', 'You · Host') : tr('Вы', 'You')
      if (showing) {
        for (const [n, [name, loaded, willing]] of friends) {
          const detail = [n === party.lead ? tr('Ведущий', 'Host') : '', loaded < 100 ? tr('Загрузка ', 'Loading ') + loaded + '%' : ''].filter(Boolean).join(' · ')
          roster.insertAdjacentHTML('beforeend', `<div class="lobbySeat" data-slot="${n}" style="order:${n};--dye:${markerColor(n)}">
            <i>${portraits[n]}</i><div><strong>${name || tr('Игрок ', 'Player ') + (n + 1)}</strong>${detail ? `<small>${detail}</small>` : ''}</div>
            <b class="${willing ? 'confirmed' : ''}">${willing ? yes : tr('Ждём', 'Waiting')}</b></div>`)
        }
        for (let i = friends.size + 1; i < total; i++) {
          roster.insertAdjacentHTML('beforeend', `<div class="lobbySeat vacant">
            <i>${icon(UserRoundPlus, 20)}</i>${tr('Ждём друга', 'Waiting for a friend')}</div>`)
        }
      }
    }
    const voted = me.querySelector('b')
    voted.hidden = !showing
    voted.classList.toggle('confirmed', seats.ready)
    voted.innerHTML = seats.ready ? yes : tr('Ждём', 'Waiting')
    $('.lobbyInvite').hidden = !host || !pass || !!error || count === partySize
    const info = $('#lobbyStatus')
    info.classList.toggle('problem', !!error)
    const others = [...friends.values()]
    const everyone = seats.ready && count >= seats.size && others.every(p => p[2])
    const loaded = seats.percent === 100 && others.every(p => p[1] === 100)
    const message = error || (waiting
      ? tr('Вас пригласили играть вместе. Входите, только если доверяете ведущему. При прямом подключении друзья могут видеть IP-адреса друг друга.',
        'You’re invited to play together. Only join a host you trust. Friends on a direct connection can see each other’s IP addresses.')
      : mode === 'returning' ? tr('Восстанавливаем связь…', 'Reconnecting…')
      : mode === 'connecting' ? tr('Подключаемся…', 'Connecting…')
      : everyone && loaded ? tr('Начинаем вместе…', 'Starting together…')
      : everyone ? tr('Все готовы. Посёлок ещё загружается.', 'Everyone’s ready. The town is still loading.')
      : tr('Начнём, когда все будут готовы и посёлок загрузится.', 'We’ll start when everyone’s ready and the town has loaded.'))
    if (info.textContent !== message) info.textContent = message
    ready.hidden = !!error || waiting
    ready.setAttribute('aria-pressed', String(seats.ready))
    ready.querySelector('span').textContent = seats.ready ? tr('Подождите', 'Undo ready') : tr('Можно начинать', 'I’m ready')
    join.hidden = !waiting || !!error
    retry.hidden = !error
  }
  // A click during loading is an intention. Only a live game with its
  // first host snapshot may send an actual ready vote.
  function sync() {
    if (!seats.open || !gate || gate.waiting < 2 || !party.active) return
    if (gate.voted(party.slot) !== seats.ready) gate.toggle()
  }
  function status(next, code) {
    const was = mode
    mode = next
    if (party.active) host = party.schedulesBlasts
    if (code && code !== pass) {
      if (pass) $('#copyInvite').innerHTML = icon(Copy, 16) + copy
      pass = code
      wireInvite($('#inviteLink'), $('#copyInvite'), icon, code + '~' + crew)
    }
    if (next === 'ended' && was === 'returning') failure = partyErrors(true).ended
    draw()
    sync()
  }
  function connect() {
    failure = null
    field.blur()
    if (invite) {
      const url = new URL(gameLink('tuesday', 'together=' + invite.ticket))
      url.hash = ''
      try { history.replaceState(history.state, '', url) } catch { /* Local file. */ }
    }
    party.start(host ? undefined : guestCode)
  }
  function leave() {
    leaving = true
    saveName()
    keepGroup(null)
    party.leave()
    discardStory()
  }
  // Escape, WASD and the other shortcuts belong to the lobby until launch.
  function keys(e) {
    e.stopImmediatePropagation()
    if (e.type !== 'keydown' || e.isComposing || e.repeat) return
    if (e.key === 'Escape' || e.key === 'Enter' && e.target === field) {
      e.preventDefault()
      if (e.target === field) field.blur()
      else leave()
    }
  }
  function preserve() {
    if (leaving || discarded) return
    saveName()
    if (party.active) {
      keepGroup({ ...party.session, lobby: true, waiting: seats.size })
      party.pause()
    } else if (host) {
      try { sessionStorage.setItem(crewStartKey, 'host.' + crew) } catch {}
    } else if (!location.hash && guestCode) {
      try { history.replaceState(history.state, '', gameLink('tuesday', 'together=' + guestCode + '~' + crew)) } catch {}
    }
  }
  const events = new AbortController()
  for (const type of ['keydown', 'keyup']) window.addEventListener(type, keys, { capture: true, signal: events.signal })
  window.addEventListener('pagehide', preserve, { signal: events.signal })
  window.addEventListener('pageshow', e => { if (e.persisted) location.reload() }, { signal: events.signal })
  $('#leaveWalk').onclick = leave
  join.onclick = connect
  retry.onclick = () => {
    if (!failure) return connect()
    // Retrying the town is already a choice to resume. Keep the same
    // seat through pagehide without another trip through the title.
    const url = new URL(location.href)
    url.searchParams.set('play', '1')
    try { history.replaceState(history.state, '', url) } catch { /* Local file. */ }
    location.reload()
  }
  ready.onclick = () => {
    seats.toggle()
    sync()
  }
  for (const b of main.querySelectorAll('[data-size]')) b.onclick = () => {
    seats.plan(+b.dataset.size)
    gate?.size(seats.size)
  }
  function loading(value, label) {
    if (!seats.open) return
    const was = seats.percent
    seats.progress(value)
    if (was === seats.percent && progress.querySelector('span').textContent === label) return
    progress.querySelector('span').textContent = label
    progress.querySelector('b').textContent = seats.percent + '%'
    bar.setAttribute('aria-valuenow', seats.percent)
    bar.firstElementChild.style.transform = 'scaleX(' + seats.percent / 100 + ')'
  }
  draw()
  loading(0, tr('Загружаем посёлок…', 'Loading the town…'))
  if (back) {
    if (host) seats.plan(back.waiting)
    party.start(back.code, back)
  } else if (host) connect()
  return {
    party, status, sync, loading,
    get open() { return seats.open },
    get size() { return seats.size },
    loaded(hooks, votes) {
      gate = votes
      loading(1, tr('Посёлок загружен', 'Town loaded'))
      party.enter(hooks)
      // Try again after back pressure on a reliable channel.
      timerVotes = setInterval(sync, 1000)
    },
    failed(message) {
      failure = message
      progress.hidden = true
      draw()
    },
    finish() {
      saveName()
      seats.close()
      clearInterval(timerVotes)
      events.abort()
      main.remove()
      main.replaceChildren()
      app.inert = false
      keepGroup(null)
    },
  }
}
