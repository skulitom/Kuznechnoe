import { tr } from './language.js'

// What a climber notices: the sounds of hands and boots, tired arms, and a few words the first
// times. The climbing itself is in climb.js and walk.js.
const { max, min, random, round } = Math
// Weaker than this the arms shake and the breath gets loud.
export const tired = .32

export function climbPlay({ s, player, sound = () => {}, hint = () => {}, say = () => {}, unlock = () => {}, log = () => {}, hand = () => 'keys', moved = () => {} }) {
  let breath = 0, silent = 0, shown = 1, from = null, asked = 0, below
  // `limb` is the hand or boot that has just arrived somewhere.
  function tell(kind, limb) {
    if (kind === 'tight') {
      if (!silent) hint('tight', tr('Верёвка не пускает дальше: держитесь ближе к ней', 'The rope lets you go no further that way. Stay closer to its line'), 3000, 3)
      return void (silent = 6)
    }
    if (kind === 'live') return hint('live', tr('Здесь высокое напряжение. Сюда не лезут', 'High voltage. Nobody climbs here'), 3000, 3)
    log(kind, limb)
    if (kind === 'hold' || kind === 'foot') return sound(limb.pole ? 'rung' : limb.cord ? 'cord' : limb.bark ? 'bark' : kind === 'hold' ? 'hold' : 'toe', s, .55 + .45 * random())
    moved()
    if (kind === 'grab') {
      sound('hold', s)
      from ??= player.surface(s.x, s.z) + s.jump
      hint('climb', {
        touch: tr('Ведите стик вверх, чтобы лезть. «Рывок» — прыгнуть, куда он показывает, «Слезть» — отпустить', 'Push the stick up to climb. Leap goes where it points, Let go drops'),
        pad: tr('Стик вверх — лезть, A с направлением — рывок, B — отпустить', 'Push the stick up to climb. A with a direction leaps, B lets go'),
        keys: tr('W — лезть, пробел с направлением — рывок, C — отпустить', 'W climbs, Space with a direction leaps, C lets go'),
      }[hand()], 6500, 2)
    } else if (kind === 'over') sound('heave', s)
    else if (kind === 'leap') sound('heave', s, .7)
    else if (kind === 'kick') sound('kick', s, .7 + .3 * random())
    else if (kind === 'hang') hint('hang', tr('Повисите в петле, пока руки не отдохнут', 'Hang in a loop of the rope until your arms have rested'), 3600, 2)
    else if (kind === 'weak') say(tr('На рывок сил уже нет', 'Your arms are too tired to leap'), 1800)
    else if (kind === 'spent') hint('spent', tr('Дайте рукам отдохнуть пару секунд', 'Give your arms a moment to rest'), 2400, 3)
    else if (kind === 'slip') sound('slip', s)
    else if (kind === 'scrape') sound('slip', s, .8)
    else if (kind === 'rush') sound('rush', s)
    else if (kind === 'thud') sound('thud', s, .6)
    else if (kind === 'flat') sound('thud', s)
    else if (kind === 'fall') {
      sound('slip', s)
      say(tr('Руки не выдержали', 'Your arms gave out'), 2200)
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
      silent = 6
      hint('smooth', tr('Стенку не взять. Поищите уступ пониже или обходной путь', 'This wall is too much. Look for a lower ledge or a way round'), 3200, 3)
    }
    let changed = false
    if (s.climb) {
      if (s.climb.rope && s.climb.stuck > .6 && s.climb.lift < 0) hint('ropeEnd', tr('Верёвка кончилась. Спрыгните или лезьте обратно', 'This is the end of the rope. Let go, or climb back up'), 3600, 3)
      if (s.arms < tired) {
        breath -= dt
        if (breath <= 0) {
          breath = 1.1 + 1.3 * s.arms / tired
          sound('pant', s, .6 + .6 * (1 - s.arms / tired))
        }
        hint('tired', tr('Руки устали. Встаньте поудобнее и передохните', 'Your arms are tired. Find a good foothold and rest'), 4200, 2)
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
