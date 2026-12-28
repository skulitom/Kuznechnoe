import { tr } from './language.js'

// The household printer takes one sheet at a time. The original can stay
// open and change in Notepad after this page has left the rollers.
const columns = 34, rows = 17
const scrub = value => value.replace(/[\u0000-\u001f\u007f]/g, ' ')
const short = (text, max) => Array.from(scrub(text.slice(0, 2 * max))).slice(0, max).join('')

export function printPages(text) {
  const lines = []
  for (const line of text.slice(0, 60000).replace(/\r\n?/g, '\n').split('\n')) {
    const chars = Array.from(scrub(line.replace(/\t/g, '    ')))
    let start = 0
    while (chars.length - start > columns) {
      let end = start + columns
      while (end > start && chars[end] !== ' ') end--
      if (end === start) end += columns
      lines.push(chars.slice(start, end).join(''))
      start = end + (chars[end] === ' ' ? 1 : 0)
    }
    if (!start || start < chars.length) lines.push(chars.slice(start).join(''))
  }
  const pages = []
  for (let i = 0; i < lines.length; i += rows) pages.push(lines.slice(i, i + rows))
  return pages
}

export function readPrint(value) {
  if (!value || typeof value.name !== 'string' || typeof value.date !== 'string' ||
      !Number.isInteger(value.page) || value.page < 1 || value.page > 9999 ||
      !Array.isArray(value.lines) || !value.lines.length || value.lines.length > rows ||
      !value.lines.every(line => typeof line === 'string' && line.length <= 2 * columns)) return
  return Object.freeze({
    name: short(value.name, 30), date: short(value.date, 28), page: value.page,
    lines: Object.freeze(value.lines.map(line => short(line, columns))),
  })
}

// The right feed roller leaves a nick on every page that comes out here.
export function rollerMarks(top = 46, gap = 107) {
  return `<g data-roller="" fill="#534e55" stroke="none" aria-hidden="true">${[.56, .39, .48].map((opacity, i) =>
    `<g opacity="${opacity}" transform="translate(314 ${top + i * gap})">
       <path d="M1 0l3 1-2 3 1 3 5 2-3 2-4-2-2-5zM7 3l2 2-2 1z"/>
       <path opacity=".5" d="M0 14h4l-2 2H0zM-1 19h1v4h-1z"/></g>`).join('')}</g>`
}

// A player's words are text, including angle brackets. Never interpret
// their document as part of the surrounding SVG.
const escaped = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const line = (text, y, size = 14) => {
  const length = Math.min(285, Array.from(text).length * size * .61)
  return text ? `<text x="22" y="${y}" font-size="${size}" textLength="${length}" lengthAdjust="spacingAndGlyphs">${escaped(text)}</text>` : ''
}
export function printFace(sheet, preview = false) {
  const page = readPrint(sheet) ?? { name: '', date: '', page: 1, lines: [] }
  const name = tr('Распечатка', 'Printout')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 380" width="340" height="380"
    role="img" aria-label="${name}" fill="#2f343b" font-family="DejaVu Sans Mono, monospace">
    <rect width="340" height="380" rx="2" fill="#fffdf6"/>
    <g fill="#585958">${line(page.name, 25, 13)}
      <path d="M22 33h283M22 345h283" stroke="#8b8a85" stroke-width="1"/>
      ${line(page.date, 363, 12)}<text x="305" y="363" text-anchor="end" font-size="12">${page.page}</text>
    </g>
    <g xml:space="preserve">${page.lines.map((text, i) => line(text, 53 + i * 17.5)).join('')}</g>
    ${preview ? '' : rollerMarks()}</svg>`
}
