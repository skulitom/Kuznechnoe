import { ArrowDown, ArrowLeft, ArrowRight, Bell, Check } from 'lucide'
import { onStick } from './firePlan.js'
import { garmentArt } from './equipmentPortrait.js'
import { itemPicture, materialArt } from './craftMaterials.js'
import { gesturePicture } from './walkPictures.js'

// Show only the action already chosen by the game. The label is plain text,
// including player names. While the aim is steady, leave the DOM untouched.
export function walkPrompt(label, icon) {
  let last = {}
  return (name, symbol, { item, pose, garment, price, result, mark } = {}) => {
    if (name === last.name && symbol === last.symbol && item === last.item && pose === last.pose &&
      garment === last.garment && price === last.price && result === last.result && mark === last.mark) return
    last = { name, symbol, item, pose, garment, price, result, mark }

    const picture = garment && garmentArt(garment) || item === 'flask' && materialArt(item) ||
      item && itemPicture(item) || pose && gesturePicture(pose) || symbol && icon(symbol, 18)
    const product = result === 'skewer' ? gesturePicture('skewer') : result && itemPicture(result)
    const badge = mark && icon(mark, 15)
    label.innerHTML = (picture || '') + (badge || '') + (product ? icon(ArrowRight, 15) + product : '')
    label.append(name)
    if (price) {
      const tag = document.createElement('b')
      tag.textContent = price
      label.append(' ', tag)
    }
  }
}

export function freightPrompt({ act, what }) {
  if (act === 'print' || what === 'lever') return { pose: 'lever' }
  if (typeof what === 'string') return
  const loaded = what === 1
  return { pose: loaded ? 'freight' : 'empties', mark: act === 'ring' ? Bell : act === 'down' ? ArrowDown : loaded ? ArrowRight : ArrowLeft }
}

export function cookingPrompt(dish) {
  if (dish.missing) return { item: dish.dish }
  if (dish.ready) return { item: dish.dish, mark: Check }
  return dish.from ? { item: dish.from, result: dish.dish } : { item: dish.dish }
}

export function firePrompt({ act, id }, held) {
  // A swap can happen between two target searches. Only picture the raw
  // ingredient if it actually makes the skewer named by this offer.
  if (act === 'skewer') return onStick[held] === id ? { item: held, result: 'skewer' } : { pose: 'skewer' }
  if (act === 'bury' || act === 'dig') return { item: 'potato', pose: 'roast', mark: act === 'dig' ? Check : ArrowDown }
  if (act === 'light') return { pose: 'roast' }
  return { pose: 'sticks' }
}
