import { ruinsPoint } from './forestPlan.js'
import { readPencil } from './claimPlan.js'

// The two courses of concrete in the blind bay stand just behind v = -10.18.
// Keep the radio on the same local coordinates as its sound source.
const u = -2.2, v = -10.18
export const observerFace = 61 * Math.PI / 180
export function byBed(along, y, out = 0) {
  const [x, z] = ruinsPoint(u + along, v + out)
  return { x, y, z, face: observerFace }
}
export const bed = byBed(0, 26.437)
export const radioPosition = [1.03, .115, .235]
export const radioAt = byBed(radioPosition[0], bed.y + radioPosition[1], radioPosition[2])

// Only the first deliberate reading leaves a trace. Keep the time on the
// town clock, never a real timestamp, player name or location history.
const stairs = ['Лестница', 'Stairs'], ruins = ['Руины', 'Ruins']
const places = {
  knock: stairs, hiss: stairs, seat: ['Вокзал', 'Station'], line: ['Подстанция', 'Substation'],
  june: ['Сарай', 'Shed'], count: ruins, witness: ruins,
}

const validDay = day => Number.isInteger(day) && day >= 1 && day <= 999999
const townTime = time => typeof time === 'string' && /^(0[6-9]|1\d|2[0-3]):[0-5]\d$/.test(time)

export function readSighting(row) {
  if (!row || typeof row.id !== 'string' || !Object.hasOwn(places, row.id) ||
      !validDay(row.day) || !townTime(row.time)) return
  return Object.freeze({ id: row.id, day: row.day, time: row.time })
}

// A mark goes under the personal reply. Only one bounded strip of strokes
// is saved. The other wall uses the same points, even after the original goes.
export function readChalk(row, first) {
  if (!first || !validDay(row?.day) || row.day <= first.day) return
  const line = readPencil(row.line)
  if (!line) return
  const wiped = validDay(row.wiped) && row.wiped > row.day ? row.wiped : 0
  const strip = ['received', 'posted', 'pair', 'joined'].includes(row.strip) ? row.strip : undefined
  const signal = strip === 'joined' && readSignal(row.signal, row.day)
  return Object.freeze({ day: row.day, line: Object.freeze(line), wiped, ...(strip && { strip }), ...(signal && { signal }) })
}

// Six band keys, leftmost in the low bit. A released key leaves a beat of silence.
export const keyCount = 6, keyInterval = .33

function readSignal(row, drawn) {
  if (!validDay(row?.day) || row.day <= drawn || !townTime(row.time) ||
      !Number.isInteger(row.keys) || row.keys < 1 || row.keys >= 1 << keyCount) return
  return Object.freeze({ day: row.day, time: row.time, keys: row.keys })
}

export function setSignal(mark, watch, keys) {
  if (mark?.strip !== 'joined' || !watch || (mark.signal && mark.signal.day !== watch.day)) return
  const signal = readSignal({ day: watch.day, time: watch.time, keys }, mark.day)
  if (signal && signal.keys !== mark.signal?.keys) return Object.freeze({ ...mark, signal })
}

export function returnedSignal(s) {
  const signal = s.wallChalk?.signal
  if (signal && s.watch?.day > signal.day) return signal
}

// These are impressions of the wall drawing. They do not consume a sheet,
// advance the bin service or count as checking a date.
export function traceStrip(mark, day, action) {
  if (!mark || !validDay(day) || day <= mark.day || mark.strip === 'joined') return
  const first = action === 'reply' ? 'received' : action === 'count' ? 'posted' : undefined
  if (mark.strip === 'pair') {
    if (action === 'join') return Object.freeze({ ...mark, strip: 'joined' })
  } else if (first && mark.strip !== first) {
    return Object.freeze({ ...mark, strip: mark.strip ? 'pair' : first })
  }
}

export function copiedChalk(s) {
  const mark = s?.wallChalk
  return mark && s.watch?.day > mark.day ? mark : undefined
}

export function chalkSnow(s) {
  const wiped = copiedChalk(s)?.wiped
  return !!wiped && s.watch.day > wiped
}

export function earlierReading(s) {
  const first = s?.firstReading
  if (first && s.watch?.day > first.day) return first
}

export function witnessWords({ id, time }) {
  const [ru, en] = places[id]
  return [`${ru} ${time}./Ты читаешь./Я рядом.`, `${en} ${time}./You were reading./I was there.`]
}
