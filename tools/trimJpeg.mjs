// Take the detail out of the parts of a JPEG that nobody sees, and leave the others
// exactly as they are. The picture is not encoded again, which would cost some quality:
// the bits of the blocks that are kept are copied one by one. A block of 8 pixels that
// is not kept still has its average colour, which a distant wall may touch.
//
// `kept` is a grid of squares of `cell` pixels, as from usedPhotos.mjs.
export function trimJpeg(jpeg, { wide, cells }, cell) {
  const codes = {}, out = [jpeg.subarray(0, 2)]
  let at = 2, frame, scan, every = 0
  while (!scan) {
    const kind = jpeg[at + 1], part = jpeg.subarray(at, at + 2 + jpeg.readUInt16BE(at + 2))
    at += part.length
    // Written with a one in front, codes of any length can share a table.
    if (kind === 0xc4) for (let i = 4; i < part.length;) {
      const table = codes[part[i++]] = new Map(), counts = part.subarray(i, i += 16)
      let code = 1
      for (const count of counts) {
        code *= 2
        for (let n = 0; n < count; n++) table.set(code++, part[i++])
      }
    }
    if (kind === 0xc0) frame = part
    if (kind === 0xdd) every = part.readUInt16BE(4)
    if (kind === 0xda) scan = part
    // The notes of the camera and of the photograph's editor can go.
    if (![0xe1, 0xed, 0xfe].includes(kind)) out.push(part)
  }
  if (!frame || scan[4] !== frame[9]) throw new Error('Not a plain baseline JPEG')

  const bytes = []
  let from = 0, left = 0, to = 1, copying = true
  function write(bit) {
    to = to * 2 + bit
    if (to < 256) return
    bytes.push(to & 255)
    // The byte after this one would make it a marker.
    if (to === 511) bytes.push(0)
    to = 1
  }
  function read() {
    if (!left) {
      from = jpeg[at++]
      if (from === 255) at++
      left = 8
    }
    const bit = from >> --left & 1
    if (copying) write(bit)
    return bit
  }
  function symbol(table) {
    let code = 1
    while (!table.has(code)) if ((code = code * 2 + read()) > 1 << 17) throw new Error('Unknown code in the JPEG')
    return table.get(code)
  }
  const skip = many => { while (many--) read() }
  const fill = () => { while (to > 1) write(1) }

  const parts = Array.from({ length: frame[9] }, (_, i) => {
    const size = frame[11 + 3 * i], use = scan[6 + 2 * i], detail = codes[16 + (use & 15)]
    const [end] = [...detail].find(([, value]) => value === 0)
    return { across: size >> 4, down: size & 15, tone: codes[use >> 4], detail, end: [...end.toString(2).slice(1)].map(Number) }
  })
  const width = 8 * Math.max(...parts.map(p => p.across)), height = 8 * Math.max(...parts.map(p => p.down))
  const columns = Math.ceil(frame.readUInt16BE(7) / width), rows = Math.ceil(frame.readUInt16BE(5) / height)
  for (let i = 0; i < columns * rows; i++) {
    if (every && i && i % every === 0) {
      fill()
      left = 0
      bytes.push(jpeg[at++], jpeg[at++])
    }
    const keep = cells[Math.floor(Math.floor(i / columns) * height / cell) * wide + Math.floor(i % columns * width / cell)]
    for (const { across, down, tone, detail, end } of parts) for (let n = 0; n < across * down; n++) {
      skip(symbol(tone))
      copying = keep
      for (let k = 1; k < 64; k++) {
        const value = symbol(detail)
        if (!value) break
        k += value >> 4
        skip(value & 15)
      }
      copying = true
      if (!keep) end.forEach(write)
    }
  }
  fill()
  return Buffer.concat([...out, Buffer.from(bytes), Buffer.from([0xff, 0xd9])])
}
