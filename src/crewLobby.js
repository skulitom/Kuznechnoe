import { ArrowLeft, Check, CheckCheck, Pencil, RefreshCw, UsersRound } from 'lucide'
import { crew, discarded, discardStory, gameLink } from './gameMode.js'
import { crewStartKey, readInvite } from './crewSave.js'
import { keepGroup, lastLobby } from './resume.js'
import { closeInviteQR, inviteBar, inviteNotice, loadWalkPeer, networkNotice, partyErrors, wireInvite } from './partyInvite.js'
import { walkParty } from './walkParty.js'
import { lobbySeats } from './lobbySeats.js'
import { partySize } from './partyPlayers.js'
import { lobbyRoster, preparation } from './lobbyRoster.js'
import { showWave, waveButton, waveKey } from './lobbyWave.js'
import { longest } from './names.js'
import { tune, tuning } from './tuning.js'
import { tr } from './language.js'
import { lakeside } from './menuLandscape.js'
import './crewLobby.css'

// The player has chosen a shared save, but no part of its world is needed
// yet. Only a local host/join action or a resumed seat can connect immediately.
export function crewLobby({ app, icon, start }) {
  if (!crew || window.localViews?.length || start === 'solo') return
  const invite = location.hash.startsWith('#together=') && readInvite(location.hash)
  const back = !location.hash && !start && lastLobby()
  const askHost = !location.hash && !start && !back && new URLSearchParams(location.search).get('play') === 'lobby'
  if (start !== 'host' && invite?.crew !== crew && !back && !askHost) return
  let host = back ? back.host : !invite
  const guestCode = invite?.code || back?.code
  const own = tr('Ваше имя', 'Your name')
  const main = document.createElement('main')
  main.id = 'crewLobby'
  main.classList.toggle('quiet', tuning.calm)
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
        <span id="lobbyReady">${icon(CheckCheck, 16)}<span>${tr('Готовы', 'Ready')}</span><b></b></span>
        <div role="group" aria-label="${tr('Сколько игроков ждать', 'Wait for at least how many players?')}">
          ${[2, 3, 4].map(n => `<button data-size="${n}" title="${tr('Ждать не менее ' + n + ' игроков', 'Wait for at least ' + n + ' players')}">${n}</button>`).join('')}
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
      <div class="lobbyInvite">${inviteBar(icon)}</div>
      <p id="lobbyStatus" role="status"></p>
      <button id="joinWalk" class="lobbyAction">${icon(UsersRound)}${host
        ? tr('Создать приглашение', 'Create invite') : tr('Войти в лобби', 'Join lobby')}</button>
      <div class="lobbyActions">
        <button id="readyWalk" class="lobbyAction">${icon(Check, 21)}<span></span></button>
        ${waveButton(icon)}
      </div>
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
  const field = $('#ownName'), roster = lobbyRoster($('.lobbyRoster'), icon)
  const ready = $('#readyWalk'), join = $('#joinWalk'), retry = $('#retryLobby')
  const progress = $('.lobbyLoading'), bar = $('[role=progressbar]')
  const wave = $('#waveLobby')
  const seats = lobbySeats({
    party: () => party, name: () => field.value, changed: draw,
    waved: (slot, name) => showWave(main, icon, slot, name, slot === party.slot),
  })
  const party = walkParty({ loadPeer: loadWalkPeer, lobby: seats, changed: status })
  let mode = 'idle', pass, gate, failure, leaving = false, timer, timerVotes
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
    const waiting = mode === 'idle'
    const error = failure || partyErrors()[mode]
    const players = seats.players(), count = players.size
    const connected = !host && mode === 'connected'
    const playing = connected && seats.playing
    const showing = !waiting && !error && (host || connected) && players.has(party.lead)
    const plan = $('.lobbyPlan')
    plan.hidden = !showing
    plan.querySelector('div').hidden = !host
    for (const b of plan.querySelectorAll('button')) b.setAttribute('aria-pressed', String(+b.dataset.size === seats.size))
    $('#lobbyCount').textContent = tr('Игроки', 'Players') + ' · ' + count + ' / ' + Math.max(count, seats.size)
    const votes = [...players.values()].filter(p => p[2]).length
    $('#lobbyReady b').textContent = votes
    $('#lobbyReady').classList.toggle('confirmed', votes > 0)
    const slot = host || party.slot !== party.lead ? party.slot : 1
    roster({ players, slot, lead: party.lead, host, showing, size: seats.size, percent: seats.percent, ready: seats.ready })
    $('.lobbyInvite').hidden = !host || !pass || !!error || count === partySize
    if ($('.lobbyInvite').hidden) closeInviteQR()
    const info = $('#lobbyStatus')
    info.classList.toggle('problem', !!error)
    const message = error || (waiting && host
      ? tr('Отправьте приглашение только тем, кому доверяете.', 'Share your invite only with friends you trust.')
      : waiting
      ? inviteNotice()
      : mode === 'returning' ? tr('Восстанавливаем связь…', 'Reconnecting…')
      : mode === 'connecting' ? tr('Подключаемся…', 'Connecting…')
      : playing ? tr('Друзья уже играют. Вы присоединитесь, как только загрузится посёлок.',
        'Your friends are already playing. You’ll join when the town loads.')
      : connected && !showing ? tr('Сверяемся с ведущим…', 'Checking in with the host…')
      : preparation(players, slot, seats.size))
    if (info.textContent !== message) info.textContent = message
    ready.hidden = !!error || waiting || playing
    wave.hidden = !showing || count < 2 || mode !== 'connected'
    ready.setAttribute('aria-pressed', String(seats.ready))
    ready.querySelector('span').textContent = seats.ready ? tr('Отменить готовность', 'Undo ready') : tr('Можно начинать', 'I’m ready')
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
    if (next === 'connecting' || next === 'returning') seats.reset()
    if (party.active) host = party.schedulesBlasts
    if (code && code !== pass) {
      closeInviteQR()
      pass = code
      wireInvite(icon, code + '~' + crew)
    }
    if (next === 'ended' && was === 'returning') failure = partyErrors(true).ended
    draw()
    sync()
  }
  function connect() {
    failure = null
    field.blur()
    if (invite || askHost) {
      const url = new URL(invite ? gameLink('tuesday', 'together=' + invite.ticket) : location.href)
      url.searchParams.delete('play')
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
    if (document.getElementById('inviteQR')?.open) return
    if (e.type !== 'keydown' || e.isComposing || e.repeat) return
    waveKey(e, wave)
    if (e.key === 'Escape' || e.key === 'Enter' && e.target === field) {
      e.preventDefault()
      if (e.target === field) field.blur()
      else leave()
    }
  }
  function preserve() {
    if (leaving || discarded) return
    saveName()
    if (mode === 'idle') return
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
  wave.onclick = () => party.lobbyWave()
  join.onclick = connect
  retry.onclick = () => {
    if (!failure) return connect()
    // Retrying the town is already a choice to resume. Keep the same
    // seat through pagehide without another trip through the title.
    const url = new URL(location.href)
    url.searchParams.set('play', askHost && mode === 'idle' ? 'lobby' : '1')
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
    if (was !== seats.percent) {
      $('.mine').style.setProperty('--filled', seats.percent + '%')
      if (seats.percent === 100) draw()
    }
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
  } else if (start === 'host' || start === 'join') connect()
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
      closeInviteQR()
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
