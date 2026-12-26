// Bird cherry is the white cloud at the edge of a wood in the last days of May. Of the wild bushes that
// stand alone and are 1.3 to 4.5 m high one in ten is a bird cherry, and three stand where somebody
// photographed their thicket.
// The time of the blossom follows the plant records of the region, 24 from 15 to 24 May, 31 from the
// rest of the month and 10 from early June. How many bushes it is, and which, is an estimate.
const { abs, floor, hypot } = Math
// The number of its kind ends in this. The shaders find it by that.
const mark = .3
export const thicket = [[885.2, 566.9, 2.6], [886.8, 568.3, 3], [885.9, 569.9, 2]]
const lot = (x, z) => ((x * .37 + z * .73) % 1 + 1) % 1

// `rows` has eight numbers for each bush: x, y, z, height, kind, two shades and a turn. `wild(x, z)`
// says whether bushes come up there by themselves, `ground(x, z)` how high it is.
export function birdCherries(rows, wild, ground) {
  const chosen = [], near = new Map(), key = (x, z) => floor(x) * 8192 + floor(z)
  for (let i = 0; i < rows.length; i += 8) {
    const x = rows[i], z = rows[i + 2], h = rows[i + 3], kind = rows[i + 4]
    if (lot(x, z) >= .1 || kind < 4 || kind > 7 || kind % 1 || rows[i + 6] > 1.5 || rows[i + 7] < 0) continue
    if (h < 1.3 || h > 4.5 || !wild(x, z)) continue
    chosen.push(i)
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) {
      const k = key(x + a, z + b)
      if (!near.has(k)) near.set(k, [])
      near.get(k).push(i)
    }
  }
  // Several rows on one spot are the boughs of a single bush, which stays as it was planted.
  const boughs = new Set()
  for (let j = 0; j < rows.length; j += 8) for (const i of near.get(key(rows[j], rows[j + 2])) ?? [])
    if (i !== j && hypot(rows[j] - rows[i], rows[j + 2] - rows[i + 2]) < 1) boughs.add(i)
  for (const i of chosen) if (!boughs.has(i)) rows[i + 4] += mark
  for (const [x, z, h] of thicket) rows.push(x, ground(x, z) - .1, z, h, 5 + mark, .5, .4, .5)
  return chosen.length - boughs.size + thicket.length
}

// Whether a bush is in blossom. Its kind is counted from 8 here, see placeForest() in forestPlacement.js.
export const blossomGLSL = `
  bool inBlossom(float kind,vec3 season){return season.x>.5 && kind>7.5 && kind<11.5 && abs(fract(kind)-${mark})<.1;}
`
export const isCherry = kind => abs(kind % 1 - mark) < .1
