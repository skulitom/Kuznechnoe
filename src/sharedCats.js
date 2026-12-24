// Where the host's cats have got to, for the rest of the walk: the path each
// one is on, which way it goes, how far it has come, how long it still rests,
// how far it goes before the next rest, how often it has chosen by chance,
// what it is doing, and its latest word. The word is ten times a counter plus
// its kind. A cat off its path adds the place where it is. What it is doing has
// room for more than there is now, for friends whose page is newer than this one.
// Lengths are in decimetres and times in tenths of a second. Places are counted
// from 5 km to the northwest, so that they are never negative.
export const offPath = 50000
export function writeCats(cats) {
  const texts = []
  for (const cat of cats) {
    const text = cat.join(',')
    if (texts.length && texts.at(-1).length + text.length < 400) texts[texts.length - 1] += ';' + text
    else texts.push(text)
  }
  return texts
}
const most = [40, 400, 2, 1e4, 1500, 1e4, 2 ** 31, 16, 1000, 1e5, 1e5]
export function readCats(text) {
  // Somebody with an older page open sends only the first seven.
  if (text.length > 430 || !/^\d+(,\d+){6}((,\d+){2}){0,2}(;\d+(,\d+){6}((,\d+){2}){0,2})*$/.test(text)) return
  const cats = text.split(';').map(cat => cat.split(',').map(Number))
  if (cats.every(cat => cat.every((v, i) => v < most[i]))) return cats
}
// The same choices for everybody, from how often a cat has chosen already.
export function chance(n) {
  let t = (n + 0x6d2b79f5) | 0
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 0x100000000
}
