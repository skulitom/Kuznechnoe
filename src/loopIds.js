export const loopBits = Object.freeze({ echo: 1, station: 2, scales: 4, fold: 8 })
export const fullLoop = Object.values(loopBits).reduce((mask, bit) => mask | bit, 0)
