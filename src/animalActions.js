import { PawPrint } from 'lucide'
import { creatures, likesOf } from './animalPlan.js'
import { food } from './foodPlan.js'
import { tr } from './language.js'
import { choices } from './offers.js'

// The animal determines which snacks are acceptable. Keep petting first
// unless the player deliberately put a treat in their hand.
export function animalOffer(target, meals, canPet) {
  const { kind, what } = target
  const likes = kind === 'cat' ? undefined : likesOf(what.kind)
  const snacks = meals.snacks(likes)
  const list = snacks.map(id => ({ ...target, id, intent: id, subject: what }))
  if (canPet) {
    const pet = { ...target, intent: 'pet', subject: what }
    list.splice(meals.treat(likes) ? 1 : 0, 0, pet)
  }
  return choices(list)
}

// Only the street cats can follow a projected dot. Taking out the pointer
// doesn't mark a spot, pet anyone or award a discovery.
export function catOffer(target, meals, s, bag, cats) {
  const subject = target.what
  if (s.laserOn) return { ...target, subject, intent: 'stowLaser' }
  const pet = animalOffer(target, meals, true)
  if (s.weather !== 'thunderstorm' && bag.craftGrade('laser') && cats.roaming.includes(subject)) {
    pet.more = [...(pet.more ?? []), { ...target, subject, intent: 'laser' }]
  }
  return pet
}

export function animalLabel({ kind, what, id, intent }) {
  if (intent === 'laser' || intent === 'stowLaser')
    return [intent === 'laser' ? tr('Достать лазерную указку', 'Take out laser pointer') :
      tr('Убрать лазерную указку', 'Stow laser pointer'), PawPrint, { pose: 'laser' }]
  const { ru, en } = kind === 'cat' ? { ru: what.ru, en: what.name } : creatures[what.kind]
  if (!id) return [tr('Погладить ' + ru, 'Pet ' + en), PawPrint, { pose: 'pet' }]
  return [tr('Угостить ' + ru, 'Feed ' + en) + ' · ' + tr(...food(id).name), PawPrint, { item: id }]
}
