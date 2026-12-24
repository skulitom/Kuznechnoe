// The bark of the trees as plain numbers, so that a worker can work it out while the town is
// built. Red stores longitudinal fissures, green the lenticels and areas of peeling white
// bark. The marks wrap across both seams of the trunk.
export function barkMarks() {
  const w = 512,
    h = 1024,
    data = new Uint8Array(w * h * 4)
  let seed = 4921
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let i = 0; i < data.length; i += 4) {
    data[i] = 130 + rand() * 50
    data[i + 1] = 221 + rand() * 32
  }
  function mark(channel, x, y, length, width, value) {
    let offset = 0
    for (let j = 0; j < length; j++) {
      offset = offset * 0.94 + rand() * 2 - 1
      const r = width * (0.4 + 0.6 * Math.sin((j / length) * Math.PI)) * (0.57 + rand() * 0.75)
      for (let k = -Math.ceil(r); k < r; k++) {
        const u = (x + (channel ? j : k + offset)) & (w - 1)
        const v = (y + (channel ? k + offset : j)) & (h - 1)
        const idx = (v * w + u) * 4 + channel
        data[idx] += (value - data[idx]) * 0.82
      }
    }
  }
  for (let i = 0; i < 3800; i++) {
    const x = rand() * w,
      y = rand() * h
    const len = 10 + rand() ** 2 * 85
    mark(0, x, y, len, 1 + rand() * 8, 70 + rand() * 166)
    mark(0, x - 3, y, len, 1.14, rand() * 67)
  }
  for (let i = 0; i < 780; i++) {
    const x = rand() * w,
      y = rand() * h
    const len = 3 + rand() ** 3 * 60
    mark(1, x, y, len, 1 + rand() ** 5 * 6, rand() * 180)
    if (i % 15 === 0)
      for (let j = 0; j < 19; j++) {
        mark(1, x + rand() * 24, y + rand() * 29, rand() * 41, 1 + rand() * 5, rand() * 84)
      }
  }
  return { data, width: w, height: h }
}
