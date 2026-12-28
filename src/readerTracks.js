// Millimetres in the TV reader's face, with the fork starting just
// before the slot. The brass insert carries the same three tracks.
export function readerTracks(line) {
  line([77, 25, 77, 14, 63, 0, 12, 0, -1, 13, -25, 13], 3)
  line([90, 34, 90, 17, 68, -5, 3, -5, -9, -17], 3.5)
  line([31, 0, 19, 12, 9, 12], 2.5, 57)
}
