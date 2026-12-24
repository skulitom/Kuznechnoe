import * as T from 'three'
import { lampNames, lampOn, lamps } from './flatLamps.js'

// Candles for the evenings when the power is out, one each in the kitchen, the lounge and the
// room with the cacti. Each is lit and blown out like a lamp and shared with everybody.
const { cos, sin } = Math
const wax = 0xf6efdc, brass = 0xb98a3e, china = 0xf5f1e6
export const flames = lampNames.filter(name => lamps[name].flame)
const shapes = {
  // Stuck to a saucer with its own wax.
  candleKitchen({ lathe }, x, y, d) {
    lathe(x, y, d, [[0.058, 0.014], [0.052, 0.006], [0.03, 0.002], [0, 0.002]], china, { segments: 26 })
    lathe(x, y + 0.004, d, [[0.012, 0.008], [0.021, 0.004], [0.027, 0]], wax, { segments: 18 })
    return [y + 0.008, 0.0115]
  },
  // A low brass candlestick with a ring for the finger.
  candleLounge({ lathe, tube }, x, y, d) {
    lathe(x, y, d, [[0.056, 0.015], [0.052, 0.006], [0.042, 0.003], [0, 0.004]], brass, { segments: 28 })
    lathe(x, y + 0.004, d, [[0.0145, 0.036], [0.0165, 0.034], [0.0135, 0.026], [0.0135, 0.008], [0.02, 0]], brass, { segments: 20 })
    tube(Array.from({ length: 15 }, (_, i) => { const a = i / 14 * 2 * Math.PI; return [x - 0.056 - 0.013 + 0.013 * cos(a), y + 0.016 + 0.013 * sin(a), d] }), 0.0022, brass, { segments: 6 })
    return [y + 0.03, 0.0105]
  },
  // A short end of one in a glass.
  candleCactus({ lathe }, x, y, d) {
    lathe(x, y, d, [[0.034, 0.05], [0.032, 0.02], [0.029, 0]], 0xdcebee, { glass: true, segments: 22 })
    return [y + 0.003, 0.021]
  },
}

export function candles(root, light, make) {
  const kit = make(root)
  for (const name of flames) {
    const { key: [x, , d], over, stands } = lamps[name], top = over - 0.022, [from, r] = shapes[name](kit, x, stands, d)
    kit.lathe(x, from, d, [[0, top - from - 0.002], [r * 0.7, top - from - 0.002], [r * 0.95, top - from], [r, top - from - 0.004], [r, 0]], wax, { segments: 16 })
    // Wax that ran down on the side of the draught.
    if (r < 0.02) for (const [a, long] of [[0.6, 0.05], [2.1, 0.028], [4.4, 0.038]])
      kit.tube([[x + r * cos(a), top - 0.003, d + r * sin(a)], [x + (r + 0.002) * cos(a), top - long * 0.6, d + (r + 0.002) * sin(a)], [x + (r + 0.001) * cos(a), top - long, d + (r + 0.001) * sin(a)]], [0.002, 0.0026, 0.0034], wax, { segments: 6 })
    kit.rod(x, top - 0.003, d, 0.0012, 0.012, 0, 0.0011, 0x2a2320)
  }
  kit.finish()
  const lit = {}
  // A drop of light, blue and thin at the wick.
  function burn(name) {
    const { key: [x, , d], over } = lamps[name], group = new T.Group(), flame = make(group), rows = [[0.04, 0], [0.032, 0.0021], [0.022, 0.0046], [0.012, 0.0062], [0.006, 0.0054], [0.001, 0.0022], [0, 0]]
    const { map, uv } = { map: flame.print('spark')[0], uv: [0, 0, 1, 1] }, tones = [1.25, 1.5, 1.7, 1.55, 1, 0.6, 0.5]
    flame.sheet(map, rows.map(([y, r]) => Array.from({ length: 13 }, (_, i) => { const a = i / 6 * Math.PI; return [r * cos(a), y, r * sin(a)] })), { uv, closed: true, color: new T.Color(1.15, 0.74, 0.3), shade: i => tones[i] })
    flame.finish()
    group.position.set(x, over - 0.016, -d)
    root.add(group)
    return group
  }
  return (state, time) => {
    const values = flames.map((name, i) => {
      const on = lampOn(state, name)
      if (!on) { if (lit[name]) lit[name].visible = false; return 0 }
      const flame = lit[name] ??= burn(name), t = time + i * 7.3
      flame.visible = true
      // A calm flame: it breathes slowly and now and then leans in the draught.
      const breath = 0.5 * sin(t * 2.1) + 0.3 * sin(t * 5.3 + 1.7 * sin(t * 0.7)), lean = 0.06 * sin(t * 0.9) * sin(t * 0.37 + i)
      flame.scale.set(1 - 0.03 * breath, 1 + 0.09 * breath, 1 - 0.03 * breath)
      flame.rotation.set(0.6 * lean, 0, lean)
      return 1 + 0.07 * breath
    })
    light.uniforms.flatCandles.value.set(...values)
  }
}
