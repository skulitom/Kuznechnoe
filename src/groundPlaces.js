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
export function withPlaces(glsl, keep) {
  let text = '', at = 0
  findPlaces(glsl).forEach(({ from, to }, i) => {
    if (keep.has(i)) return
    text += glsl.slice(at, from)
    at = to
  })
  return text + glsl.slice(at)
}

// Share the tiles out among at most `most` programs, keeping the longest one short. A
// place that crosses tiles may be in several. Returns each program's places and each
// tile's program.
export function sharePlaces(places, tiles, most = 4) {
  // Rounding in the shader can put the rim of a tile just across its edge.
  const rim = .5
  const length = (keep) => [...keep].reduce((sum, i) => sum + places[i].to - places[i].from, 0)
  const groups = new Map()
  tiles.forEach(([west, east, north, south], tile) => {
    const keep = places.flatMap(({ box }, i) => (box[0] < east + rim && box[1] > west - rim && box[2] < south + rim && box[3] > north - rim ? [i] : []))
    const key = keep.join()
    if (!groups.has(key)) groups.set(key, { keep: new Set(keep), tiles: [] })
    groups.get(key).tiles.push(tile)
  })
  const list = [...groups.values()]
  // Join the two groups that make the shortest program until few enough are left.
  while (list.length > most) {
    let best
    for (let a = 0; a < list.length; a++)
      for (let b = a + 1; b < list.length; b++) {
        const keep = new Set([...list[a].keep, ...list[b].keep]), size = length(keep)
        if (!best || size < best.size) best = { a, b, keep, size }
      }
    list[best.a] = { keep: best.keep, tiles: [...list[best.a].tiles, ...list[best.b].tiles] }
    list.splice(best.b, 1)
  }
  const uses = new Array(tiles.length)
  list.forEach((group, i) => { for (const tile of group.tiles) uses[tile] = i })
  return { programs: list.map(({ keep }) => keep), uses }
}
