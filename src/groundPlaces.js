// The ground's shader carries the local details of every mapped place. As one program they
// took several seconds to compile, and the whole town waited for it. Each tile of ground
// now gets a program with only the places that lie on it, and these compile side by side.
//
// A place is an outer `if` whose condition limits world x and z with plain numbers, such as
//   if(rockP.x>1030. && rockP.x<1117. && rockP.z> -78. && rockP.z<20.){ ... }
// `town` comes from the texture, which runs from south to north: town.x is x and town.y is
// minus z. Any other terms joined with && are allowed.
const limit = /^\s*(?:rockP\.([xz])|town\.([xy]))\s*([<>])\s*(-?\s*[\d.]+)\s*$/

function closing(text, i) {
  const open = text[i], shut = open === '(' ? ')' : '}'
  for (let depth = 0; i < text.length; i++) {
    if (text.startsWith('//', i)) i = text.indexOf('\n', i)
    else if (text[i] === open) depth++
    else if (text[i] === shut && --depth === 0) return i
  }
  throw new Error('Unbalanced ground shader')
}

export function findPlaces(glsl) {
  const places = [], start = /\/\/[^\n]*|\bif\s*\(/g
  for (let hit; (hit = start.exec(glsl)); ) {
    if (hit[0][0] === '/') continue
    const from = hit.index, paren = start.lastIndex - 1, end = closing(glsl, paren)
    const condition = glsl.slice(paren + 1, end)
    const brace = end + 1 + glsl.slice(end + 1).search(/\S/)
    if (condition.includes('||') || glsl[brace] !== '{') continue
    const box = [-Infinity, Infinity, -Infinity, Infinity]
    for (const term of condition.split('&&')) {
      const m = limit.exec(term)
      if (!m) continue
      const flip = m[2] === 'y', upper = (m[3] === '<') !== flip
      const side = ((m[1] ?? m[2]) === 'x' ? 0 : 2) + (upper ? 1 : 0), number = Number(m[4].replace(/\s/g, '')), value = flip ? 0 - number : number
      box[side] = side % 2 ? Math.min(box[side], value) : Math.max(box[side], value)
    }
    if (!box.some(Number.isFinite)) continue
    const to = closing(glsl, brace) + 1
    if (/^\s*else\b/.test(glsl.slice(to, to + 40))) continue
    places.push({ from, to, box })
    start.lastIndex = to
  }
  return places
}

// Drop the places that `keep` leaves out. Their conditions are never true on these tiles.
export function withPlaces(glsl, keep, places = findPlaces(glsl)) {
  let text = '', at = 0
  places.forEach(({ from, to }, i) => {
    if (keep.has(i)) return
    text += glsl.slice(at, from)
    at = to
  })
  return text + glsl.slice(at)
}

// About how much work a place is for the graphics driver: the length of its text, and that of every
// function it calls each time it does, because the driver puts a copy in for each call.
export function placeWork(glsl, places) {
  const functions = new Map(), bare = glsl.replace(/\/\/[^\n]*/g, '')
  for (const { 1: name, index, 0: head } of bare.matchAll(/\b(?:float|vec[234])\s+(\w+)\s*\([^(){};]*\)\s*\{/g)) {
    const from = index + head.length - 1, text = bare.slice(from, closing(bare, from) + 1)
    functions.set(name, (functions.get(name) ?? '') + text)
  }
  const known = new Map()
  const call = name => {
    if (!known.has(name)) known.set(name, work(functions.get(name)))
    return known.get(name)
  }
  const work = text => [...text.matchAll(/\b(\w+)\s*\(/g)].reduce((sum, [, name]) => sum + (functions.has(name) ? call(name) : 0), text.replace(/\s+/g, '').length)
  return places.map(({ from, to }) => work(glsl.slice(from, to).replace(/\/\/[^\n]*/g, '')))
}

// Share the tiles out among at most `most` programs, keeping the largest one small. A
// place that crosses tiles may be in several. Returns each program's places and each
// tile's program. The driver's time grows faster than the length, so the largest one counts
// most, and the sum of them all a little.
export function sharePlaces(places, tiles, most = 4, work = places.map(({ from, to }) => to - from)) {
  // Rounding in the shader can put the rim of a tile just across its edge.
  const rim = .5
  const length = (keep) => [...keep].reduce((sum, i) => sum + work[i], 0)
  const groups = new Map()
  tiles.forEach(([west, east, north, south], tile) => {
    const keep = []
    for (let i = 0; i < places.length; i++) {
      const { box } = places[i]
      if (box[0] < east + rim && box[1] > west - rim && box[2] < south + rim && box[3] > north - rim) keep.push(i)
    }
    const key = keep.join()
    if (!groups.has(key)) groups.set(key, { keep, tiles: [] })
    groups.get(key).tiles.push(tile)
  })
  // The smallest first, each to the program where it does the least harm. Then move single ones for as long as that helps.
  const list = [...groups.values()].sort((a, b) => length(a.keep) - length(b.keep))
  const all = Array.from({ length: Math.min(most, list.length) }, () => [])
  function join(some) {
    const result = new Set()
    for (const { keep } of some) for (const place of keep) result.add(place)
    return result
  }
  const sizes = all.map(() => 0)
  function better(group, from) {
    const others = sizes.slice()
    if (from !== undefined) others[from] = length(join(all[from].filter(one => one !== group)))
    let best
    all.forEach((some, i) => {
      const next = others.slice()
      next[i] = i === from ? sizes[from] : length(join([...some, group]))
      const value = Math.max(...next) + next.reduce((sum, one) => sum + one) / 20
      if (!best || value < best.value - 1e-6 || i === from && value < best.value + 1e-6) best = { i, value, next }
    })
    if (best.i === from) return false
    if (from !== undefined) all[from].splice(all[from].indexOf(group), 1)
    all[best.i].push(group)
    sizes.splice(0, sizes.length, ...best.next)
    return true
  }
  for (const group of list) better(group)
  for (let go = 0; go < 20; go++) if (!list.filter(group => better(group, all.findIndex(some => some.includes(group)))).length) break
  const uses = new Array(tiles.length), used = all.filter(some => some.length)
  used.forEach((some, i) => { for (const { tiles } of some) for (const tile of tiles) uses[tile] = i })
  return { programs: used.map(join), uses }
}
