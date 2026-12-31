import { writeFileSync } from 'node:fs'
import { food, foodIds } from '../src/foodPlan.js'
import { ball, things } from '../src/tossPlan.js'

// How big everything is that can lie about, taken from its model, so that the game
// need not build all the models to know what stands on what. Run it after adding or changing a thing:
//   node tools/measure_things.mjs
const paint = new Proxy({}, { get: (_, k) => /Gradient$/.test(k) ? () => ({ addColorStop() {} }) : k === 'measureText' ? () => ({ width: 40 }) : () => {}, set: () => true })
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => paint }) }
globalThis.Path2D ??= class { rect() {} ellipse() {} moveTo() {} }
const { thingModel } = await import('../src/thingView.js')

// Height, length and width in millimetres, as it lies.
export function measure(k, r = 1) {
  const { half, long, aside } = thingModel({ k, r, a: 0, s: 1 }).userData
  return [half, long, aside].map(v => Math.round(2000 * v))
}
export const kinds = [...new Set([...things, ball, ...foodIds])]
export function table() {
  const groups = new Map()
  const add = (key, id) => groups.set(key, [...groups.get(key) ?? [], id])
  for (const k of kinds) {
    const key = measure(k).join(' ')
    add(key, k)
    // A bite can change the way a loaf lies as well as how long it is.
    // Only store extra measurements when the visible shape changes.
    for (let r = 2; r <= food(k)?.portions; r++) {
      const size = measure(k, r).join(' ')
      if (size !== key) add(size, `${k}/${r}`)
    }
  }
  return groups
}
if (import.meta.main ?? process.argv[1]?.endsWith('measure_things.mjs')) {
  const lines = Array.from(table(), ([size, ids]) => `${size} ${ids.join(' ')}`)
  writeFileSync(new URL('../src/thingSizes.js', import.meta.url), `// Written by tools/measure_things.mjs. Height, length and width in millimetres.\n// A suffix gives the number of portions left when the size differs.\nexport default \`\n${lines.join('\n')}\n\`\n`)
  console.log(`${kinds.length} things, ${lines.length} sizes`)
}
