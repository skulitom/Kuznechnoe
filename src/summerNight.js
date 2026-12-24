// The light nights of early summer. Kuznechnoe lies at 61 degrees north. In June the sun goes
// only some five degrees under the northern horizon there, so the sky never gets dark.
import { hash } from './fallenSticks.js'

export const whiteNight = s => s.season === 1 && s.timeOfDay === 'night'
export const hourOf = s => whiteNight(s) ? 'whiteNight' : s.timeOfDay ?? 'daytime'

// On some of these nights thin ice clouds eighty kilometres up still catch the sun and shine
// like silver low in the north. The date decides, so friends see the same sky.
export const nightOf = seconds => Math.floor((seconds / 3600 - 9) / 24)
export const silverClouds = night => Math.max(0, Math.min(1, 2.4 * hash(night, 7, 881) - 1.1))
