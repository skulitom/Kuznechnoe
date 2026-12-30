import { flatStep } from './flatPlan.js'
import { flatRoom } from './stairPlan.js'
import { fitIds, fitting, handling, reception, toolOf } from './fitPlan.js'
import { isPart } from './partPlan.js'
import { fitsFood } from './foodPlan.js'
import { fits } from './lostPlan.js'
import { stepTones } from './powerHousePlan.js'
import { receiverSignal, signalLevel } from './receiverSignal.js'
import { apply, beats, caseSpots, deckId, fresh, home, lands, listening, playing, reach, reaches, readDeck, readDeed, swapping, tapeIds, wind, within, writeDeck, writeDeed } from './tapePlan.js'
import { isTape, tapeNumber } from './tapeList.js'

const { hypot, sin, cos, abs, max, min, floor } = Math
// How long the player is still held up after the key has gone down.
const after = 0.45
// The height above the feet of a hand that hangs down.
const carriedAt = 0.62

// The cassette player and its cassettes. There is one player on a walk. It is carried in the hand,
// or stands where somebody put it down, and everybody hears the same tape at the same place. The
// host has the last word on all of it. The cassettes are things like any others: each player finds
// and keeps their own, and can throw them or give them to a friend.
export function tapePlay({ s, player, bag, offBy, touch, pile = () => {}, drops = () => [], hold = () => {}, slot = () => 0, friends = () => [], guest = () => false, send = () => {}, ask = () => false,
  eye = () => 1.6, sound = () => {}, places = () => ({}), changed = () => {}, clock = () => performance.now(), reduced = false }) {
  const deck = s.deck = fresh()
  const signal = receiverSignal(reduced)
  let replay
  function dawn() {
    const tones = s.lastCall
    delete s.lastCall
    replay = tones && { tones, wait: 1.2, group: 0, left: tones[0], lit: 0 }
  }
  // `next` is what to do as soon as I have it, `back` where to put it again after that, and `asked`
  // what the host has not answered yet.
  // `patience` is how long whoever carries it may take to be back on the walk.
  let waiting = 0, patience = 0, behind = 0, last = clock(), next, back = null, asked, again = false, away = false, still = 0, sx = 0, sz = 0, season, number = slot(), rests, shown = 0
  // Whether both hands are at it when a part goes in or comes out.
  let atHand = false
  s.tapes = null
  // How far the player is up in front of the eyes, for the cassettes.
  s.tapesUp = 0
  const far = p => hypot(p.x - s.x, p.z - s.z)
  const mine = () => deck.by !== null && deck.by === slot()
  const aerial = () => !!toolOf(deckId, deck.fit)?.far
  const receiver = () => mine() && !!bag?.receiver && aerial()
  const mounted = friend => friend?.pack && friend.receiver && aerial()
  // A strap belongs to its wearer. Only a confirmed transfer releases
  // it, and an incoming deck never clips itself to the next backpack.
  function checkStrap(act) {
    if (act === 'take' || act === 'give' || !mine() || !aerial()) bag?.detachReceiver?.()
    deck.receiver = receiver()
  }
  const free = () => s.mode === 'walk' && !s.wave && !s.binoculars && !s.swimming && !player?.climbing && !s.onShoulders && !(s.fling < Infinity)
  const feet = () => player?.surface(s.x, s.z) ?? 0
  // Keep the case off the desk while a pickup or a refused gift can
  // still put this same cassette in the bag.
  const taken = i => bag?.portions(tapeIds[i]) > 0 || bag?.incoming?.has(tapeIds[i]) ||
    deck.tape === i || deck.old === i || [...drops()].some(([, d]) => d.k === tapeIds[i])
  const inHand = () => isTape(s.food) ? tapeNumber(s.food) : -1
  const heldPart = () => isPart(s.food) ? s.food : undefined
  const owned = id => bag?.portions(id) && !bag.lent?.has(id)
  // The cassettes to choose from, the next one after that in the player first.
  function choices() {
    const list = tapeIds.map((id, i) => i).filter(i => i !== deck.tape && bag?.portions(tapeIds[i]) > 0), first = list.findIndex(i => i > deck.tape)
    return first > 0 ? [...list.slice(first), ...list.slice(0, first)] : list
  }

  // The parts of a player that stands somewhere: the handle on top, the loudspeaker on the left
  // and the little door on the right. Whoever looks at one of them uses it.
  const part = (u, up) => ({ x: deck.x + u * cos(deck.a), y: deck.y + up, z: deck.z - u * sin(deck.a) })
  function target() {
    if (s.tapes) return { act: s.tapes.stage === 'look' && !(waiting > 0) ? 'chosen' : 'wait', tape: chosen(), off: 0 }
    if (!free() || waiting > 0) return
    const loose = deskTape()
    if (s.seat && deck.by === null && far(deck) > 1.3) return loose
    // Something to press while one stands still with it. On the way nothing covers the view, and on
    // a seat the button is for getting up.
    if (mine()) return loose ?? (s.food === deckId && !s.seat && !(deck.swap > 0) && still > 0.5 && choices().length ? { act: 'choose', off: 0.13 } : undefined)
    if (deck.by !== null || deck.swap > 0 || far(deck) > reach || !reaches({ x: s.x, y: feet(), z: s.z }, deck) || walled(deck)) return loose
    const middle = offBy(part(0, 0.1)), size = 0.3 / max(0.7, far(deck))
    if (middle > min(0.6, 0.12 + size)) return loose
    const own = inHand(), wants = own >= 0 && own !== deck.tape, piece = heldPart(), tool = toolOf(deckId, deck.fit)
    // Whoever has a part in the hand wants to put it in, wherever on it they look.
    const parts = piece ? [['fit', part(0, 0.1)]] : [['take', part(0, 0.26)],
      [deck.on ? 'stop' : 'play', part(-0.15, 0.06)], ...wants || choices().length ? [[wants ? 'insert' : 'choose', part(0.15, 0.06)]] : [],
      ...tool ? [['unfit', part(-0.1, 0.2)]] : []]
    const [act] = parts.map(([act, at]) => [act, offBy(at)]).sort((a, b) => a[1] - b[1])[0]
    const off = max(0, middle - size / 2)
    return loose && loose.off < off ? loose : { act, off, ...(act === 'insert' && { tape: own }), ...(act === 'fit' && { piece }), ...(act === 'unfit' && { piece: fitIds[deck.fit] }) }
  }
  // The speaker, handle and door stay directly aimable. Once the player
  // itself wins the aim check, its other controls are within reach too.
  function options(available) {
    const first = target()
    if (!first) return []
    const list = [first]
    if (s.tapes || first.act === 'tape' || deck.by !== null || !available()) return list
    const add = (act, piece) => {
      if (first.act !== act || first.piece !== piece) list.push({ act, piece, off: first.off })
    }
    add(deck.on ? 'stop' : 'play')
    add('take')
    if (choices().length > +(first.act === 'insert')) add('choose')
    if (toolOf(deckId, deck.fit)) add('unfit', fitIds[deck.fit])
    for (const id of fitIds) {
      const n = fitting(deckId, id)
      if (n !== undefined && n !== deck.fit && owned(id)) add('fit', id)
    }
    return list
  }
  // On the desk it is out of reach from the next room.
  const walled = p => p.home && (s.stairStep !== flatStep || flatRoom(s.x, s.z) !== 'cactus')
  function deskTape() {
    if (s.seat && !s.seat.chair || s.stairStep !== flatStep || flatRoom(s.x, s.z) !== 'cactus') return
    let best
    for (const at of caseSpots) {
      const off = offBy(at)
      if (off < (best?.off ?? 0.12) && far(at) < 1.8 && !taken(at.tape)) best = { act: 'tape', tape: at.tape, off }
    }
    return best
  }

  // Everybody hears what is done to it.
  function heard(act) {
    if (act === 'play') sound('key', deck, 1)
    else if (act === 'stop') sound('releaseKey', deck, 0.6)
    else if (act === 'put' || act === 'left') deck.flight || sound('stand', deck, act === 'put' ? 1 : 0.6)
    else if (act === 'take') sound('lift', deck, 0.7)
    // My own hands take their time, see browse.
    else if ((act === 'fit' || act === 'unfit') && s.tapes?.stage !== 'fit') sound('clip', deck, 1)
  }
  // A throw is seen by everybody. Only what lies farther off than an arm can
  // reach has flown there, and the thrower knows about a short one as well.
  let tossed = false
  function fly(act, from) {
    const mine = tossed
    if (act === 'put') tossed = false
    if (deck.by !== null || deck.home) return void delete deck.flight
    if (act !== 'put' || !from) return
    const way = hypot(deck.x - from.x, deck.z - from.z)
    if (mine || way > within) deck.flight = { x: from.x, y: from.y + 1.35, z: from.z, age: mine ? -0.1 : 0, time: min(1.7, 0.3 + way / 14) }
  }
  function perform(act, by, what) {
    const ran = playing(deck), old = deck.fit, from = act === 'put' && positionOf(by)
    if (!apply(deck, act, by, what)) return false
    checkStrap(act)
    if (ran && !playing(deck) && act !== 'stop') heard('stop')
    // Follow moves the deck to its carrier. Keep the handle's last position on the table.
    const origin = act === 'take' ? part(0, .26) : undefined
    fly(act, from)
    follow()
    send(writeDeck(deck, act))
    if (by === slot()) done(act, old, origin)
    heard(act)
    return true
  }
  function install(id) {
    if (bag?.portions(id)) bag.eatFood(id)
    if (s.food === id && !bag?.portions(id)) hold(bag?.receiver ? null : deckId)
  }
  // What a deed of mine changes in the hand and in the bag, once it has happened.
  function done(act, old, origin) {
    if (act === 'swap' || act === 'quick') {
      const id = tapeIds[deck.tape], ejected = tapeIds[deck.old]
      install(id)
      if (ejected && !bag?.portions(ejected)) bag?.buyFood(ejected)
      // From the inventory it is changed without a look.
      if (s.food === deckId && (act === 'swap' || s.tapes || back)) s.tapes = { ...s.tapes ?? { list: [deck.tape], at: 0, slide: 0, age: 9 }, stage: 'insert', chosen: deck.tape }
      changed('swap')
    } else if (act === 'take') {
      lend()
      hold(deckId, 'reach', origin, !!back)
      changed('take')
      const pending = next
      next = undefined
      // The host may have answered after the visitor gave the part away,
      // or after the player on the desk changed. Leave it where it was.
      if (pending) {
        const { then, tape, piece, fit, playing } = pending
        if (then === 'choose') open()
        else if (then === 'insert' && playing === deck.tape && owned(tapeIds[tape])) insert(tape)
        else if ((then === 'fit' || then === 'unfit') && fit === deck.fit) refit(piece)
        if (!s.tapes && !(waiting > 0)) restore()
      }
    } else if (act === 'put' || act === 'give') {
      s.tapes = back = null
      lend()
      changed(act)
    } else if (act === 'fit' || act === 'unfit') {
      const part = deck.fit
      if (part !== null) install(fitIds[part])
      if (old !== null) bag?.buyFood(fitIds[old])
      if (atHand && s.food === deckId) {
        s.tapes = { list: [], at: 0, slide: 0, age: reduced ? handling(old, part).into : 0, stage: 'fit', part, old }
        if (reduced) sound('clip', deck, 1)
      }
      atHand = false
      changed(act, old === null ? undefined : fitIds[old])
    } else changed(act)
  }
  // A swap frees the same space the old part needs. Taking it out by
  // itself needs a free packet and a pocket for radio parts.
  let releasePart
  function roomForPart() {
    const id = fitIds[deck.fit]
    return id && (releasePart || fits(s, bag, id) && fitsFood(bag, id))
  }
  function clearPart() {
    releasePart?.()
    releasePart = undefined
  }
  // A part goes in, in both hands, or the one that is in it comes out.
  function refit(piece, hands = true) {
    if (!mine() || waiting > 0 || deck.swap > 0) return
    const n = piece === undefined ? undefined : fitting(deckId, piece)
    if (piece !== undefined && (n === undefined || !owned(piece))) return 'refused'
    if (piece === undefined ? deck.fit === null : n === deck.fit) return
    if (piece === undefined && !roomForPart()) return 'refused'
    atHand = hands
    return act(...piece === undefined ? ['unfit'] : ['fit', n])
  }
  // A slow reply may arrive after other controls have become available.
  // Keep the item in the bag, but out of throws, gifts and other projects.
  const installing = bag?.installing ?? new Map()
  const insertId = (act, n) => act === 'fit' ? fitIds[n] : act === 'swap' || act === 'quick' ? tapeIds[n] : undefined
  let askedItem
  function act(what, more) {
    const id = insertId(what, more)
    if (id && (!owned(id) || installing.has(id))) return
    // A pickup or a refused gift can still put this cassette in the bag.
    // Wait for its receipt before ejecting the same one into that place.
    if (isTape(id) && bag.incoming?.has(tapeIds[deck.tape])) return
    if (!guest()) return perform(what, slot(), more) && what
    if (!ask(writeDeed(what, more))) return
    if (what === 'unfit') releasePart ??= bag.reserve(fitIds[deck.fit])
    if (id) installing.set(id, what)
    asked = what
    askedItem = id
    waiting = 1.5
    return what
  }
  function open() {
    const list = choices()
    if (!list.length) return
    s.tapes = { list, at: 0, slide: 0, age: 0, stage: 'look' }
    return 'choose'
  }
  function insert(tape) {
    const how = reduced ? 'quick' : 'swap'
    return act(how, tape)
  }

  // E: whatever is looked at.
  function use(found = target()) {
    if (s.tapes) return choose()
    if (!found) return
    if (found.act === 'tape') {
      if (taken(found.tape)) return
      bag.buyFood(tapeIds[found.tape])
      const { x, y, z } = caseSpots[found.tape]
      hold(tapeIds[found.tape], 'reach', { x, y, z })
      sound('shuffle', caseSpots[found.tape], 1)
      return 'tape'
    }
    if (found.act === 'fit' && (fitting(deckId, found.piece) === undefined || !owned(found.piece))) return 'refused'
    if (found.act === 'fit' && fitting(deckId, found.piece) === deck.fit) return
    if (found.act === 'unfit' && (found.piece !== fitIds[deck.fit] || !roomForPart())) return 'refused'
    if (['choose', 'insert', 'fit', 'unfit'].includes(found.act)) {
      if (mine() && (found.act === 'fit' || found.act === 'unfit')) return refit(found.act === 'fit' ? found.piece : undefined)
      if (mine()) return found.act === 'choose' ? open() : insert(found.tape)
      // It is taken in both hands for that, and put back afterwards.
      const { home, x, y, z, a } = deck
      back = { home, x, y, z, a }
      next = { then: found.act, tape: found.tape, piece: found.act === 'fit' ? found.piece : undefined, fit: deck.fit, playing: deck.tape }
      return act('take')
    }
    if (found.act === 'take') {
      back = null
      next = undefined
    }
    return act(found.act)
  }
  // Its keys can be reached without taking it out: while I carry it, or where it stands close by.
  const handy = () => s.mode === 'walk' && !s.tapes && !(waiting > 0) && !(deck.swap > 0) && (mine() || deck.by === null && far(deck) < reach && reaches({ x: s.x, y: feet(), z: s.z }, deck) && !walled(deck))
  const toggle = () => handy() ? act(deck.on ? 'stop' : 'play') : undefined
  // Another cassette goes in while the player stays where it is, in the hand or in the bag. Without
  // a number it is the next one, or the one before.
  function change(by, tape = choices().at(by < 0 ? -1 : 0)) {
    if (!handy() || !mine() || tape === undefined || tape === deck.tape || !bag?.portions(tapeIds[tape])) return
    return act('quick', tape)
  }
  // A press with the player or a cassette in the hand.
  function press() {
    if (s.tapes) return choose()
    if (!free() || waiting > 0) return
    if (s.food === deckId && mine()) return deck.swap > 0 ? undefined : act(deck.on ? 'stop' : 'play')
    const piece = heldPart()
    if (piece) {
      if (!mine()) {
        const near = target()
        return near && near.act !== 'tape' ? use({ act: 'fit', piece }) : undefined
      }
      if (fitting(deckId, piece) === undefined) return 'refused'
      if (deck.swap > 0 || fitting(deckId, piece) === deck.fit) return
      hold(deckId)
      return refit(piece)
    }
    const tape = inHand()
    if (tape < 0) return
    if (mine() && tape !== deck.tape && !(deck.swap > 0)) {
      hold(deckId)
      return insert(tape)
    }
    const near = target()
    if (near && near.act !== 'tape' && tape !== deck.tape) return use({ act: 'insert', tape })
    // Nothing to put it in. Look at the next one.
    return leaf(1)
  }
  function leaf(by) {
    const list = tapeIds.filter(id => bag.portions(id))
    if (list.length < 2) return
    hold(list[(list.indexOf(s.food) + by + list.length) % list.length])
    sound('shuffle', s, 0.5)
    return 'leaf'
  }
  // Look through the cassettes in the hands.
  function flip(by) {
    if (!s.tapes) {
      if (inHand() >= 0 && free()) return leaf(by)
      if (s.food !== deckId || !mine() || !free() || deck.swap > 0) return
      return open()
    }
    const { list, stage } = s.tapes
    if (stage !== 'look' || list.length < 2) return
    s.tapes.at += by
    sound('shuffle', s, 0.5)
    return 'flip'
  }
  // Whether there is another cassette to choose, with the player or one of them in the hand.
  const more = () => free() && !(deck.swap > 0) && (s.food === deckId ? mine() && choices().length > 0 : inHand() >= 0 && tapeIds.some(id => id !== s.food && bag?.portions(id) > 0))
  const chosen = () => s.tapes && s.tapes.list[(s.tapes.at % s.tapes.list.length + s.tapes.list.length) % s.tapes.list.length]
  function choose() {
    if (s.tapes?.stage !== 'look' || waiting > 0) return
    return insert(chosen())
  }
  function cancel() {
    if (s.tapes?.stage !== 'look') return
    s.tapes = null
    restore()
    return 'cancel'
  }
  // Back to where it stood before it was taken up for another cassette.
  function restore() {
    const to = back
    back = null
    if (to && mine() && far(to) < within) act('put', to)
  }

  // Where it can stand: on whatever flat thing is looked at, or else on the ground ahead.
  const feeler = {}
  function level(x, y, z) {
    const down = touch?.(feeler, x, y + 0.3, z, 0, -1, 0, 0.62)
    return down?.ny > 0.8 ? down.y : down === undefined || down === null ? player.surface(x, z) : undefined
  }
  const dry = (x, y, z) => {
    const water = player.waterAt?.(x, z)
    return !water || s.onIce || y > water.level + 0.02
  }
  function footing({ x, y, z }) {
    if (!Number.isFinite(y) || !dry(x, y, z)) return
    const c = cos(s.yaw), n = sin(s.yaw)
    // Nothing may stand in it, and all of it has to have something underneath.
    if ([[c, -n, 0.19], [-c, n, 0.19], [n, c, 0.08], [-n, -c, 0.08]].some(([dx, dz, long]) => touch(feeler, x, y + 0.1, z, dx, 0, dz, long))) return
    const heights = [[-0.13, -0.025], [0.13, -0.025], [-0.13, 0.025], [0.13, 0.025]].map(([u, v]) => level(x + u * c + v * n, y, z - u * n + v * c))
    if (heights.some(h => h === undefined || abs(h - y) > 0.13)) return
    return { home: false, x, y: max(y, heights.reduce((a, b) => a + b, 0) / 4), z, a: Math.atan2(n, c) }
  }
  function place() {
    const c = cos(s.pitch), dx = -sin(s.yaw) * c, dy = -sin(s.pitch), dz = -cos(s.yaw) * c, from = eye()
    const hit = touch?.(feeler, s.x, from, s.z, dx, dy, dz, 2.3), under = pile()?.seen(s.x, from, s.z, dx, dy, dz, 2.3)
    // On top of something big enough that lies there, and otherwise next to it.
    if (under && !(hit?.distance < under.distance)) {
      const { box: b } = under
      if (!b.round && b.u > 0.045 && b.v > 0.045 && b.top < from - 0.1 && !pile().inside(b.x, b.top + 0.1, b.z)) return { home: false, x: b.x, y: b.top + (b.of?.lift ?? 0), z: b.z, a: Math.atan2(sin(s.yaw), cos(s.yaw)) }
    }
    if (hit?.ny > 0.8) {
      const at = { x: s.x + dx * hit.distance, y: hit.y, z: s.z + dz * hit.distance }
      if (hypot(at.x - home.x, at.z - home.z) < 0.4 && abs(at.y - home.y) < 0.1) return { home: true, ...home }
      // Near an edge a little farther in, or nearer.
      const flat = hypot(dx, dz) || 1
      for (const by of [0, 0.08, -0.08, 0.16, -0.16]) {
        const found = footing({ x: at.x + by * dx / flat, y: at.y, z: at.z + by * dz / flat })
        if (found && hypot(found.x - s.x, found.z - s.z) < within - 0.3) return found
      }
    }
    if (s.swimming || player.climbing) return
    const point = player.dropPoint()
    return point && dry(point.x, point.y, point.z) ? { home: false, ...point, a: Math.atan2(sin(s.yaw), cos(s.yaw)) } : undefined
  }
  function put() {
    if (!mine() || waiting > 0 || s.tapes || deck.swap > 0 || !free()) return
    const at = place()
    back = null
    return at ? act('put', at) : 'refused'
  }
  // It can be thrown as well. In the lake it would be lost, so from there it
  // is back on its desk.
  const throwable = () => mine() && !(waiting > 0) && !s.tapes && !(deck.swap > 0)
  function fling(at) {
    if (!throwable()) return
    back = null
    tossed = true
    const done = act('put', at ? { home: false, ...at } : { home: true, ...home })
    if (!done) tossed = false
    return done
  }
  function give(to) {
    return mine() && !(deck.swap > 0) && waiting <= 0 ? act('give', to) : undefined
  }

  // A friend asks, and is close enough to reach it.
  function requested(text, pose, by) {
    const deed = readDeed(text)
    if (!deed) return false
    catchUp()
    follow()
    const { act, what } = deed, holds = deck.by === by
    if (act === 'put') return holds && !(deck.swap > 0) && (reaches(pose, what) || lands(pose, what)) && perform(act, by, what)
    if (act === 'give') return holds && [slot(), ...friends().map(p => p.slot)].includes(what) && reaches(pose, positionOf(what) ?? { x: Infinity }) && perform(act, by, what)
    if (['swap', 'quick', 'fit', 'unfit'].includes(act)) return holds && perform(act, by, what)
    return (holds || reaches(pose, deck)) && perform(act, by, what)
  }
  const positionOf = by => by === slot() ? { x: s.x, y: feet(), z: s.z } : friends().find(p => p.slot === by)
  // What the host says.
  function match(text, clearing = false) {
    if (typeof text === 'string' && text.startsWith('no ')) {
      const deed = readDeed(text.slice(3)), id = deed && insertId(deed.act, deed.what)
      if (!id || installing.get(id) !== deed.act) return false
      installing.delete(id)
      if (id === askedItem && deed.act === asked) {
        asked = askedItem = undefined
        waiting = 0
        if (!s.tapes) restore()
      }
      return true
    }
    if (text === 'no' && releasePart) {
      clearPart()
      if (asked === 'unfit') {
        asked = undefined
        waiting = 0
        restore()
      }
      return true
    }
    const news = readDeck(text)
    if (!news) return false
    const was = deck.by, before = deck.tape, old = deck.fit, ran = playing(deck), had = was !== null && was === slot(), { act } = news
    const cassette = act === 'swap' || act === 'quick', attachment = act === 'fit' || act === 'unfit'
    // These actions always change the contents. A repeated reply must not
    // rewind the animation, eject the wrong tape or clear a newer request.
    if (was === news.deck.by && (cassette && before === news.deck.tape || attachment && old === news.deck.fit)) return true
    const origin = act === 'take' && was === null ? part(0, .26) : undefined, from = was !== null && positionOf(was)
    Object.assign(deck, news.deck, { old: news.deck.swap > 0 ? act ? before : deck.old : null })
    if (!act || !mine()) installing.clear()
    else if (cassette || act === 'fit') installing.delete(insertId(act, cassette ? deck.tape : deck.fit))
    if (!act || act === 'unfit' || !mine()) clearPart()
    if (!clearing) checkStrap(act)
    fly(act, from)
    waiting = 0
    follow()
    if (ran && !playing(deck) && act && act !== 'stop') heard('stop')
    // Only the carrier can replace these. A second request can overtake the
    // reply, so settle each actual change, even if the last button was different.
    const confirmed = cassette || attachment
      ? had && mine()
      : act && act === asked && (act === 'give' || act === 'put' || act === 'left' || mine() || act === 'play' || act === 'stop')
    asked = askedItem = undefined
    if (confirmed) done(act, old, origin)
    else {
      if (act === 'give' && mine()) {
        lend()
        changed('given')
      }
      next = undefined
      // The page has been loaded anew. I had it, or in the meantime the host has put it down beside me.
      if (!act && (mine() ? !had || away : had && deck.by === null && guest() && far(deck) < reach)) again = true
      // It was in the hand of somebody who is not there yet, and that may be me.
      away = !guest() && deck.by !== null && !mine() && !positionOf(deck.by)
      if (!act) patience = 20
    }
    lend()
    deck.receiver = receiver()
    if (act) heard(act)
    return true
  }

  // Where the player is now. A friend's comes along with them.
  function follow() {
    if (deck.by === null) return
    const at = positionOf(deck.by)
    if (at) Object.assign(deck, { x: at.x, y: at.y + carriedAt, z: at.z, low: at.y, wet: !!at.swimming || !!at.climbing || deck.by === slot() && !free() && (s.swimming || !!player?.climbing) })
  }
  // Mine is in the bag for as long as I carry it.
  function lend() {
    if (mine()) {
      if (!bag?.lent?.has(deckId)) bag?.borrow(deckId)
      return
    }
    if (bag?.lent?.has(deckId)) {
      if (bag.receiver) bag.detachReceiver?.()
      bag.giveBack(deckId)
      s.tapes = null
    }
    // The arm finishes its swing first, unless something cuts it short.
    if (s.food === deckId && !(s.fling < Infinity)) hold(null)
  }
  function step(dt, now = clock()) {
    // The game goes on slowly where a frame takes long. The tape must not, or friends would hear
    // different places on it, so it follows the clock.
    behind = max(-0.1, behind + (now - last) / 1000 - dt)
    const late = behind > 0.1 ? behind : 0
    behind -= late
    last = now
    waiting -= dt
    still = hypot(s.x - sx, s.z - sz) > 0.6 * dt ? 0 : still + dt
    sx = s.x
    sz = s.z
    const before = playing(deck), from = deck.swap > 0 ? swapping - deck.swap : 0
    const over = wind(deck, dt + late), to = deck.swap > 0 ? swapping - deck.swap : from ? swapping : 0
    if (over) sound('releaseKey', deck, 0.8)
    if (to) for (const [at, kind, level] of beats) if (at > from && at <= to) sound(kind, deck, level)
    // Alone again, or with friends: my number is another one, and it is still in my hand.
    if (!guest() && number !== slot() && deck.by === number && !positionOf(number)) deck.by = slot()
    number = slot()
    follow()
    // Whoever had it is gone. It stands where they were. Just after a page has been loaded anew, or
    // somebody else leads, they may only be on their way back.
    patience = deck.by === null || positionOf(deck.by) ? 0 : patience - dt
    if (!guest() && deck.by !== null && !positionOf(deck.by) && patience <= 0) {
      const { x, z, low, a, wet } = deck, by = deck.by, water = player?.waterAt?.(x, z)
      perform('left', by, wet || !Number.isFinite(low) || water && s.season !== 3 && low < water.level + 0.1 ? 'home' : { home: false, x, y: low, z, a })
    }
    // Something has been taken away from under it.
    if (!guest() && deck.by === null && !deck.home && pile()) {
      const on = pile().carrier(deck)
      if (!on && rests && pile().get(rests.id) !== rests) {
        const { x, z, a } = deck, y = max(rests.y, pile().top(x, z, deck.y))
        deck.by = slot()
        perform('left', slot(), { home: false, x, y, z, a })
      }
      rests = on
    } else rests = undefined
    const { flight } = deck
    if (flight && (flight.age += dt) >= flight.time) {
      delete deck.flight
      sound('stand', deck, 1)
    }
    // The ice under it has melted.
    if (!guest() && deck.by === null && !deck.home && s.season !== season) {
      const water = player?.waterAt?.(deck.x, deck.z)
      if (water && s.season !== 3 && deck.y < water.level + 0.1) {
        Object.assign(deck, { by: slot() })
        perform('left', slot(), 'home')
      }
    }
    season = s.season
    lend()
    if (again && free()) {
      again = false
      if (!mine()) act('take')
      else if (!receiver()) hold(deckId)
    }
    // What there is to see: the player held up by a friend, and the cassettes still on the desk.
    deck.mine = mine()
    deck.receiver = receiver()
    const holder = deck.by === null || deck.mine ? null : friends().find(p => p.slot === deck.by)
    // A deck on the strap has its speaker and aerial outside the lining.
    deck.bagged = deck.mine ? !deck.receiver && (s.food !== deckId || !!s.swimming)
      : !!holder && holder.food !== deckId && !mounted(holder)
    deck.raised = holder ? held(holder) : null
    if (hypot(home.x - s.x, home.z - s.z) < 40) deck.beside = caseSpots.map(at => !taken(at.tape))
    // In a closed bag only nearby transmissions get through.
    const tool = listening(deck) && s.mode === 'walk' ? toolOf(deckId, deck.fit) : undefined
    deck.air = tool ? reception(deck, deck.by === null ? deck.a : deck.mine ? s.yaw : holder?.yaw ?? 0, tool, places()) : null
    if (deck.air && deck.bagged) for (const kind in deck.air) if (deck.air[kind] < 0.5) deck.air[kind] = 0
    // The eye blinks with whoever is on the line, for those who play without sound.
    if (deck.air) deck.air.line = +(s.dutyLine?.lit > 0)
    if (bag?.neural && deck.air) {
      if (mine() && !deck.bagged && !bag.knows('signal') && signalLevel(deck) > .35) bag.learn('signal')
      if (s.dutyLine?.listened && !bag.knows('three-banks')) bag.learn('three-banks')
      if (s.lastCall && !bag.knows('return-call')) bag.learn('return-call')
    }
    if (replay) {
      // The clipped player survives the night on its owner. Let everyone
      // who heard the full call catch their own echo beside that same set.
      const strap = deck.receiver || mounted(holder)
      const close = strap ? !s.seat && (mine() || far(deck) < reach && abs(deck.y - feet()) < 2.2 &&
        (s.stairStep !== flatStep || flatRoom(s.x, s.z) === flatRoom(deck.x, deck.z)))
        : deck.home && !walled(deck) && far(deck) < reach
      if (deck.air && close) {
        replay.started = true
        if (stepTones(s, replay, dt, sound, deck)) {
          if (bag?.neural) bag.learn('dawn-call')
          replay = undefined
        } else if (replay.lit > 0) deck.air.line = 1
      } else if (replay.started) replay = undefined
    }
    deck.answering = !!(replay?.started || s.dutyLine)
    const sweep = signal(deck, replay?.started ? replay : s.dutyLine, dt)
    const eyed = signalLevel(deck), blinks = (sweep || abs(eyed - shown) > 0.015) && far(deck) < 12
    if (blinks || !eyed) shown = eyed
    if (s.tapes) browse(dt)
    const up = s.tapesUp
    s.tapesUp = s.food !== deckId ? 0 : reduced ? +!!s.tapes : max(0, min(1, up + (s.tapes ? dt : -dt) / 0.34))
    return !!s.tapes || !!flight || blinks || up !== s.tapesUp || deck.swap > 0 || (before || playing(deck)) && far(deck) < 9
  }
  function browse(dt) {
    const it = s.tapes, ago = it.age
    it.age += dt
    it.slide = reduced ? it.at : it.slide + (it.at - it.slide) * (1 - Math.exp(-13 * dt))
    if (!mine() || s.food !== deckId || !free()) {
      s.tapes = back = null
      return
    }
    // Whoever walks off with it wants to keep it.
    if (back && far(back) > 1.9) back = null
    if (it.stage === 'fit') {
      const { out, into, end } = handling(it.old, it.part)
      if (it.old !== null && ago < 0.12 && it.age >= 0.12) sound('clip', deck, 0.6)
      if (it.part !== null && into > out && ago < into && it.age >= into) sound('clip', deck, 1)
      if (it.age > end) {
        s.tapes = null
        restore()
      }
    } else if (it.stage === 'insert' && !(deck.swap > 0) && (it.done = (it.done ?? 0) + dt) > after) {
      s.tapes = null
      restore()
    }
  }
  // Where a friend holds it up in front, to change the cassette.
  function held(p) {
    if (deck.by !== p.slot || p.food !== deckId || !(deck.swap > 0 || p.tapes) || p.swimming || p.climbing) return null
    return { x: p.x - 0.36 * sin(p.yaw), y: p.y + (p.seatYaw != null ? 0.62 : 0.98) - min(0.3, (p.crouch ?? 0) * 0.7), z: p.z - 0.36 * cos(p.yaw), a: p.yaw }
  }
  // A page in the background stands still, but its guests go on.
  function catchUp() {
    const gap = (clock() - last) / 1000
    if (gap > 0.5) step(gap)
  }
  function reset(morning = false) {
    const next = { ...fresh(), fit: deck.fit }
    const guest = morning && deck.by !== null && !mine() && positionOf(deck.by)
    if (morning && (mine() ? receiver() && bag.neural : mounted(guest) && guest.receiver === 'linked')) {
      next.by = deck.by
      next.home = false
    }
    // A saved town first clears the scene and only then applies the
    // authoritative tape row. Keep that player's preference until then.
    return match(writeDeck(next), !morning && !bag?.lent?.has(deckId))
  }
  return {
    target, options, use, press, flip, more, cancel, put, throwable, fling, give, place, requested, match, step, mine, receiver, chosen, taken, handy, toggle, change, choices, refit: piece => handy() ? refit(piece, false) : undefined,
    get changing() { return !!s.tapes || waiting > 0 },
    row: () => writeDeck(deck),
    // As solid as anything else that stands about. Nothing stays on its handle.
    box: () => deck.by === null && { x: deck.x, y: deck.y, z: deck.z, a: deck.a + Math.PI / 2, top: deck.y + 0.2, u: 0.155, v: 0.045, round: true, solid: true },
    fresh: reset, dawn,
    // The host has left and I lead on. What nobody has answered did not happen.
    adopt(left) {
      clearPart()
      installing.clear()
      waiting = 0
      patience = deck.by === left ? 0 : 20
      asked = askedItem = next = undefined
      checkStrap()
    },
    held,
    // Both hands on it: one under its side, and the other at the little door and the keys.
    hands(p) {
      const at = held(p)
      if (!at) return null
      const n = sin(p.yaw), c = cos(p.yaw), t = deck.swap > 0 ? swapping - deck.swap : 0, busy = deck.swap > 0
      return [[-0.15, 0.05, 0.01], busy ? [0.08, 0.1 + 0.05 * sin(3 * t), -0.06 - 0.05 * sin(5 * t)] : [0.15, 0.05, 0.01]].map(([u, up, on]) => ({ x: at.x + u * c - on * n, y: at.y + up, z: at.z - u * n - on * c }))
    },
    status: () => ({ tape: deck.tape, playing: playing(deck), at: floor(deck.at), offer: target()?.act ?? null, fit: deck.fit === null ? null : fitIds[deck.fit], receiver: receiver(), air: deck.air && Object.fromEntries(Object.entries(deck.air).map(([kind, v]) => [kind, Math.round(v * 1000) / 1000])), by: deck.by, home: deck.home, place: [deck.x, deck.y, deck.z].map(v => Math.round(v * 100) / 100), ...(s.tapes && { choosing: chosen(), stage: s.tapes.stage }), ...(deck.swap > 0 && { swap: Math.round(deck.swap * 10) / 10 }) }),
  }
}
