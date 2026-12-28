const keys = [2, 5, 8]
const bands = ['moon', 'pine', 'fish']
// Coordinates survive reordering the list of openings.
export const binKey = ({ x, z }) => Math.round(x * 100) + ',' + Math.round(z * 100)
export const validBin = value => typeof value === 'string' && /^-?\d{1,8},-?\d{1,8}$/.test(value)
export const channels = Object.freeze(keys)
export const marks = Object.freeze(bands)
export const channelFor = mark => keys[bands.indexOf(mark)]

// Addressing is personal, including on a shared train or at a shared lever.
// A folded or collected check is evidence of a delivery on older saves.
export const hasReturnAddress = bag => !!(bag.hasToken || bag.linked ||
  ['pending', 'return', 'sent'].includes(bag.claimStage))

export function readClaim(data, collected) {
  if (collected || data?.stage === 'sent')
    return { stage: 'sent', ...(bands.includes(data?.mark) && { mark: data.mark }) }
  if (data?.stage === 'return' && bands.includes(data.mark)) return { stage: 'return', mark: data.mark }
  if (validBin(data?.source) && bands.includes(data.mark)) {
    const { source, mark } = data
    return { source, mark, stage: ['copy', 'tuned'].includes(data.stage) ? data.stage : 'posted' }
  }
  return { stage: data?.stage === 'slip' ? 'slip' : '' }
}

export function nextClaim(claim, action, value) {
  if (action === 'read' && !claim.stage) return { stage: 'slip' }
  if (bands.includes(action) && validBin(value) && (!claim.stage || claim.stage === 'slip'))
    return { stage: 'posted', source: value, mark: action }
  if (action === 'copy' && claim.stage === 'posted' && validBin(value) && claim.source !== value)
    return { ...claim, stage: 'copy' }
  if (action === 'tune' && claim.stage === 'copy' && bands.includes(claim.mark) && value === channelFor(claim.mark))
    return { ...claim, stage: 'tuned' }
  if (action === 'feed' && claim.stage === 'tuned')
    return { stage: 'return', mark: claim.mark }
}

// The label is local to one save. A point is packed as y * 256 + x,
// with -1 lifting the pencil. Never accept path data or text from storage.
export const pencilLimit = 256
export function readPencil(line) {
  if (!Array.isArray(line) || !line.length || line.length > pencilLimit || line[0] === -1 || line.at(-1) === -1) return
  for (let i = 0; i < line.length; i++) {
    const n = line[i]
    if (!Number.isInteger(n) || n < -1 || n >= 256 * 64 || n === -1 && line[i - 1] === -1) return
  }
  return line.slice()
}
