// Stable bits in the player's save and on a shared walk. Friends can follow
// different parts of the same trail. Meeting the cat is personal.
export const trailBit = { prints: 1, thread: 2, spool: 4 }
export const wholeTrail = 7
export const validTrail = bits => Number.isInteger(bits) && bits > 0 && bits <= wholeTrail
export const canAnswerTishka = bag => bag.tishkaTrail === wholeTrail && bag.petted.has('Tishka') && !bag.knowsRecipe('signal')
