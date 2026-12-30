import { food } from './foodPlan.js'
import { wornHat } from './hats.js'
import { receiverSnapshot } from './packModel.js'
import { heldItem } from './pocket.js'

// The same layers show in the fitting room, the paper portrait and the
// rotating model. Work gloves and special footwear cover the skin and socks.
export function previewLayers(s, bag) {
  const gloves = bag.layer?.('hands'), shoes = s.shoes ?? bag.shoes ?? 'street'
  return {
    coat: !!(bag.layer?.('coat') || s.canvas), gaiters: bag.layer?.('legs'), gloves,
    bareHands: !gloves && !!(s.bareHands ?? bag.bareHands),
    pair: shoes === 'street' && (s.socks ?? bag.socks) ? 'socks' : shoes,
  }
}

// The inventory silhouette needs no animation clock, joints or item textures.
export function outfit(s, bag, slot) {
  const gear = bag.wornTools(), held = s.food || heldItem(s)
  const pose = {
    top: s.top, bottom: s.bottom, pack: bag.pack, helmet: s.helmet, hat: wornHat(s, slot),
    torch: !!(gear.light && s.flashlight), way: food(s.food)?.way, can: s.can, finds: s.finds,
  }
  return { pose, gear, held, slot, packedHelmet: s.packedHelmet, ...previewLayers(s, bag), padded: s.padded, receiver: receiverSnapshot(s, bag) }
}
