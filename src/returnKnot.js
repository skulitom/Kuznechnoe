// The yard hook and the foraging basket both came through the same
// hands. The short cut end always belongs to the pale loop. Millimetres.
export const wool = [0xc72d23, 0xffedb9]

export function returnKnot(tube, x, y, z, size, face = 1) {
  const thread = (colour, r, ...path) => tube(colour, size * r, ...path.map(
    ([u, v, w]) => [x + u * size * face, y + v * size, z + w * size * face]))
  for (const side of [-1, 1]) {
    const pale = side > 0, colour = wool[Number(pale)]
    thread(colour, 2.5,
      [side * 7, -3, -14], [side * 11, -1, -8], [side * 9, 1, -3], [0, 0, 0],
      [side * 14, 9, 1], [side * 25, 7, 3], [side * 23, 0, 4],
      [side * 9, -2, 3], [side * 2, 0, 2], [side * 9, -14, 5],
      [side * 13, pale ? -21 : -33, 9])
  }
  thread(wool[0], 2.5, [4, 2, -1], [3, 4, 3], [2, 1, 6], [0, -4, 4], [-2, -2, -1])
  thread(wool[1], 2.5, [-2, -3, -1], [-4, -4, 3], [-4, 2, 5], [-2, 4, 2], [2, 2, -1])
}
