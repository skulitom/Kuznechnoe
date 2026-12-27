import { tr } from './language.js'

// What a climber notices: the sounds of hands and boots, and tired arms. Only the keys are put into
// words, the first times. The climbing itself is in climb.js and walk.js.
const { max, min, random, round } = Math
// Weaker than this the arms shake and the breath gets loud.
export const tired = .32

export function climbPlay({ s, player, sound = () => {}, hint = () => {}, strain = () => {}, live = () => {}, unlock = () => {}, log = () => {}, hand = () => 'keys', moved = () => {} }) {
  let breath = 0, silent = 0, shown = 1, from = null, asked = 0, below
  // `limb` is the hand or boot that has just arrived somewhere.
  function tell(kind, limb) {
    if (kind === 'tight') {
      // The braid creaks as it draws the climber back.
      if (!silent) sound('cord', s)
      return void (silent = 1.6)
    }
    if (kind === 'live') return live()
    log(kind, limb)
    if (kind === 'hold' || kind === 'foot') return sound(limb.pole ? 'rung' : limb.cord ? 'cord' : limb.bark ? 'bark' : kind === 'hold' ? 'hold' : 'toe', s, .55 + .45 * random())
    moved()
    if (kind === 'grab') {
      sound('hold', s)
      from ??= player.surface(s.x, s.z) + s.jump
      hint('climb', {
        touch: tr('Стик вверх — лезть', 'Stick up to climb'),
        pad: tr('Стик вверх — лезть · A — рывок · B — отпустить', 'Stick up to climb · A to leap · B to let go'),
        keys: tr('W — лезть · Пробел — рывок · C — отпустить', 'W climb · Space leap · C let go'),
      }[hand()], 5000, 2)
    } else if (kind === 'grip') sound('hold', s)
    else if (kind === 'over') sound('heave', s)
    else if (kind === 'leap') sound('heave', s, .7)
    else if (kind === 'kick') sound('kick', s, .7 + .3 * random())
    else if (kind === 'hang') sound('cord', s, .8)
    else if (kind === 'weak' || kind === 'spent') {
      // The arms want to and cannot. The ring that shows their strength says the same.
      sound('pant', s)
      strain()
    }
    else if (kind === 'slip') sound('slip', s)
    else if (kind === 'scrape') sound('slip', s, .8)
    else if (kind === 'rush') sound('rush', s)
    else if (kind === 'thud') sound('thud', s, .6)
    else if (kind === 'flat') sound('thud', s)
    else if (kind === 'fall') {
      sound('slip', s)
      strain()
    }
  }
  // Somewhere to climb down right ahead. Looking for it takes a moment, so a walker who is on the
  // move only looks a few times a second.
  function edge() {
    const { x, z } = player.velocity()
    if (x || z) {
      if (asked > 0) return below
      asked = .15
    }
    return below = player.edgeBelow()
  }
  function step(dt) {
    asked = max(0, asked - dt)
    silent = max(0, silent - dt)
    // Only somebody who jumps at a wall wants to get up there.
    if (s.smooth && s.jump && !silent) {
      silent = 1.6
      // The hands find nothing there and slide off.
      sound('slip', s, .45)
    }
    let changed = false
    if (s.climb) {
      // The boots feel for another knot below the last one.
      if (s.climb.rope && s.climb.stuck > .6 && s.climb.lift < 0 && !silent) {
        silent = 2.4
        sound('kick', s, .5)
      }
      if (s.arms < tired) {
        breath -= dt
        if (breath <= 0) {
          breath = 1.1 + 1.3 * s.arms / tired
          sound('pant', s, .6 + .6 * (1 - s.arms / tired))
        }
      }
    } else if (!player.climbing && !s.jump) from = null
    // The mark by the crosshair follows the arms in small steps.
    const now = s.climb || s.arms < .995 ? round(min(1, s.arms) * 100) / 100 : 1
    if (now !== shown) {
      shown = now
      changed = true
    }
    return changed
  }
  return {
    tell, edge, step,
    // Down over the edge ahead, with the face to the rock.
    down() {
      if (!player.climbDown()) return false
      below = undefined
      moved()
      return true
    },
    // What the arms have left, while that matters.
    get arms() { return s.climb || shown < 1 ? shown : null },
    // How high above the start of this climb.
    get height() { return from === null ? 0 : player.surface(s.x, s.z) + s.jump - from },
  }
}
