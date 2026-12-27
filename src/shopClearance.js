// Walk around an end of a shelf with the same clearance as along its face.
// A rounded fixture is its inset rectangle swept by a disc of radius 'round'.
export function nearDisplay(x, d, left, right, front, back, space = 0.27, round = 0) {
  const dx = Math.max(left + round - x, x - right + round, 0)
  const dd = Math.max(front + round - d, d - back + round, 0)
  return dx * dx + dd * dd < (space + round) ** 2
}

export function nearFitting({ left, right, front, back, round }, x, d, space = 0.27) {
  return nearDisplay(x, d, left, right, front, back, space, round)
}

// The keeper model holds both arms forwards. Include the hands where the
// customer can walk beside them, without taking extra room behind the back.
export function keeperPosts([x, d]) {
  return [[x, d, 0.52], [x - 0.22, d - 0.36, 0.42], [x + 0.22, d - 0.36, 0.42]]
}
