const keys = [2, 5, 8]
const bands = ['moon', 'pine', 'fish']
// Coordinates survive reordering the list of openings.
export const binKey = ({ x, z }) => Math.round(x * 100) + ',' + Math.round(z * 100)
const validBin = value => typeof value === 'string' && /^-?\d{1,8},-?\d{1,8}$/.test(value)
export const channels = Object.freeze(keys)
export const marks = Object.freeze(bands)
export const channelFor = mark => keys[bands.indexOf(mark)]

export function readClaim(data, collected) {
  if (collected || data?.stage === 'sent')
    return { stage: 'sent', ...(bands.includes(data?.mark) && { mark: data.mark }) }
  if (data?.stage === 'return' && bands.includes(data.mark)) return { stage: 'return', mark: data.mark }
  if (validBin(data?.source) && bands.includes(data.mark)) {
    const { source, mark } = data
    return { source, mark, stage: data.stage === 'copy' ? 'copy' : 'posted' }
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
    return { stage: 'return', mark: claim.mark }
}
