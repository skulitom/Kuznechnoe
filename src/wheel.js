// What a mouse wheel says. Towards you is above zero.
const { abs, max, min, sign } = Math

// How far it has turned, in pixels. With Shift held, as on a run, browsers make it a sideways turn.
export const turnOf = ({ deltaX = 0, deltaY = 0, deltaMode = 0 }) => (abs(deltaX) > abs(deltaY) ? deltaX : deltaY) * (deltaMode ? 33 : 1)

// Counts its notches, also when a busy frame gets several at once. A trackpad and a wheel that runs
// freely send many small moves instead. `far` of those make one notch, and there is a pause after
// each, or a swipe that rolls on would run through everything.
export function notches({ far = 60, rest = 260, pause = 110 } = {}) {
  let turned = 0, last = -Infinity, counted = -Infinity
  return e => {
    const by = turnOf(e), clicks = abs(e.wheelDeltaY || e.wheelDeltaX || 0) / 120, time = e.timeStamp
    if (clicks && Number.isInteger(clicks)) {
      turned = 0
      return sign(by) * clicks
    }
    if (time - last > rest || by * turned < 0) turned = 0
    last = time
    turned = max(-far, min(far, turned + by))
    if (abs(turned) < far || time - counted < pause) return 0
    turned = 0
    counted = time
    return sign(by)
  }
}
