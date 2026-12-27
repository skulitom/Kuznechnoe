// Metres from the pointer, then seconds for which the spot remains visible.
export const laserRange = grade => grade === 1 ? 12 : grade === 2 ? 24 : 0
export const laserLife = grade => grade === 1 ? 8 : grade === 2 ? 14 : 0

// A dot is one invitation, even if the cat gets back to its street before
// the light fades. Keep a snapshot because the pointer advances age in place.
export function offerLasers(people, cats, marks, level) {
  for (const k of people) {
    const dot = marks.find(m => m?.who === k.id), old = k.dot
    if (!dot || !k.mine && !Number.isInteger(k.id) || ![k.x, k.z, dot.age, dot.x, dot.y, dot.z].every(Number.isFinite) ||
        dot.age < 0 || dot.age >= laserLife(dot.grade)) {
      k.dot = null
      continue
    }
    const { x, y, z, grade, age } = dot
    if (old && age >= old.age && old.x === x && old.z === z && old.y === y && old.grade === grade) {
      old.age = age
      continue
    }
    k.dot = { x, y, z, grade, age }
    // Allow a metre for the walker to move before the host sees their aim.
    if (Math.hypot(x - k.x, z - k.z) > laserRange(grade) + 1 || !(Math.abs(y - level(x, z)) <= .45)) continue
    const far = c => Math.hypot(c.x - x, c.z - z)
    const nearby = cats.filter(c => far(c) <= (grade === 1 ? 6 : 10))
    // Let a player place another dot for the same cat as it follows them.
    nearby.sort((a, b) => Number(b.playing(k)) - Number(a.playing(k)) || far(a) - far(b))
    for (const c of nearby) if (c.chase(k)) break
  }
}
