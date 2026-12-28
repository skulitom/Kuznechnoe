import { tr } from './language.js'
import { cleanWords } from './names.js'

// What friends say to each other on a walk: ready phrases for busy hands, and words of their own.
const { abs, atan2, cos, hypot, max, min, PI, sin, tan } = Math

export const phrases = new Map([
  ['come', ['Иди сюда!', 'Come here!']],
  ['wait', ['Подожди!', 'Wait for me!']],
  ['look', ['Смотри!', 'Look at that!']],
  ['help', ['Помоги!', 'Give me a hand!']],
  // What is shouted up at whoever is on the wall.
  ['cheer', ['Давай, давай!', 'You’ve got this!']],
  ['top', ['Я наверху!', 'I’m at the top!']],
  ['rope', ['Скинь верёвку!', 'Throw me a rope!']],
  ['thanks', ['Спасибо!', 'Thanks!']],
])
// A phrase travels with its key, so that everybody reads it in their own language. The words
// after it are for a page that does not know that key yet.
export const writePhrase = key => '/' + key + ' ' + tr(...phrases.get(key))
export function readWords(text) {
  const [, key, rest = ''] = /^\/([a-z]{2,9})(?: (.*))?$/.exec(text) ?? []
  return phrases.has(key) ? tr(...phrases.get(key)) : key ? rest : text
}
// Words of one's own never look like a key.
export const ownWords = text => cleanWords(cleanWords(text).replace(/^[/ ]+/, ''))

// Every page lets four things through at once and then one every second and a half. Stay below
// that, because messages that were held up on the way arrive together.
export function allowance(most = 3, every = 1600) {
  let left = most, at = -Infinity
  return now => {
    left = min(most, left + (now - at) / every)
    at = now
    if (left < 1) return false
    left--
    return true
  }
}
// Visible seconds for dialogue and chat. Allow time to look up from the
// action, then ten characters a second with a breath between sentences.
export function readingTime(words) {
  const pauses = words.match(/[.!?…]+\s/g)?.length ?? 0
  return min(16, max(5.5, 2.5 + words.length / 10 + pauses * .4))
}

// Lines no wider than `width`, as `measure` sees them.
export function wrapWords(words, width, measure) {
  const lines = []
  let line = ''
  for (const word of words.split(' ')) {
    const longer = line ? line + ' ' + word : word
    if (measure(longer) <= width) {
      line = longer
      continue
    }
    if (line) lines.push(line)
    line = word
    // One long word breaks where it has to.
    while (measure(line) > width) {
      const letters = Array.from(line)
      let n = max(1, letters.length - 1)
      while (n > 1 && measure(letters.slice(0, n).join('')) > width) n--
      lines.push(letters.slice(0, n).join(''))
      line = letters.slice(n).join('')
    }
  }
  if (line) lines.push(line)
  return lines
}

// Where somebody is, as one would say it.
const ways = {
  ahead: ['впереди', 'ahead'], behind: ['сзади', 'behind you'], left: ['слева', 'on your left'], right: ['справа', 'on your right'],
  above: ['над вами', 'above you'], below: ['под вами', 'below you'],
}
export function whereabouts(me, yaw, { x, y, z }) {
  const dx = x - me.x, dz = z - me.z, up = y - me.y
  if (abs(up) > max(1.2, .8 * hypot(dx, dz))) return up > 0 ? 'above' : 'below'
  const a = atan2(dx, -dz) + yaw, aside = atan2(sin(a), cos(a))
  return abs(aside) < PI / 4 ? 'ahead' : abs(aside) > .75 * PI ? 'behind' : aside > 0 ? 'right' : 'left'
}
export const wayName = way => tr(...ways[way])

// The spot on the screen where something is, or nothing when it is out of the picture.
export function onScreen(eye, { yaw, pitch, fov }, width, height, { x, y, z }) {
  const dx = x - eye.x, dy = y - eye.y, dz = z - eye.z, ahead = -dx * sin(yaw) - dz * cos(yaw)
  const deep = ahead * cos(pitch) - dy * sin(pitch)
  if (deep < .1) return null
  const scale = height / 2 / tan(fov * PI / 360) / deep
  const at = { x: width / 2 + scale * (dx * cos(yaw) - dz * sin(yaw)), y: height / 2 - scale * (ahead * sin(pitch) + dy * cos(pitch)) }
  return at.x > 0 && at.x < width && at.y > 0 && at.y < height ? at : null
}
