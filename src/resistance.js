// Equipment changes the score. Only the total is checked against the area.
export const baseResistance = 3
export const outdoorMinimum = 3
export const sprintPenalty = 1 // m/s before fatigue sets in
export const bruiseProtection = 3 // HP absorbed by a canvas jacket per fall

const warm = { cold: 1, heat: -1 }, shade = { cold: -1, heat: 1 }
const insulating = { cold: 1, heat: 0 }
const gear = {
  pompom: warm, ushanka: warm, cap: shade, brim: shade,
  teal: warm, stripeKnit: warm, hoodieOrange: warm, puffer: { cold: 2, heat: -2 },
  jeans: insulating, trousers: shade,
  coat: warm, hands: insulating, legs: insulating, felt: insulating,
  lined: { cold: 3, heat: 2 }, balanced: { cold: 4, heat: 3 },
}

const signed = n => n > 0 ? '+' + n : '−' + -n
// Relative change when substituting a single garment in the same slot.
// Layers, weather and temporary effects stay on the character.
export function protectionChange(from, to) {
  const difference = kind => (gear[to]?.[kind] ?? 0) - (gear[from]?.[kind] ?? 0)
  return { cold: difference('cold'), heat: difference('heat') }
}

export function resistanceNote(id) {
  const { cold, heat } = gear[id]
  return [
    'Мороз ' + signed(cold) + (heat ? ' · Жара ' + signed(heat) : ''),
    'Cold ' + signed(cold) + (heat ? ' · Heat ' + signed(heat) : ''),
  ]
}

export const jacket = s => s.lined ? s.hatchMask === 3 ? 'balanced' : 'lined' : 'coat'

export function resistance(s, hat = s.hat) {
  let cold = baseResistance, heat = baseResistance
  function add(item) {
    if (!item) return
    cold += item.cold
    heat += item.heat
  }
  if (!s.helmet && hat) add(gear[hat])
  if (s.canvas) add(gear[jacket(s)])
  if (s.gloves) add(gear.hands)
  if (s.gaiters) add(gear.legs)
  if (s.shoes === 'felt') add(gear.felt)
  if (s.thermal) {
    if (s.top) add(gear[s.top])
    if (s.bottom) add(gear[s.bottom])
  }
  const season = s.season === 3 ? 'cold' : s.season === 1 ? 'heat' : null
  const t = s.thermal
  const exposure = t?.zone || (season && !s.sheltered ? season : null)
  if (!t) {
    const affected = exposure === 'cold' ? cold < outdoorMinimum : exposure === 'heat' && heat < outdoorMinimum
    return { cold, heat, exposure, affected }
  }
  // The cabinet conducts straight through ordinary fabric. The actual
  // temperature of the street outside has no effect behind the sill.
  if (t.zone) return { cold, heat, exposure, affected: !(s.canvas && s.lined), minimum: null }

  if (t.drink === 'cold') cold++
  if (t.drink === 'heat') heat++
  let minimum = 0
  if (exposure === 'cold' && !t.fire) {
    minimum = s.swimming ? 8 : s.weather === 'snow' || s.timeOfDay === 'night' || s.stuck === 'snow' ? 7 : 6
  } else if (exposure === 'heat' && !s.swimming) {
    minimum = s.timeOfDay === 'daytime' && s.weather === 'clear' ? 3 : 2
  }
  if (minimum && s.feverish > 0) minimum++
  const affected = exposure === 'cold' ? cold < minimum : exposure === 'heat' && heat < minimum
  return { cold, heat, exposure, affected, minimum }
}

export function sprintSpeed(s) {
  const load = Math.abs(s.thermal?.strain ?? 0)
  if (load >= 80) return 3.8
  if (load >= 50) return 5.5
  return resistance(s).affected ? 8 - sprintPenalty : 8
}
