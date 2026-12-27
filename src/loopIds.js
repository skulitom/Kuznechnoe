export const loopBits = Object.freeze({ echo: 1, station: 2, scales: 4, fold: 8 })
export const fullLoop = Object.values(loopBits).reduce((mask, bit) => mask | bit, 0)
export const registeredSplit = 10
export const loopSites = Object.keys(loopBits).filter(id => id !== 'echo')
export const loopNoteIds = [...Object.keys(loopBits), 'complete'].map(id => 'carbon-' + id)
export const comparisonId = site => 'compare-' + site
