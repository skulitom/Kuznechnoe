import { story } from './gameMode.js'
import { emptyBottles } from './glassPlan.js'

// The colour already on the ground identifies the pack. The hand, the
// spare-parts roll and the collection receipt can then agree on what it was.
const packs = {
  bottle: emptyBottles,
  can: ['rest-tushonka', 'rest-kilka', 'rest-goroshek'],
  carton: ['rest-ryazhenka', 'rest-domik', 'rest-petmol'],
  wrapper: ['rest-babaev', 'rest-vdohnov', 'rest-alenka', 'rest-vafli'],
}
export function streetPack(kind, shade, all = story()) {
  if (kind !== 'bottle' && !all) return
  const list = packs[kind]
  return list?.[Math.floor(shade * 97) % list.length]
}

// One small model per pack for the instanced view. Glass has its own outline.
export const wrapping = new Map()
for (const [kind, list] of Object.entries(packs)) {
  if (kind !== 'bottle') list.forEach((id, index) => wrapping.set(id, { kind, index }))
}
