import { UsersRound, Check, CircleX, Crown, LogOut, Hand, EyeOff } from 'lucide'
import { tr } from './language.js'
import { crew, discarded, enterGame, game, gameOfCode, story } from './gameMode.js'
import { crewCalendar, hosted, openCrew, readInvite, recordCrew, takeStart } from './crewSave.js'
import { pullout } from './flatPlan.js'
import { studySleeper } from './flatSeats.js'
import { crewStart } from './crewStart.js'
import { lobbySeats } from './lobbySeats.js'
import { showWave, waveButton, waveKey } from './lobbyWave.js'
import { storySaves } from './storySaves.js'
import { morningCups, questMask } from './questTracker.js'
import { closeInviteQR, inviteBar, loadWalkPeer, localAddress, partyErrors, wireInvite } from './partyInvite.js'
import { togetherEntry } from './togetherEntry.js'
import { wireJoin } from './inviteField.js'
import { dressPosition, poseActions, position, walkParty } from './walkParty.js'
import { eyeHeight } from './walk.js'
import { friendsWalk } from './walkLink.js'
import { maxEarshot } from './nearbySound.js'
import { trailWalker } from './trailWalker.js'
import { heldItem } from './pocket.js'
import { finderWalk } from './pocketFinder.js'
import { markerColor, partySize } from './partyPlayers.js'
import { seatPortrait } from './equipmentPortrait.js'
import { helmets } from './powerHousePlan.js'
import { localWave, waveDuration, wavePose } from './wave.js'
import { greetings, strikeTime } from './pals.js'
import { palAim } from './palMotion.js'
import { handoffPair } from './handoffAim.js'
import { signalGrade } from './catSignal.js'
import { canShare, sparkCatcher } from './sparkShare.js'
import { readPlanted, writePlanted } from './fireworks.js'
import { readDoors, sharedDoors } from './sharedDoors.js'
import { dawnNote } from './dawnNote.js'
import { dawnVote } from './dawn.js'
import { keepGroup, lastGroup, townBook } from './resume.js'
import { newestPage, page } from './pageVersion.js'
import { waitingNote } from './waitingNote.js'
import { evenPace, stay } from './evenPace.js'
import { finishArrival } from './partyLanding.js'
import { carrying, onShouldersOf } from './carrying.js'
import { tune, tuning } from './tuning.js'
import { longest } from './names.js'
import { friendTag } from './tags.js'
import { friendMark, markWords } from './marks.js'
import { sign as pictures } from './lineSign.js'
import './together.css'
// Its rules refine those of the friends' numbers, so they come after them.
import { talking } from './talk.js'

const el = (id) => document.getElementById(id)
// A quick slot can contain several things. Animate a swap within the slot too.
const inHand = p => p.food || heldItem(p)
// Hanging, climbing and cooking come as lists and objects, new ones with every pose.
const same = (a, b) => a === b || typeof a === 'object' && JSON.stringify(a) === JSON.stringify(b)

export function together({ lobby, journal, bagSaved, keepSky, watch, world, s, player, ground, indoors = () => false, sketch, playground = () => {}, sledding = () => {}, ropes, belaying, dialog, modal, icon, tell, startHost, travel, reduced, points, invalidate, onConditions, onThrow, onPaint, nextPaint, onBlast, onLightning, darkness, onDark, onDawn = turn => turn(), onWake, onTown = () => {}, onRocket, onCracker, onSound, onSign, onAid, onHandoff, onShowHandoff, onBur, onStick, onBlow, onFeed, onReserve, onPickup, onReturn, onThing, onSpark, onTV, onFire, fires, heavy, angels, summits, walked = () => null, onTrail, trailNow, tea, home = () => ({}), doing = () => null, onWords, chatCovered, onNear = () => {}, letGo, lockMouse }) {
  let mode = 'idle', pass, guestCode = '', host = false, last
  let waving = 0, reply = 0, alone
  // Friends who come back after a refresh are not announced one by one.
  let away = false, reunion = 0
  // Why everybody waits, who leads after a host who left, and whether a host never came back.
  let gone, successor = null, expired = false, farewell = false
  const others = []
  let yaw, pitch, returningRound
  const actionChanged = poseActions()
  const visitors = new Map()
  const finder = finderWalk({ party: () => party, visit: slot => visitors.get(slot)?.visit,
    online: slot => mode === 'connected' && !away && !waiting() && ways.get(slot)?.way !== 'searching' })
  // A friend's arm swings as something leaves their hand, and their thumb flicks a bur.
  function throws(slot, what, force = 1) {
    const avatar = visitors.get(slot)?.avatar
    if (what === 'burs') avatar?.flick()
    else avatar?.fling(Math.max(0, Math.min(1, force)))
  }
  // The rockets each friend has left standing, by player.
  const standing = new Map()
  // Burs on each friend's clothes, and those just thrown that they have not
  // answered for yet.
  const clothes = new Map()
  let hopes = []
  function dress(slot) {
    visitor(slot).avatar.wear([...clothes.get(slot) ?? [], ...hopes.filter(h => h.slot === slot).map(h => h.bur)])
    invalidate()
  }
  const catchSpark = sparkCatcher()
  const doors = sharedDoors(s), untouched = doors.row()
  // What this browser remembers of the town, and in how many seconds it is written down again.
  const book = townBook(), often = 20
  // `mine` is what of my own town has had to make room for a friend's while I am there: what there
  // is only one of, or all of it once I lead their walk.
  let mine = null, settled = false, closed = false, keeping = often
  // How each friend is connected, and whose page is out of date.
  let ways = new Map(), newest
  // Time left for a friend's door to swing into this player, until the next
  // word about the cats, and until which moment they may be moved in sight.
  let swinging = 0, catNews = 0, catSteps = 0, settling = 0
  // What friends call themselves, by player.
  const names = new Map()
  const playerName = slot => names.get(slot) || tr('Игрок ', 'Player ') + (slot + 1)
  const number = slot => `<i class="playerNumber" style="--jacket:${markerColor(slot)}">${slot + 1}</i>`
  const hud = document.createElement('div')
  hud.id = 'walkFriend'
  hud.className = 'glass'
  hud.hidden = true
  hud.innerHTML = `<div id="company"></div><div class="jumpCue" hidden></div><span class="spoken" id="friendNews" role="status"></span>
    <button id="wave" aria-keyshortcuts="V">${icon(Hand, 19)}<span></span><kbd aria-hidden="true">V</kbd></button>`
  const company = hud.querySelector('#company')
  const jumpCue = hud.querySelector('.jumpCue')
  const news = hud.querySelector('.spoken')
  // Whoever has just left stays in the row for a moment, on the way out.
  const leaving = new Map(), farewells = 2600
  const button = hud.querySelector('#wave')
  const caption = button.querySelector('span')
  button.onclick = wave
  el('app').append(hud)
  const note = waitingNote(el('app'), icon)
  const clock = story() && typeof watch?.row === 'function' ? watch : null
  const calendar = crew && journal && clock && crewCalendar()
  const waiting = () => !!lobby?.open || !!gate?.waiting || !!(gate && guestCode && mode === 'idle' && inParty())
  // Only the night in progress may put this town back. A visitor may have
  // gone home, or someone else taken the lead, while the screen was dark.
  let turning, joinedDay
  function beginDay(automatic, resumedDay) {
    if (turning) return false
    const led = party.schedulesBlasts
    const next = resumedDay ?? (calendar && Math.min(clock.day + 1, 999999))
    if (automatic && !resumedDay) {
      morning.forget()
      if (led) party.tellDawn('auto')
    }
    function turn() {
      if (turning !== turn) return false
      turning = null
      if (resumedDay) {
        // The host has already put the town back. Keep anything the group
        // has changed since then and wake only this returning walker.
        if (!party.active || waiting()) return false
        s.planted = []
        onTown(ownTown())
      } else if (!newDay(led)) return false
      if (clock) party.dawn()
      if (calendar && party.active) calendar.enter(next)
      return true
    }
    turning = turn
    onDawn(turn, automatic, resumedDay)
    return true
  }
  const morning = dawnVote({ self: () => party.slot, present: () => away ? [] : others.filter(p => p.busy !== 'away').map(p => p.slot), leads: () => party.schedulesBlasts,
    visit: slot => visitors.get(slot)?.visit,
    ask: word => party.askDawn(word), tell: (word, to) => party.tellDawn(word, to), begin: beginDay,
    told(how, who) {
      if (who !== party.slot) sign.refused(who === undefined ? '' : number(who), who === undefined ? '' : playerName(who))
    } })
  const sign = dawnNote(el('app'), icon, yes => morning.answer(yes))
  function tellWait() {
    const lead = party.lead, back = tr('Ждём, пока вернётся ', 'Waiting for ') + playerName(lead) + tr('', ' to come back')
    const lost = tr('Связь прервалась. Подключаемся снова…', 'Connection lost. Reconnecting…')
    if (mode === 'connected' && !party.leads && ways.get(lead)?.way === 'searching') note(others.some(p => p.slot === lead && p.busy === 'away') ? back : lost)
    else if (mode !== 'returning') note()
    else if (gone === 'wait') note(back)
    else if (gone === 'lost') note(lost)
    else if (gone === 'heir') note(host ? lost : tr('Ждём, пока подойдёт ', 'Waiting for ') + playerName(lead), 3000)
    else note(tr('Возвращаемся на прогулку…', 'Getting back to the walk…'), 700)
  }
  // Nobody is left hanging in the air without anything to hold on to.
  const land = p => (p.jumping || p.onShoulders) && !p.climbing && Object.assign(p, { y: player.surface(p.x, p.z), jumping: false, onShoulders: false })
  // While the host is away, friends stay where they were with their eyes closed.
  function standStill(p) {
    p.busy = 'away'
    land(p)
    const entry = visitors.get(p.slot)
    entry.badge.classList.add('away')
    entry.pace.clear()
    // Whatever they are doing when they come back is news.
    entry.told = null
    entry.moving = 0.64
    invalidate()
  }
  const talk = talking({ s, modal, hud, icon, sight: world?.sight, others, nameOf: playerName, number, tagOf: slot => visitors.get(slot).tag,
    me: () => party.slot, sound: onWords, chatCovered, subtitleScale: () => tuning.subtitles, letGo, lockMouse, invalidate, connected: () => mode === 'connected',
    send(text) {
      party.say(text)
      greetNearby('talk', party.slot)
    },
  })

  const carry = carrying()
  // For how long I have been standing upright with somebody on my shoulders.
  let laden = 0
  // Whether anybody stands on the shoulders of someone at this spot.
  const carries = p => [s, ...others].some(q => onShouldersOf(q, p, 1))
  function busy() {
    return s.swimming || player.climbing || world.cats.petting || s.binoculars || !!s.seat?.cycle || !!s.seat?.play
  }
  function wave() {
    if (s.mode !== 'walk' || modal.open || waving || busy() || greetings.includes(s.offer) || s.handoff) return
    waving = waveDuration
    reply = 0
    party.wave()
    greetNearby('wave', party.slot)
    home().grandma?.wave()
    invalidate()
  }
  function refreshGroup() {
    const row = [...others.map(p => p.slot), ...leaving.keys()].sort((a, b) => a - b)
    company.replaceChildren(...row.map(slot => visitors.get(slot).badge))
    hud.hidden = !row.length
    // Nobody is left to wave or speak to.
    hud.classList.toggle('deserted', !others.length)
    updateButton()
    if (mode === 'connected') redraw()
    invalidate()
  }
  // What the pictures say, for those who have the page read out. Several at once are one sentence.
  let announced = -Infinity
  function announce(text) {
    const now = performance.now(), before = now - announced < 600 ? news.textContent : ''
    if (!before.includes(text)) news.textContent = before ? before + '. ' + text : text
    announced = now
  }
  // A picture at a friend's number, for so many seconds or until it is taken away with null.
  function mark(slot, kind, seconds = 2.6) {
    const entry = visitors.get(slot)
    if (!entry) return
    entry.mark.put(kind, seconds)
    if (kind) announce(playerName(slot) + ' ' + markWords(kind))
    if (kind && seconds < Infinity) setTimeout(invalidate, 1000 * seconds + 50)
    invalidate()
  }
  // They have gone already, but their number still shows them on the way out.
  function seeOff(slot) {
    clearTimeout(leaving.get(slot))
    mark(slot, null)
    mark(slot, 'left', farewells / 1000)
    visitors.get(slot).mark.show()
    visitors.get(slot).badge.classList.remove('waving', 'calling', 'away')
    leaving.set(slot, setTimeout(() => {
      welcome(slot)
      refreshGroup()
    }, farewells))
  }
  function welcome(slot) {
    if (!leaving.has(slot)) return
    clearTimeout(leaving.get(slot))
    leaving.delete(slot)
    visitors.get(slot).mark.clear()
  }
  function rename(slot, name) {
    if (name) names.set(slot, name)
    else names.delete(slot)
    const entry = visitors.get(slot)
    if (!entry) return
    entry.badge.title = playerName(slot)
    entry.tag.rename(name)
    invalidate()
  }
  function visitor(slot) {
    if (!visitors.has(slot)) {
      const avatar = trailWalker(reduced)
      avatar.root.userData.slot = slot
      const tag = friendTag(slot, avatar, reduced)
      // Dressed first, because the graphics card gets ready for what it is shown.
      avatar.view.dress(slot)
      world.addVisitor(avatar.root)
      const badge = document.createElement('div')
      badge.title = playerName(slot)
      badge.style.setProperty('--jacket', markerColor(slot))
      badge.innerHTML = number(slot) + '<b></b><em class="mark"></em>'
      visitors.set(slot, { avatar, tag, badge, note: badge.querySelector('b'), mark: friendMark(badge, icon, String(slot + 1)), incoming: 0, every: 40, pace: evenPace() })
    }
    return visitors.get(slot)
  }
  // Whether a step of theirs shows. From afar the usual few frames a second are enough.
  const plain = p => reduced || world.software || s.mode !== 'walk' || Math.hypot(p.x - s.x, p.z - s.z) * (s.fov ?? 73) < 4500
  // The floor under the feet of those close by, and the eyes they may look back at.
  const eye = {}, close = { ground: player.footing, snowDepth: world?.nature?.snowDepth, people: others, blocked: player.snowBlocked }, far = {}
  const outside = p => p.roof || !indoors(p.x, p.z)
  function near(p, camera, entry) {
    if (!camera || Math.hypot(p.x - camera.x, p.z - camera.z) >= 24) return far
    eye.x = camera.x
    eye.z = camera.z
    eye.y = camera.y + eyeHeight(s)
    eye.slot = party.slot
    eye.yaw = s.yaw
    eye.pitch = s.pitch
    eye.busy = s.busy
    close.eye = s.hid || s.seat?.lying || s.swimming ? null : eye
    close.cold = !reduced && s.season === 3 && !p.warm
    if (close.cold) {
      // Do not probe every shop, train and stairwell each idle frame.
      if (entry.roomX !== p.x || entry.roomZ !== p.z || entry.roof !== p.roof) {
        entry.roomX = p.x
        entry.roomZ = p.z
        entry.roof = p.roof
        entry.outside = outside(p)
      }
      close.cold = entry.outside
    }
    return close
  }
  function notice(kind, at) {
    if (reduced || !others.length || s.mode !== 'walk' || document.hidden) return
    for (const p of others) {
      if (p.slot === at.slot || Math.hypot(p.x - s.x, p.z - s.z) >= 24) continue
      if (kind === 'firework' && !outside(p)) continue
      visitors.get(p.slot).avatar.notice(kind, p, at, player.snowBlocked)
    }
  }
  function greetNearby(kind, slot, p, spot) {
    if (!others.length || (p ?? s).hid) return
    const { x, z } = p ?? s
    const y = p ? p.y + (p.seatYaw == null ? 1.7 - p.crouch : .88) : player.surface(x, z) + s.jump + eyeHeight(s)
    notice(kind, { x, y, z, slot, spot })
  }
  function showFriends(y) {
    const wet = s.immersion > .03, below = s.onShoulders && others.find(p => !p.onShoulders && Math.hypot(p.x - s.x, p.z - s.z) < 1)
    let cue = !s.onShoulders ? '' : s.waterLevel != null ? tr('Прыгай, когда друг выныривает', 'Jump as they come up')
        : below?.crouch < .1 ? '' : tr('Прыгай, когда друг встаёт', 'Jump as they stand')
    for (const p of others) {
      const entry = visitors.get(p.slot), { badge, note, incoming } = entry
      const distance = Math.hypot(p.x - s.x, p.z - s.z, p.y - y)
      // Who is there, and nothing that moves while one walks. Where they are, the land and the map tell.
      const label = p.hid ? tr('прячется', 'hiding') : ''
      if (note.textContent !== label) note.textContent = label
      entry.mark.show(ways.get(p.slot)?.old ? 'old' : null)
      const spoken = [playerName(p.slot), label, entry.mark.words].filter(Boolean).join(' · ')
      if (entry.spoken !== spoken) badge.setAttribute('aria-label', entry.spoken = spoken)
      badge.classList.toggle('calling', visitors.get(p.slot).calling > 0)
      badge.classList.toggle('waving', incoming > 0 || !!points.arm(p.slot))
      if (!cue && p.onMe && s.crouch >= 0.55 && distance < 2)
        cue = wet ? tr('Вынырни для толчка', 'Come up to boost') : tr('Встань для толчка', 'Stand to boost')
      if (!cue && p.crouch >= 0.55 && s.crouch < 0.55 && !p.onShoulders && !p.jumping && !p.climbing && !s.jump && distance < 3.5 && !carries(p))
        cue = tr('Прыгай на плечи', 'Jump onto shoulders') + ' · ' + (p.slot + 1)
    }
    if (jumpCue.textContent !== cue) {
      jumpCue.textContent = cue
      jumpCue.hidden = !cue
    }
    const text = waving ? tr('Машу рукой', 'Waving…')
      : reply ? tr('Помахать в ответ', 'Wave back') : tr('Помахать', 'Wave')
    if (caption.textContent !== text) caption.textContent = text
    const disabled = !!(waving || busy())
    if (button.disabled !== disabled) button.disabled = disabled
    hud.classList.toggle('reply', reply > 0)
  }

  const standalone = location.protocol === 'file:'
  const privateCopy = !!window.localViews?.length
  // While somebody types their name into the dialog it is neither closed nor drawn anew.
  const naming = () => !!document.activeElement && document.activeElement === el('ownName')
  const inParty = () => modal.open && modal.classList.contains('together') && !modal.classList.contains('saves')
  const showing = () => inParty() && !naming()
  const label = () => journal ? tr('Играть вместе', 'Play together') : tr('Гулять вместе', 'Walk together')

  const errors = () => partyErrors(expired)
  // A guest starts out beside the friend who invited them. After that, finding
  // each other again is part of the walk.
  function meet(p) {
    // The first host pose arrives after slot assignment. A late join out
    // in town still meets the host there, even on a shared story save.
    if (clock && studySleeper(p)) {
      onWake(party.slot, !gate)
      remember()
      return true
    }
    const at = player.beside(p, others, party.slot, party.lead)
    if (at.error) {
      tell(at.error)
      return false
    }
    travel({ ...at, yaw: Math.atan2(at.x - p.x, at.z - p.z), pitch: 0.08 })
    remember()
    return true
  }
  function remember() {
    // Whoever is writing something looks at their phone.
    s.busy = party.active ? talk.typing && !document.hidden ? 'phone' : doing() : null
    if (party.active && s.mode === 'walk') last = position(s, player)
    else if (party.active && last) {
      dressPosition(last, s)
      if (last.sparkTime != null) {
        delete last.stroke
        if (s.sparkler) last.sparkTime = s.sparkTime
        else delete last.sparkTime
      }
    }
    if (last && s.busy) last.busy = s.busy
    else delete last?.busy
    return last
  }
  // When the last picture was begun. In some browsers the timeline runs on between two of them.
  const timeline = () => document.timeline?.currentTime ?? performance.now()
  let framed = timeline()
  // Inviting from an existing save keeps this world. Friends may still
  // be loading theirs, so include their seats even before the first pose.
  const waitingLobby = crew && journal ? lobbySeats({
    party: () => party, name: () => tuning.name, changed: updateArrivals,
    waved: (slot, name) => showWave(modal, icon, slot, name, slot === party.slot),
    inTown: {
      size: () => host && !lobby?.open ? gate.waiting : 0,
      player(slot) {
        if (slot === party.slot) return [tuning.name, 100, gate.voted(slot)]
        if (others.some(p => p.slot === slot)) return [names.get(slot) ?? '', 100, gate.voted(slot)]
      },
    },
  }) : null
  const hooks = {
    waitingLobby,
    // PeerJS probes WebRTC on import. Keep that work out of solo walks.
    loadPeer: async () => {
      const makePeer = await loadWalkPeer()
      // The figure of the first friend takes a moment that would stop the walk when they arrive.
      // So make it while the servers answer.
      requestAnimationFrame(() => setTimeout(() => visitor(host ? +!party.slot : party.lead)))
      return makePeer
    },
    onWays(now) {
      ways = now
      for (const [slot, { way, old, page: theirs }] of now) {
        visitors.get(slot)?.badge.classList.toggle('away', way === 'searching')
        // Different pages: see which of the two is the one now published.
        if (theirs && page && theirs !== page && newest === undefined) {
          newest = ''
          newestPage().then(name => {
            newest = name
            if (name && name !== page) tell(tr('Вышла новая версия игры. Обновите страницу, прогулка продолжится.', 'A newer version is out. Reload the page and the walk carries on.'), 7000)
            if (mode === 'connected') redraw()
          })
        }
      }
      if (mode === 'connected') redraw()
      tellWait()
      invalidate()
    },
    // The host leaves, and somebody else leads and looks after the town from now on. `late` if
    // that happened while I was away. Then it may have been my own lead.
    onHeir(next, left, lead, late, shared) {
      if (gate?.waiting) {
        if (lead) gate.host(Math.max(2, gate.waiting))
        else gate.join()
      }
      morning.forget()
      turning = null
      if (lead) {
        // Theirs is the town that everybody shares, and mine waits. If it was mine before somebody
        // else led for a while, it is mine again.
        if (gate) {
          // This save belongs to the group. The new host can resume the town
          // they took over, including its current weather, on this browser.
          mine = null
          keepsSave = sharedSave = true
          keepSky()
        } else if (shared && !mine?.items) mine = null
        else {
          const { planted, summits, ...rest } = ownTown()
          mine = rest
        }
        for (const kept of [fires(), angels(), ropes(), summits(), ...Object.values(home())]) kept?.adopt?.(left)
        sketch?.alone()
      }
      successor = { left, next, lead }
      if (late) crown()
    },
    // Frames are what friends walk in. A pose is as old as the last one.
    clock: () => framed,
    named: () => tuning.name,
    onNamed(name, slot) {
      if (name === (names.get(slot) ?? '')) return
      rename(slot, name)
      // The greeting came a moment before the name.
      if (name && performance.now() - visitors.get(slot)?.metAt < 2500) announce(name + tr(' на связи', ' joined'))
      if (mode === 'connected') redraw()
    },
    onSay(text, slot) {
      talk.receive(text, slot)
      // Their number stirs, as it does for a whistle.
      const entry = visitors.get(slot)
      if (!entry) return
      entry.calling = 1.2
      const p = others.find(o => o.slot === slot)
      if (!p || p.hid || reduced || s.mode !== 'walk' || document.hidden) return
      if (Math.hypot(s.x - p.x, s.z - p.z) < 24) entry.avatar.say(text)
      greetNearby('talk', slot, p)
    },
    onOld: () => tell(tr('Друг не может войти: у него старая версия игры. Попросите обновить страницу.', 'A friend can’t join because they have an older version open. Ask them to reload the page.'), 8000),
    sample: remember,
    conditions: () => s,
    onConditions,
    onThrow(p, slot) {
      throws(slot, 'snowball', ((p.speed ?? 17) - 6) / 13)
      onThrow(p, slot)
    },
    onPaint,
    nextPaint,
    onSketch: (text, link, guest, who, me) => sketch?.receive(text, link, guest, who, me),
    nextSketch: (link, guest, me) => sketch?.next(link, guest, me),
    onRocket,
    planted: () => s.planted,
    onPlanted(points, slot) {
      standing.set(slot, points)
      const p = others.find(o => o.slot === slot)
      if (p) p.planted = points
      invalidate()
    },
    onCracker(shot, slot) {
      throws(slot, 'cracker', Math.hypot(shot.vx, shot.vy, shot.vz) / 12)
      onCracker(shot)
    },
    worn: () => s.worn ?? [],
    onWorn(burs, slot) {
      clothes.set(slot, burs)
      hopes = hopes.filter(h => h.slot !== slot)
      const p = others.find(o => o.slot === slot)
      if (p) p.burs = burs.length
      dress(slot)
    },
    // Somebody whistled, or two friends met hands. `to` is one of them.
    onSound(cue, slot) {
      if (s.mode !== 'walk' || document.hidden) return
      const p = others.find(o => o.slot === slot)
      if (p && p.busy !== 'away' && Math.hypot(p.x - s.x, p.z - s.z) < maxEarshot) onSound?.(cue, p)
    },
    onHandoff, onShowHandoff,
    onAid(what, slot, token) {
      const friend = !away && others.find(p => p.slot === slot)
      if (friend && onAid?.(what, friend, token)) invalidate()
    },
    onSign(what, to, slot, round) {
      const p = others.find(o => o.slot === slot)
      if (!p) return
      const entry = visitors.get(slot)
      if (what === 'found') {
        // Older walkers still send just the seat. A tagged find belongs
        // to the round the seeker saw, even after a pause in the link.
        if (to === party.slot && s.hid && (!round || round === s.hideRound)) {
          s.hid = false
          party.moved(true)
          mark(slot, 'found', 3)
          onNear()
          refreshGroup()
        }
        return invalidate()
      }
      if (greetings.includes(what)) {
        // The contact can arrive before the matching raised-hand pose.
        // A stale reply must not animate a stranger or play a second clap.
        if (to === party.slot && !onSign(what, p, true)) return
        greet(what, slot, to)
        return invalidate()
      }
      if (what === 'whistle') greetNearby(what, slot, p)
      if (what === 'whistle' || signalGrade(what)) entry.calling = 2.4
      else if (what !== 'hand' && what !== 'held' && what !== 'tear') for (const each of [slot, to]) if (each !== party.slot && visitors.has(each)) visitors.get(each).strike = strikeTime
      if (what === 'bur' && to === party.slot && s.worn?.length) {
        // The one that is hardest to reach yourself.
        const i = Math.max(0, s.worn.findIndex(b => !b.part && b.z > 0))
        s.worn = s.worn.filter((_, j) => j !== i)
      }
      if (signalGrade(what)) onSign(what, p, false, to)
      else onSign(what, p, to === party.slot && what !== 'bur')
      invalidate()
    },
    onBur(shot, slot) {
      throws(slot, 'burs')
      onBur(shot, slot)
    },
    onBlow,
    onFeed,
    onStick({ bur, seed }, slot) {
      const p = others.find(o => o.slot === slot)
      if (!p || s.mode !== 'walk' || Math.hypot(p.x - s.x, p.z - s.z) > 18) return
      onStick(bur, seed)
      invalidate()
    },
    onReserve,
    onPickup,
    onReturn,
    onFire(text, pose, slot, tell) {
      invalidate()
      return onFire(text, pose, tell)
    },
    fireNews: () => fires().news(),
    onAngel(text, pose) {
      invalidate()
      return pose ? angels().requested(text, pose) : angels().receive(text)
    },
    angelNews: () => angels().snapshot(),
    onRope(text, pose, slot, tell) {
      invalidate()
      return pose ? ropes().requested(text, pose, tell) : ropes().receive(text)
    },
    ropeNews: () => ropes().news(),
    onSummit(text, pose) {
      invalidate()
      return pose ? summits().requested(text, pose) : summits().receive(text)
    },
    summitNews: () => summits().news(),
    onWalked(text) {
      const grown = walked()?.merge(text)
      if (grown) invalidate()
      return grown
    },
    walkedNews: () => walked()?.news() ?? [],
    onTrail, trailNow,
    onTea(text, pose, slot) {
      invalidate()
      if (!pose) visiting()
      return pose ? tea().requested(text, pose, slot) : tea().match(text)
    },
    teaNow: () => tea().row(),
    // The things to play with in the flat, each by its name.
    onHome(text, pose, slot, tell) {
      if (gate && text.startsWith('group ')) return pose ? gate.requested(text.slice(6), slot) : gate.match(text.slice(6))
      const [, name, rest] = /^(\w+) (.*)$/.exec(text) ?? [], thing = Object.hasOwn(home(), name ?? '') && home()[name]
      if (!thing) return false
      if (!pose) visiting()
      invalidate()
      return pose ? thing.requested(rest, pose, slot, tell) : thing.match(rest)
    },
    homeNow: () => [
      ...Object.entries(home()).map(([name, thing]) => name + ' ' + thing.row()),
      ...(gate ? ['group ' + gate.row()] : []),
    ],
    onHeavy(text) {
      visiting()
      return heavy().match(text)
    },
    heavyNow: () => heavy().row(),
    onDoor(i, way, slot) {
      visiting()
      const by = others.find(o => o.slot === slot)
      doors.turn(i, way, by && { x: by.x, z: by.z })
      swinging = 1.4
      invalidate()
    },
    onDoors(row, first) {
      visiting()
      if (doors.match(row, first)) swinging = 1.4
      invalidate()
    },
    doorsNow: doors.row,
    onCats(list) {
      world.cats.hear(list, s, performance.now() < settling)
      invalidate()
    },
    onItems(item) {
      keeping = Math.min(keeping, 2)
      finder.dropped(item)
      if (item?.legs && item.by != null && item.by !== party.slot) {
        const [, , , a, b, c] = item.legs[0]
        throws(item.by, item.k, (Math.hypot(a, b, c) - 3) / 11)
      }
      if (item?.k) onThing(item)
      invalidate()
    },
    watchNow: clock && (() => clock.row()),
    onWatch: clock && (row => {
      visiting()
      if (clock.receive(row) && calendar) joinedDay = clock.day
    }),
    onDawn(word, by) {
      if (turning) return
      invalidate()
      if (word === 'auto') beginDay(true)
      else morning.heard(word, by)
    },
    onBlast,
    onLightning,
    darkness,
    onDark,
    tvTime: set => world.tv[set].elapsed,
    onTV,
    receive({ t, ...p }, first, slot) {
      if (first && !meet(p)) {
        party.leave()
        return
      }
      // A returning sleeper can get a different place if their old one was taken.
      if (!first && slot === party.lead && s.seat?.wakeSlot != null && s.seat.wakeSlot !== party.slot) {
        onWake(party.slot, false)
        remember()
      }
      const entry = visitor(slot)
      if (p.hid) finder.marks.delete(slot)
      const index = others.findIndex(o => o.slot === slot)
      const old = others[index]
      const told = { ...p, slot, planted: standing.get(slot), burs: clothes.get(slot)?.length || 0 }, before = entry.told, now = performance.now(), even = entry.pace.hear(told, t, now, old)
      // As with a moving door, make room if someone is standing by the sofa.
      if (slot === pullout.slot && studySleeper(told) && !studySleeper(before)) swinging = 1.4
      // Whoever stands still repeats it now and then. That is nothing new to draw.
      if (!old || !before || Object.keys(told).length !== Object.keys(before).length || Object.keys(told).some(k => !same(told[k], before[k]))) {
        entry.told = told
        const current = { ...told, t }
        // They are not there yet for whoever looks at them.
        if (even && old) stay(old, current)
        // Asked for only when it is drawn, and no part of what they sent.
        // Hands that push or pull are where they were last said to be, not where they are drawn.
        if (!old) entry.visit = {}
        Object.defineProperties(current, {
          lamp: { get: () => p.torch ? entry.avatar.lamp() : null },
          told: { value: told },
          visit: { value: entry.visit },
        })
        // Keep arrival time local. A first step after a pause gets the whole frame.
        const gap = now - (entry.steppedAt ?? 0)
        entry.receivedAt = entry.moving > 0 ? now : null
        // How often their steps come, while they are walking.
        if (gap < 400) entry.every += (gap - entry.every) * .12
        entry.steppedAt = now
        entry.moving = 0.64
        const item = inHand(p)
        if (old && item && item !== inHand(old)) {
          entry.incoming = 0
          if (!reduced) entry.pickup = .3
        }
        if (old) {
          others[index] = current
          if (inParty() && !gate?.waiting) updateCompanion(old, current)
        }
        else {
          welcome(slot)
          others.push(current)
          others.sort((a, b) => a.slot - b.slot)
          // Whoever had this number before took their name along.
          rename(slot, '')
          refreshGroup()
          entry.metAt = !away && now > reunion ? now : -Infinity
          // Their number comes up, and the phone in the pocket says so.
          if (!away && now > reunion) {
            entry.mark.clear()
            announce(playerName(slot) + tr(' на связи', ' joined'))
            onNear()
          }
        }
        if (plain(p)) invalidate()
      }
    },
    removed(slot) {
      if (host) sketch?.left(slot)
      standing.delete(slot)
      clothes.delete(slot)
      hopes = hopes.filter(h => h.slot !== slot)
      visitors.get(slot)?.avatar.wear()
      points.forget(slot)
      finder.marks.delete(slot)
      const i = others.findIndex(p => p.slot === slot)
      gate?.left(slot)
      if (i < 0) return
      others.splice(i, 1)
      if (!others.length) finder.shared = null
      const entry = visitors.get(slot)
      entry.avatar.update(null)
      entry.handoff = entry.visit = entry.greeting = null
      entry.incoming = entry.five = entry.strike = 0
      entry.pace.clear()
      seeOff(slot)
      refreshGroup()
      // The last one who was expected back.
      if (!others.length && mode === 'waiting') away = s.hid = false
      rename(slot, '')
    },
    onPoint(at, slot) {
      const p = others.find(o => o.slot === slot)
      if (!p) return
      if (at.grade == null) greetNearby('point', slot, p, at)
      visitors.get(slot).incoming = 0
      points.receive(at, slot)
      invalidate()
    },
    onBeacon(at, slot) {
      const p = others.find(p => p.slot === slot)
      if (at && (!p || p.hid || p.busy === 'away' || s.hid)) return
      finder.receiveBeacon(at, slot)
      invalidate()
    },
    onWave(slot) {
      const p = others.find(o => o.slot === slot)
      if (!p || p.swimming || p.climbing) return
      const entry = visitors.get(slot)
      if (entry.incoming) return
      entry.incoming = waveDuration
      greetNearby('wave', slot, p)
      home().grandma?.wave(p)
      world.residents?.wave(p)
      if (!waving) reply = 5
      mark(slot, 'wave', 2.3)
      invalidate()
    },
    changed(next, code, why) {
      const was = mode
      mode = next
      if (!party.active) waitingLobby?.reset()
      if (!party.active || next === 'connecting' || next === 'returning') {
        finder.reset()
        home().snow?.disconnect?.()
        tea?.()?.disconnect?.()
      }
      pass = code
      // Whoever comes after the last friend has left for good does not know of any hiding.
      clearTimeout(alone)
      if (mode === 'waiting') alone = setTimeout(() => { s.hid = false }, 90000)
      gone = why
      if (party.active) ({ host } = party.session)
      // This may be the first update after the world was built, or a
      // retry. Keep the lobby's invite, seat and connection in both cases.
      if (lobby?.open && party.active && !gate.waiting) {
        guestCode = host ? '' : ticket(party.session.code)
        names.clear()
        sketch?.begin(host)
        if (host) {
          startHost()
          gate.host(lobby.size)
          if (s.seat?.woken) onWake(party.slot, false)
        } else gate.join()
        remember()
      }
      if (next === 'returning' || next === 'waiting' && was === 'returning') others.forEach(standStill)
      else if (mode !== 'connected') {
        waving = reply = 0
        s.wave = null
        // Friends who left one by one are seen off. When the whole walk is over, so is this.
        if (was === 'connected' && next === 'waiting') for (const { slot } of others) seeOff(slot)
        others.length = 0
        if (!party.active) for (const slot of [...leaving.keys()]) welcome(slot)
        refreshGroup()
        // Nobody is found just because a connection was replaced.
        if (!party.active) s.hid = false
        standing.clear()
        clothes.clear()
        hopes = []
        for (const [slot, entry] of visitors) {
          points.forget(slot)
          entry.avatar.wear()
          entry.incoming = 0
          entry.avatar.update(null)
          entry.pace.clear()
        }
        invalidate()
      }
      if (gate?.waiting && next === 'waiting' && host) gate.host(gate.waiting)
      if (!party.active) {
        if (!closed && !lobby?.open) keepGroup(null)
        gate?.reset()
        joinedDay = undefined
        last = null
        sketch?.alone()
        morning.forget()
        turning = null
        // Home again. Everything there is as I left it.
        if (was !== 'idle') goHome()
      }
      if (mode !== 'connected') ways = new Map()
      expired = next === 'ended' && was === 'returning'
      const message = errors()[next]
      updateButton()
      tellWait()
      if (next === 'connected') {
        if (returningRound) {
          s.hid = true
          s.hideRound = returningRound
          returningRound = undefined
        }
        settling = performance.now() + 2600
        catNews = 0
        if (gate?.waiting) open()
        else if (showing() && !el('inviteQR')?.open) modal.close()
        if (away) {
          // What they have planted and what clings to them is told anew.
          standing.clear()
          for (const slot of [...clothes.keys()]) {
            clothes.delete(slot)
            dress(slot)
          }
          reunion = performance.now() + 3000
        }
        away = false
      } else if (next === 'returning') {
        away = true
        if (gone === 'heir') crown()
        // Whoever takes over from a host who fell silent has been looking for them already.
        farewell = gone === 'heir' && was === 'connected'
        if (showing()) open()
      } else if (next !== 'idle') {
        if (next !== 'waiting' || farewell && was === 'returning' && !others.length) away = s.hid = false
        if (showing()) open()
        else if (message && !lobby?.open) tell(message, 5000)
      }
      if (lobby?.open) lobby.status(next, code)
      // A phone may drop this tab without a word, and then it has to know who leads.
      if (document.hidden && party.active) keepSession()
    },
  }
  const party = lobby?.party ?? walkParty(hooks)
  const gate = crew && journal ? crewStart({
    log: journal, mask: questMask, self: () => party.slot, leads: () => party.schedulesBlasts,
    present: () => party.guests, ask: text => party.askHome('group ' + text),
    tell: text => party.tellHome('group ' + text),
    changed() {
      if (lobby?.open) lobby.sync()
      else if (party.active) redraw()
    },
    begin() {
      if (lobby?.open) {
        if (host) {
          keepsSave = sharedSave = true
          keepListing()
        }
        lobby.finish()
      }
      if (inParty()) modal.close()
      if (s.seat?.woken) onWake(party.slot, true)
      invalidate()
    },
  }) : null
  const ticket = code => crew ? code + '~' + crew : code
  let owned = gate && hosted().find(row => row.id === crew)
  let keepsSave = !!owned, sharedSave = !!owned?.together
  function keepListing() {
    if (clock?.matchesSave?.() === false || !recordCrew(journal.bits, sharedSave, window, owned ?? null)) return false
    owned = { bits: journal.bits, together: sharedSave }
    return true
  }
  function saves() {
    if (!journal) return
    storySaves({ dialog, modal, icon, watch, active: party.active, multiplayer: !privateCopy,
      guest: party.active && !host,
      save() {
        return walked()?.save() !== false && sketch?.save?.() !== false &&
          keepWorld(true) && journal.save() && bagSaved()
      } })
  }
  const exchanges = new Set()
  function participant(slot) {
    if (slot !== party.slot) return others.find(p => p.slot === slot)
    const y = s.seat?.snow ? s.seat.y : player.surface(s.x, s.z) + s.jump + (s.snowLift || 0)
    return { x: s.x, y, z: s.z, yaw: s.yaw, crouch: s.crouch, seatYaw: s.seat?.tub ? undefined : s.seat?.yaw }
  }
  // Senders and recipients hear the tap in pals.step. Bystanders hear
  // it once from the initiating walker as both arms reach full extension.
  function greet(what, from, to) {
    if (from === to || !participant(from) || !participant(to)) return
    for (const slot of [from, to]) {
      if (slot === party.slot) continue
      const other = slot === from ? to : from
      const entry = visitors.get(slot)
      entry.greeting = { what, other, visit: visitors.get(other)?.visit, audible: slot === from && to !== party.slot }
      entry.incoming = 0
      entry.strike = strikeTime
    }
  }
  function stepGreeting(p, entry, dt) {
    const g = entry.greeting, before = entry.strike ?? 0
    entry.strike = Math.max(0, before - dt)
    if (g) {
      if (entry.handoff || g.other !== party.slot && (!g.visit || g.visit !== visitors.get(g.other)?.visit)) {
        entry.strike = 0
      } else if (g.audible && before > strikeTime / 2 && entry.strike <= strikeTime / 2) onSign(g.what, p, false)
      if (!entry.strike) entry.greeting = null
    }
    if (before) invalidate()
  }
  function playHandoff(from, to, item) {
    const a = participant(from), b = participant(to)
    if (!a || !b || from === to) return
    function prepare(slot) {
      if (slot === party.slot) {
        s.use = null
        return s
      }
      const entry = visitors.get(slot)
      entry.incoming = entry.pickup = 0
      return entry
    }
    const step = handoffPair(prepare(from), prepare(to), item)
    step(0, a, b)
    exchanges.add({ from, to, step })
    invalidate()
  }
  function animateHandoffs(dt) {
    for (const pair of exchanges) {
      if (!pair.step(dt, participant(pair.from), participant(pair.to))) exchanges.delete(pair)
      invalidate()
    }
  }
  // Who leaves and who leads from now on. If that is me, no number of mine could show it.
  function crown() {
    const { left, next, lead } = successor
    if (left !== party.slot) mark(left, 'left', 4)
    if (lead) tell(pictures([Crown], tr('Теперь ведёте вы, приглашение то же', 'You lead the walk now, with the same invite')), 4000)
    else mark(next, 'lead', 5)
  }
  function updateButton() {
    const b = el('together')
    if (!b) return
    b.hidden = !world
    b.dataset.session = mode
    el('sharedConditions').hidden = mode !== 'connected'
    const count = others.length + 1
    const detail = mode === 'returning' ? tr('Восстанавливаем связь…', 'Reconnecting…')
      : mode === 'connecting' ? tr('Подключаемся…', 'Connecting…') : count + ' / ' + partySize
    b.title = b.ariaLabel = label() + (party.active ? ' · ' + detail : '')
    b.innerHTML = icon(UsersRound, 19) + '<span>' + tr('Вместе', 'Together') + '</span>' +
      (mode === 'connected' ? '<b>' + count + '</b>' : '')
    const group = el('currentGroup')
    if (group) {
      group.hidden = !party.active
      group.ariaLabel = tr('Моя группа', 'Current group') + ' · ' + detail
      el('groupCount').textContent = mode === 'connecting' || mode === 'returning' ? '…' : detail
      el('goMainMenu').hidden = el('goMainMenu').disabled = party.active
    }
  }
  function mount() {
    const b = document.createElement('button')
    b.className = 'glass pill'
    b.id = 'together'
    b.setAttribute('aria-haspopup', 'dialog')
    b.onclick = open
    if (el('currentGroup')) el('currentGroup').onclick = open
    if (waitingLobby) modal.addEventListener('keydown', e => {
      if (inParty() && waitingLobby.open) waveKey(e, el('waveLobby'))
    })
    el('tools').prepend(b)
    const shared = document.createElement('div')
    shared.id = 'sharedConditions'
    shared.innerHTML = icon(UsersRound, 16) + tr('Общие настройки группы', 'Shared with everyone')
    el('menu').prepend(shared)
    talk.mount()
    updateButton()
  }
  function connection(slot) {
    const { way, old, page: theirs } = ways.get(slot) ?? {}
    return [
      way === 'direct' ? tr('напрямую', 'direct') : way === 'server' ? tr('через сервер', 'through a server') : way && tr('связь восстанавливается…', 'reconnecting…'),
      (old || theirs && newest === page && theirs !== page) && tr('старая версия, пусть обновит страницу', 'older version, ask them to reload'),
    ].filter(Boolean).join(' · ')
  }
  function begin(code) {
    if (!code && !startHost()) return
    host = !code
    guestCode = code ? ticket(code) : ''
    // Nobody from an earlier walk is here.
    names.clear()
    sketch?.begin(host)
    // A phone can leave the cursor in the field while another button is tapped.
    el('ownName')?.blur()
    party.start(code)
    if (!code && party.active && clock && s.seat?.woken) onWake(party.slot, false)
    if (gate && party.active) {
      if (code) gate.join()
      else {
        keepsSave = sharedSave = true
        gate.host()
      }
      open()
    }
    remember()
  }
  // Their own name, which friends see. It is kept a moment after the last letter.
  const nameField = () => `<input id="ownName" maxlength="${longest}" placeholder="${tr('Ваше имя', 'Your name')}" aria-label="${tr('Ваше имя', 'Your name')}" autocomplete="nickname" autocapitalize="words" enterkeyhint="done" spellcheck="false">`
  const drawn = () => JSON.stringify([mode, gate?.row(), others.map(p => p.slot), party.lead, party.heir, [...ways], [...names], newest, s.hid,
    waitingLobby?.open && Array.from(waitingLobby.players(), ([slot, row]) => [slot, row[2]])])
  function listenToName(field) {
    let timer, before
    const save = () => {
      clearTimeout(timer)
      if (field.value !== tuning.name) tune('name', field.value)
    }
    field.value = tuning.name
    field.oninput = () => {
      clearTimeout(timer)
      timer = setTimeout(save, 900)
    }
    field.onkeydown = e => {
      if (e.key !== 'Enter' || e.isComposing) return
      e.preventDefault()
      field.blur()
    }
    field.onfocus = () => { before = drawn() }
    field.onblur = () => {
      save()
      field.value = tuning.name
      // Catch up with what happened in the meantime, but not under a finger that is just pressing a button.
      setTimeout(() => showing() && before !== drawn() && open(), 400)
    }
  }
  function proximity(person) {
    if ((person ?? s).hid) return tr('прячется', 'hiding')
    if (!person || s.hid || !last || mode !== 'connected') return ''
    return Math.round(Math.hypot(person.x - last.x, person.z - last.z, person.y - last.y)) + tr(' м', ' m')
  }
  const portrait = (slot, person) => seatPortrait(slot, person, helmets[person.helmet - 1])
  // A moving friend should never displace the active input or leave a
  // distance on screen after they start hiding.
  function updateCompanion(old, person) {
    const row = modal.querySelector(`.companion[data-slot="${person.slot}"]`)
    if (!row) return
    const status = row.querySelector('b'), text = proximity(person)
    if (status.textContent !== text) status.textContent = text
    if (old.hat !== person.hat || old.helmet !== person.helmet || old.top !== person.top || old.canvas !== person.canvas) {
      row.querySelector('.partyFace').innerHTML = portrait(person.slot, person)
    }
  }
  const groupSlots = () => [party.slot, ...(waitingLobby?.open ? party.guests : others.map(p => p.slot))].sort()
  // While a friend loads, show the same intention on both sides. Only
  // crewStart can count the actual vote after the world has arrived.
  const willing = (slot, board) => board?.get(slot)?.[2] ?? gate?.voted(slot)
  function updateArrivals() {
    if (!inParty() || !waitingLobby.open) return
    redraw()
    // Progress reports must leave focus, the invite and the host's name alone.
    for (const [slot, [name, percent]] of waitingLobby.players()) {
      const label = modal.querySelector(`.companion[data-slot="${slot}"] .arriving`)
      if (!label) continue
      label.textContent = name || playerName(slot)
      label.nextElementSibling.textContent = loadingTown(percent)
    }
  }
  const loadingTown = n => tr('Загрузка ', 'Loading ') + n + '%'
  function roster() {
    const preparing = waitingLobby?.open ? waitingLobby.players() : null
    return groupSlots().map(slot => {
      const me = slot === party.slot
      const role = [me && tr('Вы', 'You'), slot === party.lead && tr('Ведущий', 'Host'), !me && connection(slot)].filter(Boolean).join(' · ').replace(/^./, letter => letter.toUpperCase())
      const person = others.find(p => p.slot === slot)
      const arriving = !me && !person && preparing?.get(slot)
      const name = arriving ? `<span class="arriving">${arriving[0] || playerName(slot)}</span>` : playerName(slot)
      const ready = willing(slot, preparing)
      const status = gate?.waiting ? ready ? tr('Готово', 'Ready') : tr('Ждём', 'Waiting') : proximity(person)
      const face = me ? portrait(slot, s) : person ? portrait(slot, person) : seatPortrait(slot)
      return `<div class="companion${me ? ' own' : ''}" data-slot="${slot}">
        <span class="partyHead" style="--dye:${markerColor(slot)}"><span class="partyFace">${face}</span>${number(slot)}</span>
        <div>${me ? nameField() : name}<small>${arriving ? loadingTown(arriving[1]) : role}</small></div>
        <b class="${ready ? 'voted' : ''}">${status}</b>
      </div>`
    }).join('')
  }
  const gathered = () => {
    // A vacant seat never assumes a specific future slot.
    const slots = groupSlots()
    const preparing = waitingLobby?.open ? waitingLobby.players() : null
    const count = slots.length, total = gate?.waiting ? Math.max(gate.waiting, count) : partySize
    const previous = inParty() && modal.querySelector('.partySeats')
    const occupied = previous && new Set([...previous.querySelectorAll('i')].map(seat => seat.dataset.seat))
    const seats = `<span class="partySeats" aria-hidden="true">${slots.map(slot => {
      const joined = occupied && !occupied.has(String(slot + 1))
      return `<i data-seat="${slot + 1}"${joined ? ' class="joined"' : ''} style="--jacket:${markerColor(slot)}">${gate?.waiting && willing(slot, preparing) ? icon(Check, 12) : ''}</i>`
    }).join('')}${'<i></i>'.repeat(Math.max(0, total - count))}</span>`
    if (gate?.waiting) {
      const voted = slots.filter(n => willing(n, preparing)).length
      return tr('Готовы', 'Ready to start') + seats + '<b>' + voted + ' / ' + total + '</b>'
    }
    return `${mode === 'waiting' ? tr('Ждём друзей', 'Waiting for friends')
      : count === partySize ? tr('Все в сборе', 'Group full') : tr('На прогулке', 'On this walk')}${seats}<b>${count} / ${partySize}</b>`
  }
  // Friends come and go. A name that is being typed stays where it is, and only the rows around it change.
  let onPage
  function redraw() {
    if (onPage === drawn()) return
    if (showing()) return open()
    const own = naming() && el('ownName').closest('.companion')
    if (!own) return
    const list = document.createElement('div')
    list.innerHTML = roster()
    const rows = [...list.children], at = rows.findIndex(row => row.classList.contains('own'))
    for (const row of [...own.parentNode.children]) if (row !== own) row.remove()
    own.before(...rows.slice(0, at))
    own.after(...rows.slice(at + 1))
    modal.querySelector('.partyCount').innerHTML = gathered()
    if (el('waveLobby')) el('waveLobby').hidden = !party.guests.length
    onPage = drawn()
  }
  function open() {
    if (lobby?.open) return
    const previous = inParty() && { focus: document.activeElement?.id, scroll: modal.scrollTop }
    const heading = gate?.waiting ? tr('Начать вместе', 'Start together')
      : party.active ? tr('Моя группа', 'Current group') : label()
    const title = '<h2>' + icon(UsersRound, 24) + heading + '</h2>'
    const action = (id, shape, text, style = 'accent') =>
      '<button id="' + id + '" class="pill ' + style + '">' + icon(shape, 17) + text + '</button>'
    // Whoever leads can also leave the walk to a friend.
    const heir = gate?.waiting ? undefined : party.heir
    const end = heir !== undefined
      ? action('leaveWalk', LogOut, tr('Уйти', 'Leave'), 'quiet') + action('endWalk', CircleX, tr('Закончить для всех', 'End for everyone'), 'quiet')
      : action('leaveWalk', LogOut, host ? tr('Завершить', 'End walk') : tr('Выйти', 'Leave'), 'quiet')
    if (privateCopy) {
      const url = new URL('Kuznechnoe-Friends.html', location.href)
      if (s.mode === 'walk') url.hash = friendsWalk(s, player)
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
    if (mode === 'connected' || mode === 'waiting') {
      const hint = standalone
        ? tr('Передайте друзьям файл Kuznechnoe-Friends.html и этот код. Откройте «Вместе» и вставьте код.',
            'Send your friends Kuznechnoe-Friends.html and this code. Each friend can paste it into Together.')
        : localAddress()
          ? tr('Локальная ссылка. На другом устройстве выберите «Войти» и вставьте её туда.',
              'Local link. On another device, choose Join and paste the link there.')
          : tr('По ссылке можно войти до конца игры. Делитесь только с друзьями.',
              'This invite works until the walk ends. Only share it with friends.')
      const invite = host && groupSlots().length < partySize
      if (gate?.waiting === 1) {
        content = '<p role="status">' + tr('Сверяем записи…', 'Checking in with the host…') + '</p>' + end
      } else if (gate?.waiting) {
        const yes = gate.voted(party.slot)
        const size = host ? `<div class="crewSize" role="group" aria-label="${tr('Число игроков', 'Players')}">
          <span>${tr('Мин. игроков', 'Minimum players')}</span>${[2, 3, 4].map(n =>
            `<button data-size="${n}" aria-pressed="${gate.waiting === n}">${n}</button>`).join('')}</div>` : ''
        content = `<div class="liveGroup waitingGroup"><div class="groupMembers">
          <div class="partyCount" role="status">${gathered()}</div>
          <div class="partyRoster">${roster()}</div></div><div class="groupControls">${size}
          <small>${tr('Начнём, когда все будут готовы. Улики общие, ключевые вещи у каждого свои.', 'We start when everyone’s ready. Clues are shared. Each player gets their own key items.')}</small>
          <div class="lobbyActions">
            ${action('readyWalk', Check, yes ? tr('Отменить готовность', 'Undo ready') : tr('Можно начинать', 'I’m ready'), yes ? 'quiet' : 'accent')}
            ${waitingLobby?.open ? waveButton(icon) : ''}
          </div>
          ${invite ? inviteBar(icon) : ''}
          <div class="pairActions">${end}</div></div></div>`
      } else content = `<div class="liveGroup"><div class="groupMembers">
        <div class="partyCount" role="status">${gathered()}</div>
        <div class="partyRoster">${roster()}</div>
        ${newest && newest !== page ? '<p class="newerPage">' + tr('Вышла новая версия игры. Обновите страницу, прогулка продолжится.', 'A newer version is out. Reload the page and the walk carries on.') + '</p>' : ''}
        </div><div class="groupControls">
        ${invite ? `<div class="groupInvite">${inviteBar(icon)}<small>${hint}</small></div>` : ''}
        ${mode === 'connected' ? `<button id="hide" class="hideAway" role="switch" aria-checked="${!!s.hid}">${icon(EyeOff)}
          <span>${tr('Я прячусь', 'I’m hiding')}<small>${tr('Пока вас не найдут, друзья не видят вашу метку и расстояние до вас.',
            'Hide your marker and distance until a friend finds you.')}</small></span><i class="switch"></i></button>`
          : `<small>${tr('Пока ждёте друзей, можно гулять.', 'Keep exploring while you wait for friends.')}</small>`}
        <div class="leaveGroup">${heir === undefined ? '' : '<small id="heir"></small>'}
          <div class="pairActions">${end}</div>
        </div></div></div>`
    } else if (mode === 'connecting' || mode === 'returning') {
      content =
        '<p role="status">' +
        (mode === 'returning' ? tr('Возвращаемся на прогулку…', 'Getting back to the walk…') : tr('Устанавливаем соединение…', 'Connecting…')) +
        '</p>' +
        action('leaveWalk', LogOut, tr('Отмена', 'Cancel'), 'quiet')
    } else {
      content = togetherEntry({ icon, name: nameField(), story: !!journal, shared: !!crew, invited: !!guestCode, error: errors()[mode] })
    }
    dialog(title + content, 'together')
    onPage = drawn()
    if (gate?.waiting) {
      el('dismiss').hidden = true
      if (el('readyWalk')) el('readyWalk').onclick = () => gate.toggle()
      const wave = el('waveLobby')
      if (wave) {
        wave.hidden = !party.guests.length
        wave.onclick = () => party.lobbyWave()
      }
      for (const option of modal.querySelectorAll('[data-size]')) option.onclick = () => gate.size(Number(option.dataset.size))
    }
    if (el('newCrew')) el('newCrew').onclick = () => openCrew(null, true)
    if (el('hide')) el('hide').onclick = () => {
      s.hid = !s.hid
      if (s.hid) {
        s.hideRound = (s.hideRound ?? 0) % 9999 + 1
        if (finder.shared) party.beacon(null)
        finder.shared = null
        finder.marks.clear()
      }
      el('hide').setAttribute('aria-checked', String(s.hid))
      party.moved(true)
      refreshGroup()
    }
    if (el('ownName')) listenToName(el('ownName'))
    if (el('hostWalk')) el('hostWalk').onclick = () => begin()
    if (el('invitation')) {
      const field = el('invitation')
      field.value = guestCode
      wireJoin(el('inviteForm'), field, el('joinWalk'), token => {
        // Friends play the game of whoever invites them. The invitation is there again after that.
        if (gameOfCode(token.code) !== game || token.crew !== crew) return enterGame(gameOfCode(token.code), 'together=' + token.ticket)
        begin(token.code)
      })
    }
    if (el('inviteLink')) wireInvite(icon, ticket(pass))
    else closeInviteQR()
    if (previous) {
      const focus = previous.focus && el(previous.focus)
      if (focus && modal.contains(focus)) focus.focus({ preventScroll: true })
      modal.scrollTop = previous.scroll
    }
    if (el('heir')) el('heir').textContent = tr('Если уйдёте, дальше поведёт ', 'If you leave, ') + playerName(heir) + tr('.', ' leads on.')
    if (el('leaveWalk'))
      el('leaveWalk').onclick = () => {
        // Somebody may have looked away since this was drawn.
        const first = party.heir, next = heir !== undefined && first !== undefined && playerName(first)
        // They can come back by the same invite, unless the walk ends with them.
        if (host) guestCode = next ? ticket(pass) : ''
        if (next) party.handOver()
        else party.leave()
        modal.close()
      }
    if (el('endWalk')) el('endWalk').onclick = () => {
      guestCode = ''
      party.leave()
      modal.close()
    }
  }
  function acceptLink(confirmed = false) {
    if (!world || !location.hash.startsWith('#together=')) return false
    const token = readInvite(location.hash), code = token?.ticket
    if (code && (gameOfCode(code) !== game || token.crew !== crew) && !party.active) {
      enterGame(gameOfCode(code), 'together=' + code)
      return true
    }
    try {
      history.replaceState(history.state, '', location.href.split('#')[0])
    } catch {}
    if (!party.active) {
      guestCode = code || ''
      mode = code ? 'idle' : 'invalid'
      if (confirmed && token && !privateCopy) {
        begin(token.code)
        if (!gate && mode !== 'connected') open()
        return true
      }
    }
    open()
    return true
  }
  // Carry on with the walk that a refresh interrupted, from the same spot.
  function resume(group) {
    if (!group) return
    host = group.host
    guestCode = host ? '' : ticket(group.code)
    // The host decides the season and the weather, whoever chose them.
    if (host && group.sky) onConditions(group.sky)
    party.start(group.code, group)
    if (gate && party.active) {
      if (!host) gate.join()
      else if (group.waiting) gate.host(group.waiting)
      if (gate.waiting) open()
    }
    last = group.at
    if (clock && party.active && studySleeper(last)) {
      onWake(party.slot, false)
      remember()
    }
    // The map may update last before the other walkers reconnect.
    returningRound = last?.hid ? last.h ?? 1 : undefined
  }
  // The town as it is in front of me, and my own, wherever I am.
  const played = () => Object.fromEntries(Object.entries(home()).map(([name, thing]) => [name, thing.row()]))
  const single = () => ({ ground: ground?.keep?.(), doors: doors.row(), heavy: heavy().row(), tea: tea().row(), home: played() })
  const town = (personal = false) => ({ items: party.lying(), fires: fires().keep(), angels: angels().news(), ropes: ropes().keep(), summits: summits().news(personal), planted: writePlanted(s.planted ?? []), ...single() })
  const ownTown = () => ({ ...town(true), ...mine })
  // The first word of a friend's town is about to take the place of something in mine.
  function visiting() {
    if (!party.schedulesBlasts && !mine) {
      mine = single()
      ground?.fresh?.()
    }
  }
  // Nothing has been touched yet.
  function freshTown(walkers = 0) {
    ground?.fresh?.()
    party.sweep(walkers > 0)
    doors.match(untouched, true)
    for (const thing of [fires(), ropes(), angels(), heavy()]) thing.fresh()
    for (const [name, thing] of Object.entries(home())) {
      if (name === 'tape') thing.fresh(walkers > 0)
      else thing.fresh()
    }
    // Each plate already has a glass. Only the spare belongs to the shared pot.
    const spare = walkers && journal && morningCups(journal.bits, walkers) > Math.min(walkers, 4)
    tea().fresh(spare ? 1 : 0, 0)
  }
  // Lays out a whole town, or only what there is one of.
  function putBack({ ground: tracks, items, doors: row, fires: lit, heavy: moved, angels: made, ropes: hung, summits: written, tea: poured, home: played, planted }, personal) {
    if (items) freshTown()
    if (tracks) ground?.restore?.(tracks)
    party.layOut(items)
    const saved = readDoors(row)
    if (saved) doors.match(saved, true)
    fires().rekindle(lit)
    if (typeof moved === 'string') heavy().match(moved)
    angels().restore(made)
    ropes().restore(hung)
    summits().restore(written, personal)
    tea().match(poured)
    for (const [name, thing] of Object.entries(home())) if (typeof played?.[name] === 'string') thing.match(played[name])
    if (typeof planted === 'string') s.planted = readPlanted(planted) ?? []
    clearWay()
  }
  // Something may stand where I do now.
  function clearWay() {
    if (s.mode === 'walk') player.giveWay(undefined, others)
    invalidate()
  }
  function goHome() {
    if (mine) {
      const own = mine
      mine = null
      putBack(own)
      clock?.restore?.()
    }
    if (world && !closed) onTown(ownTown())
  }
  // Everybody has agreed, or there is nobody to ask. Whoever `led` puts the town back and says so
  // in the words that friends know already. If the walk has changed hands since, nobody does.
  function newDay(led) {
    if (led !== party.schedulesBlasts) return false
    if (led) {
      freshTown(Math.min(partySize, 1 + others.length))
      for (const text of fires().news()) party.tellFire(text)
      for (const text of ropes().news()) party.tellRope(text)
      party.tellTea(tea().row())
      for (const [name, row] of Object.entries(played())) party.tellHome(name + ' ' + row)
      party.tellDoors()
    } else {
      visiting()
      ground?.fresh?.()
      for (const thing of [angels(), heavy()]) thing.fresh()
    }
    s.planted = []
    clearWay()
    keepWorld()
    onTown(ownTown())
    return true
  }
  // The town stays as it was left. A refresh among friends also needs theirs: what I was holding is
  // in my hand there.
  function keepWorld(force = false) {
    keeping = often
    if (!world || !settled || closed || discarded || lobby?.open) return
    const own = ownTown(), drawn = { sketch: sketch?.keep() }
    // My signatures keep arriving while I visit, even when I lead the walk.
    const kept = book.keep(party.active && mine ? { ...town(), ...drawn, own: { ...mine, summits: own.summits }, watch: clock?.row() } : { ...own, ...drawn }, own, force)
    if (keepsSave && !mine) return keepListing() && kept
    return kept
  }
  function returnWorld(back) {
    const { sketch: drawn, own, watch: time, ...rest } = book.last(back)
    sketch?.bringBack(drawn)
    const { summits: personal, ...waiting } = own ?? {}
    putBack(rest, personal)
    mine = own ? waiting : null
    if (mine && typeof time === 'string') clock?.receive(time)
    book.begin(ownTown())
    settled = true
  }
  function keepSession() {
    if (discarded || lobby?.open) return
    keepWorld()
    if (!party.active) return
    const { season, weather, timeOfDay, event } = s
    keepGroup({ ...party.session, waiting: gate?.waiting, at: remember(), sky: { season, weather, timeOfDay, event } })
  }
  window.addEventListener('pagehide', () => {
    if (lobby?.open) return
    keepSession()
    // Some browsers say that the page is hidden only after this, when the walk is over already.
    closed = true
    party.pause()
  })
  window.addEventListener('pageshow', e => {
    if (!e.persisted || lobby?.open) return
    closed = false
    const group = lastGroup(window, true)
    if (group && world) returnWorld(true)
    else goHome()
    resume(group)
  })
  // A phone can drop a hidden tab without saying so.
  document.addEventListener('visibilitychange', () => {
    if (lobby?.open) return
    if (document.hidden) keepSession()
    else if (party.active) keepGroup(null)
    // Friends see at once that nobody is looking.
    party.moved(true)
  })
  return {
    mount,
    wave,
    moved(action) {
      framed = timeline()
      party.moved(action)
    },
    arrived() {
      finishArrival(s, others, p => visitors.get(p.slot).pace)
    },
    stopWave() {
      waving = 0
      s.wave = null
    },
    point(at) {
      if (at.grade == null) greetNearby('point', party.slot, null, at)
      return party.point(at)
    },
    beacon: party.beacon,
    trail: party.trail,
    aid: party.aid,
    handoff: party.handoff, showHandoff: party.showHandoff, playHandoff,
    visit: slot => visitors.get(slot)?.visit,
    // Don't occupy the link when everybody is across town. Allow a
    // little travel since the last pose, even for a running friend.
    get sound() {
      return others.some(p => Math.hypot(p.x - s.x, p.z - s.z) < maxEarshot + 6) ? party.sound : null
    },
    notice,
    sign(what, to) {
      if (what === 'whistle') greetNearby(what, party.slot)
      const entry = visitors.get(to)
      if (greetings.includes(what)) greet(what, party.slot, to)
      else if (entry && what !== 'bur' && what !== 'found' && !signalGrade(what)) entry.strike = strikeTime
      party.sign(what, to, what === 'found' && others.find(p => p.slot === to)?.hideRound)
    },
    throwSnowball: party.throwSnowball,
    launchRocket: party.launchRocket,
    throwCracker: party.throwCracker,
    throwBur: party.throwBur,
    blowSeeds: party.blowSeeds,
    strewSeeds: party.strewSeeds,
    fluff: (slot, hit) => visitors.get(slot)?.avatar.fluff(hit),
    // Confetti on their hat and shoulders.
    dust: (slot, color, from) => visitors.get(slot)?.avatar.dust(color, from),
    nameOf: playerName,
    mark,
    talk,
    // Show a bur on the friend at once. Their own list settles it.
    stickBur(slot, bur, seed) {
      const hope = { slot, bur }
      hopes.push(hope)
      dress(slot)
      setTimeout(() => {
        if (!hopes.includes(hope)) return
        hopes = hopes.filter(h => h !== hope)
        dress(slot)
      }, 2500)
      party.stickBur(slot, bur, seed)
    },
    touch: (slot, point) => visitors.get(slot)?.avatar.touch(point),
    dropRocket: party.dropRocket,
    windfall: party.windfall,
    toss: party.toss,
    clear: party.clear,
    tellFire: party.tellFire,
    askFire: party.askFire,
    tellAngel: party.tellAngel,
    askAngel: party.askAngel,
    tellRope: party.tellRope,
    askRope: party.askRope,
    tellSummit: party.tellSummit,
    askSummit: party.askSummit,
    tellTea: party.tellTea,
    askTea: party.askTea,
    tellHome: party.tellHome,
    askHome: party.askHome,
    pickUp: party.pickUp,
    get drops() { return party.drops },
    get finder() { return finder },
    blast: party.blast,
    lightning: party.lightning,
    dark: party.dark,
    switchTV: party.switchTV,
    get schedulesBlasts() { return party.schedulesBlasts },
    get slot() { return party.slot },
    get active() { return party.active },
    // A numbered save can also be a solo game or a copy of one.
    get sharedStory() { return !!journal && (sharedSave || party.active) },
    changeCondition: party.changeCondition,
    remember,
    acceptLink, saves,
    get waiting() { return waiting() },
    get visiting() { return !!mine },
    discover(bits) {
      if (gate) gate.discover(bits)
      else journal?.add(bits)
    },
    loaded() {
      if (lobby?.open) lobby.loaded(hooks, gate)
    },
    resume(start = gate && takeStart()) {
      if (world) returnWorld()
      if (lobby?.open) return goHome()
      const group = world && lastGroup()
      if (group) {
        onTown(ownTown(), true)
        resume(group)
      } else if (world) {
        goHome()
        if (gate && start) {
          keepsSave = true
          sharedSave = start === 'host'
          keepListing()
          if (sharedSave && !privateCopy) {
            open()
            begin()
          }
        }
      }
    },
    // Someone would like a new morning. With friends there it is a question first.
    rollover: () => !!clock && party.schedulesBlasts && !waiting() && beginDay(true),
    propose: () => !turning && morning.propose(),
    answer: yes => morning.answer(yes),
    get question() { return morning.question },
    get others() { return others },
    // Whoever stands there until the host is back feels nothing, and what they are given is lost.
    get awake() { return away ? [] : others },
    // Somebody else decides what the cats do.
    get led() { return mode === 'connected' && others.length > 0 && !party.leads },
    // Nobody is on the map of someone who hides, and they are on nobody's.
    get shown() { return s.hid ? [] : others.filter(p => !p.hid) },
    get waving() { return others.some(p => visitors.get(p.slot).incoming > 0) },
    // An unlit sparkler in a friend's hand that this player can light.
    get sparkTarget() {
      if (!s.sparkTime || !others.some(p => p.sparkTime === 0)) return
      const mine = position(s, player)
      return others.find(p => canShare(mine, p))
    },
    get saved() {
      return party.active && last
    },
    update(dt, now = performance.now()) {
      if (gate?.waiting && !lobby?.open && !inParty()) open()
      gate?.flush(dt)
      // A watch comes before the shared discoveries on a new connection.
      // Wait for the group and its storage unlocks before checking the bag.
      if (calendar && !turning && !waiting() && mode === 'connected') {
        if (joinedDay && calendar.missed(joinedDay)) beginDay(true, joinedDay)
        else {
          calendar.enter(joinedDay ?? (party.schedulesBlasts ? clock.day : undefined))
          joinedDay = undefined
        }
      }
      framed = timeline()
      keeping -= dt
      if (keeping < 0) keepWorld()
      morning.step(dt)
      const asked = morning.question
      sign.ask(asked && { ...asked, name: playerName(asked.by), badge: number(asked.by) }, dt)
      if (waving && (greetings.includes(s.offer) || s.handoff)) {
        waving = 0
        if (!s.wave?.five) s.wave = null
      }
      if (waving) {
        waving = s.mode === 'walk' && !busy() ? Math.max(0, waving - dt) : 0
        const pose = localWave(s.wave, waving, reduced, party.slot)
        if (pose !== s.wave) {
          s.wave = pose
          invalidate()
        }
      }
      s.friendMotion = false
      s.palAim = null
      const turned = doors.changes()
      // The last words of a friend who has gone can still be read.
      if (!others.length) {
        if (exchanges.size) animateHandoffs(dt)
        return talk.step(dt)
      }
      for (const [i, way] of turned) party.turnDoor(i, way)
      if (swinging > 0) {
        swinging -= dt
        if (s.mode === 'walk' && player.giveWay(undefined, others)) {
          party.moved()
          invalidate()
        }
      }
      // Every second where all of them are. A change of mind is told at once,
      // and a cat that comes along with somebody a few times a second.
      if (party.leads) {
        catNews -= dt
        catSteps -= dt
        if (catNews < 0 || world.cats.stirred || (catSteps < 0 && world.cats.visiting)) {
          party.tellCats(world.cats.news(catNews >= 0))
          catSteps = .2
          if (catNews < 0) catNews = 1
        }
      }
      if (s.mode === 'walk') {
        // Looking around doesn't move the feet. Also get jumps and item
        // changes out promptly when already walking, once per simulation frame.
        const action = actionChanged(s, player, inHand(s))
        if (action || s.yaw !== yaw || s.pitch !== pitch || (s.food && s.line?.drifting)) party.moved(action)
        yaw = s.yaw
        pitch = s.pitch
      }
      reply = Math.max(0, reply - dt)
      const lighter = catchSpark(s.sparkler && !s.sparkTime && !s.wave ? remember() : null, others, dt)
      if (lighter) onSpark()
      const camera = s.mode === 'walk' ? { x: s.x, z: s.z, y: player.surface(s.x, s.z) + s.jump, riding: s.onShoulders } : null
      for (const p of others) {
        const entry = visitors.get(p.slot), { x, z, yaw } = entry.was ?? p
        entry.even = entry.pace.step(dt, now, p)
        // Shoulders may carry them on from there.
        entry.was = { x: p.x, z: p.z, yaw: p.yaw }
        if (p.x === x && p.z === z && p.yaw === yaw) continue
        // Their feet still have to settle after the last step.
        entry.moving = Math.max(entry.moving, .5)
        if (s.mode === 'map') invalidate()
      }
      // Whoever looks at another tab says the same all the time, even when the shoulders walk off.
      for (const p of others) if (p.busy === 'away' && (p.jumping || ![camera, ...others].some(q => q && q !== p && !q.onShoulders && Math.hypot(q.x - p.x, q.z - p.z) < 1.4))) land(p)
      carry(others, camera && { ...camera, slot: party.slot, crouch: s.crouch, depth: s.immersion, onShoulders: s.onShoulders, jumping: s.jump > .03, climbing: player.climbing, seatYaw: s.seat?.yaw }, dt, p => visitors.get(p.slot).even)
      if (exchanges.size) animateHandoffs(dt)
      if (s.offerTo != null && greetings.includes(s.offer)) s.palAim = palAim(participant(party.slot), participant(s.offerTo))
      laden = camera && !s.crouch && others.some(p => p.onMe) ? laden + dt : 0
      for (const p of others) {
        const entry = visitors.get(p.slot), { even } = entry
        if (entry.strike) stepGreeting(p, entry, dt)
        if (entry.handoff) entry.moving = Math.max(entry.moving, .35)
        // Nor can they be seen from above.
        if (!camera && p.hid) entry.avatar.root.visible = false
        if (entry.calling > 0) {
          entry.calling -= dt
          invalidate()
        }
        if (entry.incoming) {
          entry.incoming = p.swimming || p.climbing ? 0 : Math.max(0, entry.incoming - dt)
          invalidate()
        }
        if (camera || s.mode === 'aerial' && !p.hid) {
          if (entry.pickup) entry.pickup = Math.max(0, entry.pickup - dt)
          const age = even || entry.receivedAt == null ? Infinity : (now - entry.receivedAt) / 1000
          entry.receivedAt = null
          p.carries = p.swimming && carries(p)
          p.ice = s.season === 3
          const up = entry.greeting?.what ?? p.up
          entry.five = Math.max(0, Math.min(1, (entry.five ?? 0) + (up === 'five' ? 5 : -5) * dt))
          if (entry.five % 1) invalidate()
          // The figure compares them with the frame before.
          const seen = world.swaying?.(p) ?? p
          let there = entry.handoff ? { ...seen, handoff: entry.handoff, busy: undefined, use: undefined }
            : morning.question?.by === p.slot ? { ...seen, drowsy: true } : seen
          if (greetings.includes(up) && !entry.handoff) {
            entry.incoming = 0
            const other = participant(entry.greeting?.other ?? p.upTo)
            there = { ...there, up, palAim: palAim(p, other), strikeAge: entry.greeting ? strikeTime - entry.strike : Infinity }
          }
          entry.avatar.update(even ? { ...there } : playground()?.shown(p) ?? sledding()?.shown(p) ?? there, dt, p.slot, camera, false, wavePose(entry.incoming, reduced) ?? (entry.five ? { lift: entry.five, swing: 0, five: true } : null), entry.pickup, points.arm(p.slot), age, p.pet == null ? null : world.cats.at(p.pet), entry.strike ? Math.sin(Math.PI * entry.strike / strikeTime) : 0, heavy().hands(p) ?? belaying()?.hands(p, entry.avatar.root.position) ?? home().sofa?.hands(p) ?? home().tape?.hands(p) ?? home().snow?.hands(p) ?? sledding()?.pushing(p) ?? null, even ? 0 : entry.every, near(p, camera, entry))
          if (entry.avatar.reacting && camera && !p.hid &&
              (s.x - p.x) * Math.sin(s.yaw) + (s.z - p.z) * Math.cos(s.yaw) > -.45) s.friendMotion = true
          if (plain(p) && (entry.moving > 0 || p.sparkTime || p.lit || p.eating || p.blowing || p.pet != null)) invalidate()
          entry.moving -= dt
        }
        if (entry.tag.step(dt, { gone: !camera || p.hid || s.hid || document.body.classList.contains('clean'), night: s.timeOfDay === 'night', thick: s.weather === 'mist' })) invalidate()
      }
      if (camera) showFriends(camera.y)
      talk.step(dt, camera && { x: s.x, y: camera.y, z: s.z })
    },
    // A bang makes those close to it jump.
    startle({ x, y, z }, reach = 13, but) {
      for (const p of others) if (p.slot !== but && Math.hypot(p.x - x, p.y - y, p.z - z) < reach) visitors.get(p.slot).avatar.startle()
    },
    // Whether a friend in or above a lake has just moved: 2 for one nearby, 1 for one far away.
    get stirring() {
      return Math.max(0, ...others.map(p => visitors.get(p.slot).moving > 0 && (p.depth > .03 || p.jumping || p.onShoulders) ? 1 + plain(p) : 0))
    },
    state: () => ({
      status: mode,
      ...(gate && { waiting: gate.waiting, ready: gate.ready, progress: journal.bits }),
      ...(news.textContent ? { news: news.textContent } : {}),
      ...(party.active ? { ways: Object.fromEntries(Array.from(ways, ([slot, { way }]) => [slot, way])), servers: party.servers } : {}),
      ...(party.active ? { host, slot: party.slot, players: others } : {}),
      ...(others.length ? { friend: others[0], names: others.map(p => playerName(p.slot)), talk: talk.state() } : {}),
      ...(waving ? { waving: true } : {}),
      ...(others.some(p => visitors.get(p.slot).incoming) ? { friendWaving: true } : {}),
      ...(others.some(p => visitors.get(p.slot).mark.kind) ? { marks: Object.fromEntries(others.map(p => [p.slot, visitors.get(p.slot).mark.kind])) } : {}),
    }),
  }
}
