import { readFileSync } from 'node:fs'
import { eastMap } from '../src/eastRidge.js'

// Use the page's map corrections without constructing the terrain in land.mjs.
// Return fresh data so tests can modify roads and buildings independently.
export function readTown() {
  const file = new URL('../public/geo/town.json', import.meta.url)
  return eastMap(JSON.parse(readFileSync(file, 'utf8')))
}
