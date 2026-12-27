import { smooth } from './throwPose.js'
import { readWords } from './words.js'

const { min, max } = Math
const pulse = (t, start, peak, end) => smooth(t, start, peak) * (1 - smooth(t, peak, end))

// Sample the words that travelled with a phrase, so even friends who
// read different translations see the same beats. Keep only timing and
// emphasis. A long line gets one short breath of visible speech.
function rhythm(text) {
  const sent = /^\/[a-z]{2,9} (.+)$/.exec(text)
  const line = sent?.[1] ?? readWords(text)
  const beats = []
  let time = .06, run = 0
  for (const word of line.match(/[\p{L}\p{N}][\p{L}\p{N}’']*|[,.…!?;:]+/gu) ?? []) {
    if (/^[,.…!?;:]/.test(word)) {
      if (run) time += .16
      run = 0
      continue
    }
    const groups = word.match(/[aeiouyаеёиоуыэюя]+/gi)?.length || Math.ceil(word.length / 4)
    for (let i = 0; i < groups && beats.length < 10; i++) {
      const stress = !run || i === groups - 2
      const length = stress ? .26 : .19
      beats.push({ at: time, length, stress })
      time += length - .025
      if (++run === 5) {
        run = 0
        time += .15
      }
    }
    if (beats.length >= 10) break
  }
  if (!beats.length) return null
  const last = beats.at(-1)
  return { beats, end: last.at + last.length + .24, question: /\?[!?.…]*$/.test(line), emphatic: /!/.test(line) }
}

export function speaking() {
  let line, age, waiting, index, side = 1
  const pose = { open: 0, brow: 0, pitch: 0, tilt: 0 }, previous = {}
  function reset() {
    line = null
  }
  function say(text) {
    const next = rhythm(text)
    if (!next) return
    // If several messages arrive together, blend into the latest.
    for (const key in pose) previous[key] = line && age > 0 ? pose[key] : 0
    line = next
    age = waiting = index = 0
    side = -side
  }
  function step(dt, enabled) {
    if (!line) return null
    if (!enabled) {
      // Let a phone lower after sending. Eating or starting another
      // action mid-sentence stops the mouth straight away.
      waiting += dt
      if (age > 0 || waiting >= .35) reset()
      return null
    }
    age += dt
    const { beats, end, question, emphatic } = line
    if (age >= end) {
      reset()
      return null
    }
    while (index + 1 < beats.length && age >= beats[index + 1].at) index++
    const { at, length, stress } = beats[index]
    const jaw = pulse(age, at, at + length * .43, at + length)
    // Raise the brows just ahead of the first word. Finish with a small
    // downward beat, or lift the chin on a question.
    const first = pulse(age, 0, .15, min(.6, end))
    const last = pulse(age, max(.1, end - .55), end - .24, end)
    const fade = 1 - smooth(age, 0, .13)
    pose.open = previous.open * fade + jaw * ((stress ? .43 : .28) + (emphatic ? .08 : 0))
    pose.brow = previous.brow * fade + max(first * (emphatic ? .54 : .37), last * (question ? .58 : .25))
    pose.pitch = previous.pitch * fade + first * .031 + last * (question ? .055 : -.067)
    pose.tilt = previous.tilt * fade + side * (question ? .063 : .035) * pulse(age, 0, min(end / 2, .42), end)
    return pose
  }
  return { say, step, reset }
}
