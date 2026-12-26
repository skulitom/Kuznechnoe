import { bounds } from './outskirts.js'
import { maxPaws } from './pawPrints.js'
import { maxPrints, printLife } from './snowPlay.js'
import { sandLife } from './sandPrints.js'

// Keep tracks in the same town as the dropped things. Dates belong to
// individual contacts, so saving an unchanged trail does not renew it.
export function groundMemory(s, snow, sand, { paths, branches, now = Date.now } = {}) {
  const stamped = new WeakMap()
  function pack(play) {
    return play.prints.map(p => {
      if (!stamped.has(p) || stamped.get(p).born !== p.born)
        stamped.set(p, { born: p.born, at: Math.round(now() - 1000 * (play.time - p.born)) })
      return [Math.round(p.x * 1000), Math.round(p.z * 1000), Math.round(p.yaw * 1000), p.side, stamped.get(p).at]
    })
  }
  function read(play, rows, limit, life) {
    const time = now(), prints = []
    if (Array.isArray(rows)) for (const row of rows.slice(-limit)) {
      if (!Array.isArray(row) || row.length !== 5 || !row.every(Number.isSafeInteger)) continue
      const [a, b, turn, side, at] = row
      const x = a / 1000, z = b / 1000, age = (time - at) / 1000
      if (age < 0 || age >= life || Math.abs(side) !== 1 ||
          x < bounds.west || x > bounds.east || z < bounds.north || z > bounds.south) continue
      const print = { x, z, yaw: turn / 1000, side, born: play.time - age }
      stamped.set(print, { born: print.born, at })
      prints.push(print)
    }
    play.replacePrints(prints.sort((a, b) => a.born - b.born))
  }
  function fresh() {
    s.freshSnow = 0
    paths?.restore()
    branches?.restore()
    for (const play of [snow, sand]) {
      play.replacePrints([])
      play.paws.clear()
    }
  }
  return {
    fresh,
    keep() {
      const winter = s.season === 3, play = winter ? snow : sand
      return { powder: Math.round((s.freshSnow || 0) * 1000), broken: branches?.keep() ?? [], paths: paths?.keep() ?? [], winter, boots: pack(play), paws: pack(play.paws) }
    },
    restore(record) {
      fresh()
      if (Number.isInteger(record?.powder) && record.powder >= 0 && record.powder <= 1000)
        s.freshSnow = record.powder / 1000
      paths?.restore(record?.paths)
      branches?.restore(record?.broken)
      const winter = s.season === 3
      if (record?.winter !== winter) return
      const play = winter ? snow : sand, life = winter ? printLife : sandLife
      read(play, record.boots, maxPrints, life)
      read(play.paws, record.paws, maxPaws, life)
    },
  }
}
