import { UsersRound, Check, Copy, Footprints, UserRoundPlus, MapPin, LogOut, Hand, Navigation2, ChevronsDown } from 'lucide'
import { tr } from './language.js'
import { invitation, inviteText, position, walkParty } from './walkParty.js'
import { trailWalker } from './trailWalker.js'
import { waveDuration, wavePose } from './wave.js'
import './together.css'

const el = (id) => document.getElementById(id)

export function together({ world, s, player, dialog, modal, icon, tell, startHost, travel, reduced, invalidate, onConditions, onThrow }) {
  let mode = 'idle',
    pass,
    guestCode = '',
    host = false,
    other,
    last,
    avatar,
    moving = 0
  let waving = 0, incoming = 0, reply = 0
  const hud = document.createElement('div')
  hud.id = 'walkFriend'
  hud.className = 'glass'
  hud.hidden = true
  hud.innerHTML = `<svg class="walkerBadge" width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="16" r="16" fill="#10252f"/>
      <path fill="currentColor" d="M5 27q11-13 22 0a16 16 0 0 1-22 0"/>
      <rect x="7" y="8" width="18" height="16" rx="7" fill="#d69c77"/>
      <path fill="none" stroke="#37262a" stroke-width="1.6" stroke-linecap="round" d="M12 16v1m8-1v1m-6 3q2 1.7 4 0"/>
      <path fill="currentColor" d="M6 12a10 10 0 0 1 20 0"/>
      <rect x="5" y="10" width="22" height="4" rx="2" fill="#24384a"/>
      <path d="M14 11h4v2h-4z" fill="#ffe6bd"/>
    </svg><span>${icon(Navigation2, 16)}<svg class="acrobat" hidden width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="15" cy="4" r="3"/>
      <path d="M14 9Q6 8 6 15L13 20L17 13L21 15M14 9L12 14L18 16" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    </svg><b></b></span>
    <button id="wave" aria-keyshortcuts="V">${icon(Hand, 19)}<span></span><kbd aria-hidden="true">V</kbd></button>
    <button id="duoCrouch">${icon(ChevronsDown, 21)}</button>`
  const pointer = hud.querySelector('span svg')
  const acrobat = hud.querySelector('.acrobat')
  const meters = hud.querySelector('b')
  const button = hud.querySelector('#wave')
  const crouch = hud.querySelector('#duoCrouch')
  const caption = button.querySelector('span')
  button.onclick = wave
  el('app').append(hud)

  function busy() {
    return s.swimming || player.climbing || world.cats.petting || s.binoculars
  }
  function wave() {
    if (s.mode !== 'walk' || modal.open || waving || busy()) return
    waving = waveDuration
    reply = 0
    party.wave()
    invalidate()
  }
  function showFriend(y) {
    const dx = other.x - s.x, dz = other.z - s.z
    const angle = Math.atan2(dx, -dz) + s.yaw
    const turn = 'rotate(' + Math.round(angle * 180 / Math.PI) + 'deg)'
    if (pointer.style.transform !== turn) pointer.style.transform = turn
    const distance = Math.hypot(dx, dz, other.y - y)
    const cue = s.flip ? tr('Сальто назад!', 'Backflip!')
      : s.onShoulders ? tr('Прыгай, когда друг встаёт', 'Jump as they stand')
      : other.onShoulders && s.crouch >= 0.55 && distance < 2 ? tr('Встань для толчка', 'Stand to boost')
      : other.crouch >= 0.55 && !other.onShoulders && !other.jumping && !other.swimming && !s.jump && distance < 3.5
        ? tr('Прыгай на плечи', 'Jump onto shoulders') : ''
    const label = cue || Math.round(distance) + tr(' м', ' m')
    if (meters.textContent !== label) {
      hud.classList.toggle('boost', !!cue)
      meters.textContent = label
      meters.setAttribute('aria-label', cue || tr('До друга ', 'Distance to friend ') + label)
    }
    if (s.flip && !reduced) acrobat.style.transform = 'rotate(' + (-360 * s.flip) + 'deg)'
    if (pointer.hasAttribute('hidden') !== !!s.flip) {
      pointer.toggleAttribute('hidden', !!s.flip)
      acrobat.toggleAttribute('hidden', !s.flip)
    }
    const text = waving ? tr('Машу рукой', 'Waving…')
      : reply ? tr('Помахать в ответ', 'Wave back') : tr('Помахать', 'Wave')
    if (caption.textContent !== text) caption.textContent = text
    const disabled = !!(waving || busy())
    if (button.disabled !== disabled) button.disabled = disabled
    hud.classList.toggle('reply', reply > 0)
    crouch.classList.toggle('held', s.crouch > 0.55)
    if (hud.hidden) {
      hud.classList.toggle('guest', !host)
      hud.hidden = false
    }
  }

  const standalone = location.protocol === 'file:'
  const privateCopy = !!window.localViews?.length
  const localAddress = /^(localhost|127\.0\.0\.1|\[::1\]|0\.0\.0\.0)$/.test(location.hostname)
  const showing = () => modal.open && modal.classList.contains('together')
  const label = () => tr('Гулять вместе', 'Walk together')
  const distance = () => Math.round(Math.hypot(other.x - last.x, other.z - last.z, other.y - last.y))
  const errors = () => ({
    invalid: tr('Проверьте ссылку или код приглашения.', 'Check your invitation link or code.'),
    offline: tr(
      'Не удалось установить соединение. Проверьте интернет или попробуйте другую сеть.',
      'Couldn’t connect. Check your internet connection or try another network.',
    ),
    full: tr('В этой прогулке уже двое.', 'Two people are already on this walk.'),
    expired: tr(
      'Приглашение недоступно. Попросите друга создать новое.',
      'This invite is unavailable. Ask your friend to create a new one.',
    ),
    lost: tr('Связь потеряна. Попробуйте подключиться снова.', 'Connection lost. Try joining again.'),
    ended: tr('Прогулка вдвоём завершена.', 'Your friend ended the walk.'),
  })
  function meet(p) {
    const at = player.beside(p)
    if (at.error) {
      tell(at.error)
      return false
    }
    travel({ ...at, yaw: Math.atan2(at.x - p.x, at.z - p.z), pitch: 0.08 })
    remember()
    return true
  }
  function remember() {
    if (party.active && s.mode === 'walk') last = position(s, player)
    return last
  }
  const party = walkParty({
    // PeerJS probes WebRTC on import. Keep that work out of solo walks.
    loadPeer: async () => {
      const { Peer } = await import('peerjs')
      return id => new Peer(id, { secure: true, debug: 0 })
    },
    sample: remember,
    conditions: () => s,
    onConditions,
    onThrow,
    receive(p, first) {
      if (first && !meet(p)) {
        party.leave()
        return
      }
      if (!avatar) {
        avatar = trailWalker()
        world.addVisitor(avatar.root)
      }
      if (!other || p.snowball !== other.snowball || Object.keys(p).some((k) => p[k] !== other[k])) {
        moving = 0.64
        invalidate()
      }
      other = p
    },
    onWave() {
      if (incoming || !other || other.swimming || other.climbing) return
      incoming = waveDuration
      if (!waving) reply = 5
      tell(tr('Друг машет рукой!', 'Your friend waved!'), 2300)
      invalidate()
    },
    changed(next, code) {
      const was = mode
      mode = next
      pass = code
      if (mode !== 'connected') {
        waving = incoming = reply = 0
        s.wave = null
        hud.hidden = true
        other = null
        avatar?.update(null)
        invalidate()
      }
      if (!party.active) last = null
      const message = errors()[next]
      updateButton()
      if (next === 'connected') {
        if (showing()) modal.close()
        tell(
          tr(
            'Друг рядом · Встретиться снова можно в меню «Вместе»',
            'Walking together · Use Together to meet again',
          ),
          3900,
        )
      } else if (next !== 'idle') {
        if (was === 'connected' && next === 'waiting')
          tell(tr('Друг вышел. Приглашение ещё действует.', 'Your friend left. The invite is still active.'))
        if (showing()) open()
        else if (message) tell(message, 5000)
      }
    },
  })
  function updateButton() {
    const b = el('together')
    if (!b) return
    b.hidden = !world
    b.dataset.session = mode
    el('sharedConditions').hidden = mode !== 'connected'
    b.title = b.ariaLabel = label()
    b.innerHTML = icon(UsersRound, 19) + '<span>' + tr('Вместе', 'Together') + '</span>'
  }
  function mount() {
    const b = document.createElement('button')
    b.className = 'glass pill'
    b.id = 'together'
    b.setAttribute('aria-haspopup', 'dialog')
    b.onclick = open
    el('tools').prepend(b)
    const shared = document.createElement('div')
    shared.id = 'sharedConditions'
    shared.innerHTML = icon(UsersRound, 16) + tr('Общие настройки для двоих', 'Shared with your friend')
    el('menu').prepend(shared)
    crouch.title = crouch.ariaLabel = tr('Зажмите, чтобы присесть', 'Hold to crouch')
    pointer.parentElement.title = tr('Где друг', 'Direction and distance to your friend')
    updateButton()
  }
  function begin(code) {
    if (!code && !startHost()) return
    host = !code
    guestCode = code || ''
    party.start(code)
    remember()
  }
  function open() {
    const title = '<h2>' + icon(UsersRound, 24) + label() + '</h2>'
    const action = (id, shape, text, style = 'accent') =>
      '<button id="' + id + '" class="pill ' + style + '">' + icon(shape, 17) + text + '</button>'
    const info = tr(
      'У каждого своя карта и камера. Вы видите движения и жесты друг друга. В начале действуют настройки пригласившего. Время года, погоду и время суток может менять любой из вас.',
      'You each have your own map and camera and can see each other move and wave. You start with the host’s season, weather and time of day. Either of you can change them for both.',
    )
    const notice = tr(
      'Для связи используется PeerJS и WebRTC. Участники могут видеть IP-адреса друг друга. Делитесь приглашением только с тем, кому доверяете.',
      'PeerJS and WebRTC connect the two browsers. Players may see each other’s IP address. Invite only someone you trust.',
    )
    const end = action(
      'leaveWalk',
      LogOut,
      host ? tr('Завершить', 'End walk') : tr('Выйти', 'Leave'),
      'quiet',
    )
    if (privateCopy) {
      const url = new URL('Kuznechnoe-Friends.html', location.href)
      if (s.mode === 'walk')
        url.hash =
          'walk=' +
          [
            (61.123 - s.z / 111430).toFixed(6),
            (29.86 + s.x / 53890).toFixed(6),
            (-s.yaw * 180) / Math.PI,
          ].join(',')
      dialog(
        title +
          '<p>' +
          tr(
            'В этой копии есть личные панорамы. Для игры с другом откройте отдельную версию без них. Другу можно передать только файл Kuznechnoe-Friends.html.',
            'This copy includes private panoramas. For multiplayer, open the separate Friends edition. Share only Kuznechnoe-Friends.html.',
          ) +
          '</p>' +
          (standalone
            ? '<a id="openFriends" class="pill accent">' +
              tr('Открыть версию для друзей', 'Open Friends edition') +
              '</a>'
            : ''),
        'together',
      )
      if (standalone) el('openFriends').href = url.href
      return
    }
    let content = ''
    if (mode === 'connected') {
      const near = other && last ? distance() + tr(' м', ' m') : ''
      content =
        '<div class="companion"><i class="' +
        (host ? 'amber' : 'blue') +
        '"></i>' +
        tr('Друг на связи', 'Friend connected') +
        '<b>' +
        near +
        '</b></div><p>' +
        tr(
          'Оранжевая стрелка на карте отмечает друга. Нажмите V (М) или коснитесь ладони, чтобы помахать. Любой из вас может менять время года, погоду и время суток для двоих. Запрыгните другу на плечи, пока он держит C или кнопку со стрелками вниз. Для сальто назад прыгните ещё раз, когда друг встаёт.',
          'The orange arrow marks your friend on the map. Press V or tap the hand to wave. Either of you can change the season, weather and time of day for both. Jump onto a friend holding C or the down chevrons on touchscreens. For a backflip, jump again as they stand up.',
        ) +
        '</p>' +
        '<div class="pairActions">' +
        action('meetFriend', MapPin, tr('К другу', 'Meet friend')) +
        end +
        '</div>'
    } else if (mode === 'waiting') {
      const hint = standalone
        ? tr(
            'Передайте другу файл Kuznechnoe-Friends.html и этот код. В своём файле друг нажимает «Вместе» и вставляет код.',
            'Send your friend Kuznechnoe-Friends.html and this code. They can open their copy, choose Together and paste the code.',
          )
        : localAddress
          ? tr(
              'Это локальная ссылка. На другом устройстве вставьте её в меню «Вместе» в версии для друзей.',
              'This link opens here only. On another device, paste it into Together in the Friends edition.',
            )
          : tr(
              'Отправьте ссылку другу. Он появится рядом с вами. Не закрывайте эту вкладку.',
              'Send this link to a friend. They’ll appear beside you. Keep this tab open.',
            )
      const copy = standalone
        ? tr('Скопировать код', 'Copy code')
        : tr('Скопировать ссылку', 'Copy invite link')
      content =
        '<div class="companion"><i class="amber"></i>' +
        tr('Ждём друга', 'Waiting for a friend') +
        '</div><p>' +
        hint +
        '</p>' +
        '<input id="inviteLink" aria-label="' +
        copy +
        '" readonly><div class="pairActions">' +
        action('copyInvite', Copy, copy) +
        end +
        '</div><small>' +
        tr(
          'Можно продолжать прогулку. Приглашение действует, пока вкладка открыта.',
          'Keep exploring while you wait. Your invitation lasts until you end the walk or close this tab.',
        ) +
        '</small>'
    } else if (mode === 'connecting') {
      content =
        '<p role="status">' +
        tr('Устанавливаем соединение…', 'Connecting…') +
        '</p>' +
        action('leaveWalk', LogOut, tr('Отмена', 'Cancel'), 'quiet')
    } else {
      const err = errors()[mode]
      const paste = tr('Ссылка или код приглашения', 'Invitation link or code')
      content =
        (err ? '<p class="pairError" role="alert">' + err + '</p>' : '') +
        '<p>' +
        info +
        '</p>' +
        (guestCode
          ? ''
          : action(
              'hostWalk',
              UserRoundPlus,
              standalone
                ? tr('Создать приглашение', 'Create invite')
                : tr('Пригласить друга', 'Invite a friend'),
            )) +
        '<form id="inviteForm"><label for="invitation">' +
        (guestCode
          ? tr('Вас пригласили на прогулку', 'You’re invited for a walk')
          : tr('Есть приглашение?', 'Have an invite?')) +
        '</label>' +
        '<input id="invitation" placeholder="' +
        paste +
        '" aria-label="' +
        paste +
        '" autocomplete="off" spellcheck="false" maxlength="2048" required>' +
        action('joinWalk', Footprints, tr('Присоединиться', 'Join walk'), guestCode ? 'accent' : 'quiet') +
        '</form>' +
        (guestCode
          ? action('hostWalk', UserRoundPlus, tr('Начать свою прогулку', 'Start a different walk'), 'quiet')
          : '') +
        '<small>' +
        notice +
        '</small>'
    }
    dialog(title + content, 'together')
    if (el('hostWalk')) el('hostWalk').onclick = () => begin()
    if (el('invitation')) {
      const field = el('invitation')
      field.value = guestCode
      field.oninput = () => field.setCustomValidity('')
      el('inviteForm').onsubmit = (e) => {
        e.preventDefault()
        const token = invitation(field.value)
        if (!token) {
          field.setCustomValidity(errors().invalid)
          field.reportValidity()
          return
        }
        begin(token.code)
      }
    }
    if (el('inviteLink')) {
      const field = el('inviteLink'),
        copy = el('copyInvite')
      field.value = inviteText(location.href, pass)
      field.onclick = () => field.select()
      copy.onclick = async () => {
        try {
          await navigator.clipboard.writeText(field.value)
          copy.innerHTML = icon(Check, 17) + tr('Скопировано', 'Copied')
        } catch {
          field.focus()
          field.select()
          copy.textContent = tr('Выделено · Ctrl+C', 'Selected · Copy manually')
        }
      }
    }
    if (el('meetFriend'))
      el('meetFriend').onclick = () => {
        if (!other) return
        modal.close()
        meet(other)
      }
    if (el('leaveWalk'))
      el('leaveWalk').onclick = () => {
        party.leave()
        guestCode = ''
        modal.close()
        tell(tr('Вы гуляете самостоятельно', 'Walking solo'))
      }
  }
  function acceptLink() {
    if (!world || !location.hash.startsWith('#together=')) return false
    const code = invitation(location.hash)?.code
    try {
      history.replaceState(null, '', location.href.split('#')[0])
    } catch {}
    if (!party.active) {
      guestCode = code || ''
      mode = code ? 'idle' : 'invalid'
    }
    open()
    return true
  }
  window.addEventListener('pagehide', () => party.leave())
  return {
    mount,
    wave,
    throwSnowball: party.throwSnowball,
    get guest() { return !!other && !host },
    changeCondition: party.changeCondition,
    remember,
    acceptLink,
    get other() {
      return other
    },
    get saved() {
      return party.active && last
    },
    update(dt) {
      if (waving) {
        waving = s.mode === 'walk' && !busy() ? Math.max(0, waving - dt) : 0
        s.wave = waving ? { ...wavePose(waving, reduced), guest: !!other && !host } : null
        invalidate()
      }
      if (!other) return
      if (incoming) {
        incoming = other.swimming || other.climbing ? 0 : Math.max(0, incoming - dt)
        invalidate()
      }
      reply = Math.max(0, reply - dt)
      if (s.mode === 'walk' || s.mode === 'aerial') {
        const camera = s.mode === 'walk' ? { x: s.x, z: s.z, y: player.surface(s.x, s.z) + s.jump } : null
        if (camera) showFriend(camera.y)
        avatar.update(other, dt, host, camera, false, wavePose(incoming, reduced))
        if (moving > 0) invalidate()
        moving -= dt
      }
    },
    state: () => ({
      status: mode,
      ...(party.active ? { host } : {}),
      ...(other ? { friend: other } : {}),
      ...(waving ? { waving: true } : {}),
      ...(incoming ? { friendWaving: true } : {}),
    }),
  }
}
