import { food } from './foodPlan.js'
import { wornHat } from './hats.js'
import { receiverSnapshot } from './packModel.js'
import { heldItem } from './pocket.js'

// The inventory silhouette needs no animation clock, joints or item textures.
export function outfit(s, bag, slot) {
  const gear = bag.wornTools(), held = s.food || heldItem(s)
  const pose = {
    top: s.top, bottom: s.bottom, pack: bag.pack, helmet: s.helmet, hat: wornHat(s, slot),
    torch: !!(gear.light && s.flashlight), way: food(s.food)?.way, can: s.can, finds: s.finds,
  }
  return { pose, gear, held, slot, coat: bag.layer('coat'), gloves: bag.layer('hands'), gaiters: bag.layer('legs'),
    pair: bag.shoes, padded: s.padded, receiver: receiverSnapshot(s, bag) }
}
