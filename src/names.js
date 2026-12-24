// A name that a player chose. Letters, digits and a few signs, so that it can go into markup as it is.
export const longest = 16
export const cleanName = text => typeof text !== 'string' ? '' :
  Array.from(text.normalize('NFC').replace(/[^\p{L}\p{M}\p{N} .’-]/gu, '').replace(/\s+/g, ' ').trim()).slice(0, longest).join('').trim()
export const writeName = name => name ? JSON.stringify([name]) : '[]'
export function readName(text) {
  let list
  try {
    list = JSON.parse(text)
  } catch {}
  if (Array.isArray(list) && list.length < 2 && (!list.length || typeof list[0] === 'string')) return cleanName(list[0] ?? '')
}
// Something said. Only ever shown as text, never as markup.
export const longestWords = 120
export const cleanWords = text => typeof text !== 'string' ? '' : Array.from(text.normalize('NFC').replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, ' ').replace(/\s+/g, ' ').trim()).slice(0, longestWords).join('')
