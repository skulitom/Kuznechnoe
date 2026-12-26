import { dialId } from './dialPlan.js'
import { mapperId } from './mapperPlan.js'

export const imprintDigits = new Map([['watch', '6'], [mapperId, '2'], [dialId, '8']])
export const punchOrder = [mapperId, dialId, 'watch']
export const completeSet = tracings => punchOrder.every(id => tracings?.includes(id))
export const matchingPunch = digits => punchOrder.map(id => imprintDigits.get(id)).join('') === digits
