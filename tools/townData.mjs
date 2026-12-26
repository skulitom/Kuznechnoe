import { readFileSync } from 'node:fs'
import { eastMap } from '../src/eastRidge.js'

// Use the page's map corrections without constructing the terrain in land.mjs.
// Return fresh data so tests can modify roads and buildings independently.
export function readTown() {
  const file = new URL('../public/geo/town.json', import.meta.url)
  return eastMap(JSON.parse(readFileSync(file, 'utf8')))
}

// Each caller can grade the terrain without changing another test's samples.
export function readHeights() {
  const raw = readFileSync(new URL('../public/geo/height.bin', import.meta.url))
  return new Int16Array(raw.buffer, raw.byteOffset, raw.byteLength / Int16Array.BYTES_PER_ELEMENT)
}
