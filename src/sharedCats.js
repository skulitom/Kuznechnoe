// Where the host's cats have got to, for the rest of the walk: the path each
// one is on, which way it goes, how far it has come, how long it still rests,
// how far it goes before the next rest, and how often it has chosen by chance.
// Lengths are in decimetres and times in tenths of a second.
export function writeCats(cats) {
  const texts = []
  for (const cat of cats) {
    const text = cat.join(',')
    if (texts.length && texts.at(-1).length + text.length < 400) texts[texts.length - 1] += ';' + text
    else texts.push(text)
  }
  return texts
}
export function readCats(text) {
  if (text.length > 430 || !/^\d+(,\d+){6}(;\d+(,\d+){6})*$/.test(text)) return
  const cats = text.split(';').map(cat => cat.split(',').map(Number))
  if (cats.every(([i, link, way, along, rest, left, chance]) => i < 40 && link < 400 && way < 2 && along < 1e4 && rest < 600 && left < 1e4 && chance < 2 ** 31)) return cats
}
// The same choices for everybody, from how often a cat has chosen already.
export function chance(n) {
  let t = (n + 0x6d2b79f5) | 0
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 0x100000000
}
