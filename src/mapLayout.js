import { streetNames } from './language.js'
import { openGround } from './outskirts.js'
import { presents } from './presents.js'

// Keep the first map raster and subsequent relief uploads off the software
// WebGL queue. Detached relief canvases follow the visible map's renderer.
export function mapContext(canvas, map = canvas) {
  return map.closest?.('#app.software')
    ? canvas.getContext('2d', { willReadFrequently: true })
    : canvas.getContext('2d')
}

// Coordinates are metres in the same east / south frame as the walker.
export function mapScale(scale, width) {
  const limit = width / scale
  const base = 10 ** Math.floor(Math.log10(limit))
  const metres = (limit >= 5 * base ? 5 : limit >= 2 * base ? 2 : 1) * base
  return { metres, pixels: metres * scale }
}

// The same survey lines are used for paths, road casings and labels. Keep
// their bounds between visits, but always test against the current viewport.
const bounds = new WeakMap()
export function visibleLines(left, top, right, bottom) {
  return (line, pad = 0) => {
    let box = bounds.get(line)
    if (!box) {
      let west = Infinity, north = Infinity, east = -Infinity, south = -Infinity
      for (const [x, z] of line) {
        west = Math.min(west, x)
        east = Math.max(east, x)
        north = Math.min(north, z)
        south = Math.max(south, z)
      }
      bounds.set(line, box = { west, north, east, south })
    }
    return box.east >= left - pad && box.west <= right + pad &&
      box.south >= top - pad && box.north <= bottom + pad
  }
}

export function roadIndex(roads) {
  const streets = new Map()
  const runs = []
  for (const [line, width, , name] of roads) {
    if (!name || name.startsWith('заросш') || line.length < 2) continue
    const offsets = [0]
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1]
      offsets.push(offsets[i - 1] + Math.hypot(line[i][0] - x, line[i][1] - z))
    }
    const length = offsets.at(-1)
    if (!length) continue
    function sample(d) {
      const i = offsets.findIndex(v => v >= d)
      if (i <= 0) return i === 0 ? line[0] : line.at(-1)
      const a = line[i - 1], b = line[i], t = (d - offsets[i - 1]) / (offsets[i] - offsets[i - 1])
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
    }
    // The extract extends past the playable area. Search should lead to
    // the middle of the longest reachable stretch, including through roads.
    const count = Math.ceil(length / 15)
    let start = 0
    for (let i = 0; i <= count; i++) {
      const [x, z] = sample(length * (i + .5) / count)
      if (i < count && openGround(x, z)) continue
      const span = length * (i - start) / count
      if (span > 0) {
        if (!streets.has(name)) streets.set(name, { ru: name, name: streetNames[name] || name, lines: [], length: 0 })
        const street = streets.get(name)
        if (street.lines.at(-1) !== line) street.lines.push(line)
        if (span > street.length) {
          street.length = span
          const d = length * (start + i) / (2 * count)
          const r = Math.min(44, span * .4)
          const [x1, y1] = sample(d - r), [x2, y2] = sample(d + r)
          street.pose = sample(d)
          street.angle = Math.atan2(y2 - y1, x2 - x1)
          if (x2 < x1) street.angle -= Math.sign(street.angle) * Math.PI
        }
      }
      start = i + 1
    }
    if (width >= 3) runs.push({ line, name, sample, length, width })
  }
  return { streets: [...streets.values()], runs: runs.sort((a, b) => b.width - a.width || b.length - a.length) }
}

const normalize = text => text.normalize('NFC').toLowerCase().replaceAll('ё', 'е').replace(/[^\p{L}\d]+/gu, ' ').trim()
const aliases = {
  station: 'вокзал электричка поезд train railway station tickets',
  beach: 'окунёвка ратное okunovka okunevka ratnoye песочница sandpit',
  church: 'церковь храм church',
  ruins: 'недострой foundations',
  power: 'power station',
  town: 'центр кузнечное center',
  // Players may know what they want to do or buy before they know the shop's name.
  milka: 'милка кафе музей еда cafe museum food',
  pyaterochka: 'магазин продукты супермаркет еда store supermarket grocery groceries food',
  sunshop: 'магазин игрушки игрушек мишки грузовики мороженое фейерверки ракеты бенгальские огни shop toys bears trucks ice cream fireworks rockets sparklers',
  vulkan: 'верёвка удочка ледянка мяч rope fishing rod snow slider ball',
  tsentralnaya: 'эверест продукты удочка everest groceries fishing rod',
  rink: 'каток коньки турники skating ice pull-ups',
  umka: 'умка игрушки игрушек куклы кубики мишки грузовики книги ведро мяч ледянка umka toys bears dolls trucks blocks buckets pail ball books paints pencils watercolors snow slider',
  'sweet-shop': 'цветы розы букет букеты конфеты кондитерская шарики шары roses bouquets flowers sweets candy balloons',
  'hill-playground': 'площадка карусель горка горки качели балансир песочница замок playground swings slides seesaw roundabout sandpit sandcastle',
  'gagarina-yard': 'площадка горка горки песочница замок рукоход playground slides sandpit sandcastle monkey bars',
  'club-bars': 'дк рукоход перекладины monkey bars climbing frame',
  'gagarina-bars': 'рукоход перекладины турники monkey bars pull-ups',
  molodyozhnaya: 'качели турники swing pull-ups',
  'north-yard': 'площадка гаражи горка горки качели баскетбол кольцо playground slides swings basketball hoop',
  'south-yard': 'площадка станция горка горки качели баскетбол кольцо playground slides swings basketball hoop',
  stadium: 'спортплощадка школа баскетбол кольцо турники basketball hoops pull-ups',
  hike: 'поход hiking',
}

// A map can open before the shops are built. Keep colours with the item
// they describe: a red bucket and a blue truck don't make a red truck.
const stock = { umka: [], sunshop: [], 'sweet-shop': [] }
for (const [id, gift] of Object.entries(presents)) {
  const entry = { gift, labels: gift.name.map(name => normalize(name).split(' ')) }
  const { kind } = gift
  if (kind === 'flowers' || kind === 'balloon') stock['sweet-shop'].push(entry)
  else {
    if (kind === 'bear' || kind === 'rings' || kind === 'truck') stock.sunshop.push(entry)
    if (kind !== 'truck' || id === 'truck-green' || id === 'truck-blue') stock.umka.push(entry)
  }
}
export function matchingGifts(id, query) {
  if (!Object.hasOwn(stock, id) || !query) return []
  const words = normalize(query).split(' ')
  if (!words[0]) return []
  // In «Кубик К» the single К is the letter printed on the block.
  const match = label => words.every(w => label.some(part => w.length === 1 ? part === w : part.startsWith(w)))
  return stock[id].filter(entry => entry.labels.some(match)).map(entry => entry.gift)
}

export function searchIndex(places, streets) {
  const items = [...places, ...streets].map(item => {
    const names = [item.ru, item.shortRu, item.label, item.name, ...(aliases[item.id]?.split(' ') || [])]
      .filter(Boolean).map(normalize)
    const terms = names.join(' ')
    return { item, names, terms }
  })
  return query => {
    const q = normalize(query)
    const words = q.split(' ')
    const matches = items.filter(({ item, terms }) => words.every(w => terms.includes(w)) ||
      matchingGifts(item.id, q).length)
    const rank = ({ names, terms }) => names.includes(q) ? 0 : names.some(n => n.startsWith(q)) ? 1 :
      terms.includes(' ' + q) ? 2 : 3
    return matches.sort((a, b) => rank(a) - rank(b) ||
      (q ? Number(!!b.item.lines) - Number(!!a.item.lines) : 0)).map(m => m.item)
  }
}

// Keep the whole label and its leader clear of other pins, text and controls.
// All dimensions are CSS pixels, independent of the backing canvas resolution.
export function labelSpace(width, height, blocked = []) {
  const boxes = [...blocked]
  function reserve(x, y, w, h, gap = 4) {
    const left = x - w / 2, right = x + w / 2, top = y - h / 2, bottom = y + h / 2
    if (left < 5 || right > width - 5 || top < 5 || bottom > height - 5) return false
    if (boxes.some(r => left < r.right + gap && right > r.left - gap &&
        top < r.bottom + gap && bottom > r.top - gap)) return false
    boxes.push({ left, right, top, bottom })
    return true
  }
  function pin(x, y, w, h) {
    const edge = w / 2 - 14
    const centered = Math.max(w / 2 + 8 - x, Math.min(width - w / 2 - 8 - x, 0))
    for (const shift of [centered, edge, -edge]) {
      if (Math.abs(shift) > edge) continue
      for (const side of [-1, 1]) {
        if (reserve(x + shift, y + side * (h / 2 + 5), w, h + 20, 5)) return { shift, below: side === 1 }
      }
    }
  }
  return { pin, reserve }
}
