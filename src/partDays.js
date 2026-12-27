import { watchParts } from './watchPlan.js'

export const threadParts = [...watchParts, 'ferrit']
export const firstMorning = id => threadParts.indexOf(id) + 2
