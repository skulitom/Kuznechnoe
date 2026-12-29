// Tools for drawing pictures on a canvas sheet. They run on the page and in the
// worker that paints while the town is built.

// Mark a sheet that the workers may paint while the town is built. The tag is
// the name of the exported painter and what it needs, so that a worker can call
// it too. Such a painter must not use the page or the town's own random numbers,
// and it must not clip to a curve: Chrome leaves such an edge jagged in a
// worker. It must not work out anything while drawing that the page uses later,
// because on the page that part never runs. One that needs photographs gets them
// through awayWith. List it in paintWorker.js.
export const away = (surface, ...tag) => (width, height, draw, options) => surface(width, height, draw, { ...options, away: tag })

// The same for a painter whose arguments start with the town's photographs. The
// worker gets the files of the ones it names as soon as they are here, and opens
// them itself.
export function awayWith(surface, tag, assets, names, ...rest) {
  // In the worker itself the photographs are open already.
  const photos = { files: Object.fromEntries(names.map(name => [name, assets[name].userData?.file])) }
  if (names.some(name => !assets[name].image)) photos.pendingPhotos = true
  return away(surface, tag, photos, ...rest)
}

// A painter with the town's own random numbers can work away from the page as well. Let
// it ask for all of them in advance, with nothing to paint on, and send them along.
// Whatever is built afterwards then gets the same numbers as before.
const blank = Object.fromEntries(['arc', 'beginPath', 'clearRect', 'drawImage', 'fill', 'fillRect', 'lineTo', 'moveTo', 'restore', 'rotate', 'save', 'scale', 'stroke', 'translate'].map(name => [name, () => {}]))
export function foretell(draw, width, height, random) {
  // Some painters ask for a hundred thousand. Filling an array of numbers is much quicker than a list.
  let numbers = new Float64Array(16384), count = 0
  draw({ ...blank }, width, height, () => {
    if (count === numbers.length) {
      const more = new Float64Array(2 * count)
      more.set(numbers)
      numbers = more
    }
    return numbers[count++] = random()
  })
  return numbers.slice(0, count)
}
export const retell = numbers => {
  let i = 0
  return () => numbers[i++]
}

// A spare canvas for a painter, on the page or in a worker. Keep it in memory like the
// sheet it is stamped on. From the graphics card every stamp would have to be read
// back, thousands of them, while the town waits for the same card.
export const spare = (width, height) => {
  const canvas = typeof document === 'undefined'
    ? new OffscreenCanvas(width, height)
    : Object.assign(document.createElement('canvas'), { width, height })
  // The first call decides for all later ones.
  canvas.getContext('2d', { willReadFrequently: true })
  return canvas
}

// Pictures packed in rows on one square sheet, tallest first, with a gap so
// that neighbours never bleed into each other.
export function pack(sizes, size) {
  const crops = {}
  let x = 0, y = 0, tall = 0
  for (const [id, [w, h]] of Object.entries({ ...sizes, white: [40, 40] }).sort(([, a], [, b]) => b[1] - a[1])) {
    if (x + w > size) {
      y += tall + 2
      x = tall = 0
    }
    crops[id] = [x, y, w, h]
    x += w + 2
    tall = Math.max(tall, h)
  }
  return crops
}
// Draw each picture inside its own place on the sheet. The page may stop after
// each one and go on in the pauses of a walk.
export const paint = (surface, size, crops, draw) => surface(size, size, function* (g) {
  const t = tools(g)
  for (const [id, [x, y, w, h]] of Object.entries(crops)) {
    g.save()
    g.beginPath()
    g.rect(x, y, w, h)
    g.clip()
    g.translate(x, y)
    if (id === 'white') t.rect(0, 0, w, h, '#ffffff')
    else draw(t, id, w, h)
    g.restore()
    yield
  }
})
export function printer(parts, map, crops, size) {
  const uv = ([x, y, w, h]) => [(x + 0.5) / size, (y + 0.5) / size, (w - 1) / size, (h - 1) / size]
  const [x, y] = crops.white, bare = uv([x + 8, y + 8, 24, 24])
  const print = (id, px, py, d, w, h, nx = 0, nd = -1, color) => parts.label(map, px, py, d, w, h, nx, nd, uv(crops[id]), color)
  print.crop = id => ({ map, uv: uv(crops[id]) })
  print.plain = { map, uv: bare }
  print.glow = (pts, color) => parts.panel(map, pts, bare, color)
  return print
}

// A repeating panel behind the clothing rails at both shops.
export function slatPanel(surface) {
  return surface(64, 256, (g, w, h) => {
    const { rect } = tools(g)
    rect(0, 0, w, h, '#f6f5f0')
    for (let i = 0; i < 4; i++) {
      rect(0, i * 64, w, 5, '#9b9c99')
      rect(0, i * 64 + 5, w, 3, '#d4d4cf')
      rect(0, i * 64 + 61, w, 3, '#ffffff')
    }
  })
}

export const tools = g => {
  const rect = (x, y, w, h, color) => { g.fillStyle = color; g.fillRect(x, y, w, h) }
  const disc = (x, y, rx, color, ry = rx, turn = 0) => {
    g.fillStyle = color
    g.beginPath()
    g.ellipse(x, y, rx, ry, turn, 0, 2 * Math.PI)
    g.fill()
  }
  const line = (color, weight, ...points) => {
    g.strokeStyle = color
    g.lineWidth = weight
    g.lineCap = g.lineJoin = 'round'
    g.beginPath()
    for (const p of points) g.lineTo(...p)
    g.stroke()
  }
  const shape = (color, ...points) => {
    g.fillStyle = color
    g.beginPath()
    for (const p of points) g.lineTo(...p)
    g.fill()
  }
  const text = (words, x, y, font, color, width, align = 'center') => {
    g.font = font
    g.fillStyle = color
    g.textAlign = align
    g.textBaseline = 'middle'
    g.fillText(words, x, y, width)
  }
  return { g, rect, disc, line, shape, text }
}
