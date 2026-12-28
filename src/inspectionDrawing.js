import { seasonContacts } from './dialPlan.js'
import { wireId } from './strandTools.js'
import { reelDrawing } from './reelPlate.js'
import { imprintDigits } from './imprintPlan.js'

const ink = '#263c3c', black = '#15272d', white = '#fffbe1', steel = '#c3c9bd'
const repeat = (values, draw) => values.map(draw).join('')
const line = (d, color = ink, width = 1.5) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"/>`
const rect = (x, y, w, h, r, color) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${color}"/>`
const circle = (r, color) => `<circle r="${r}" fill="${color}"/>`
const print = (x, y, size, label, color = ink) => `<text x="${x}" y="${y}" font-size="${size}" fill="${color}">${label}</text>`

function screw(x, y, angle, scale = 1) {
  return `<g transform="translate(${x} ${y}) scale(${scale})">
    ${circle(5.6, '#655d4b')}${circle(4.3, '#92988f')}
    <path d="M-4 1A4.2 4.2 0 0 1 3-3L0 2Z" fill="#e2e2cc"/>
    <g transform="rotate(${angle})">${line('M-3 0H3', '#454737', 1.55)}${line('M-3 1H3', white, .6)}</g>
  </g>`
}

function plate(x, y, scale, enamel, digit, symbol) {
  return `<g transform="translate(${x} ${y}) scale(${scale})">
    ${rect(-43,-19,86,40,3,'#695736')}${rect(-43,-20,86,40,3,ink)}${rect(-42,-19,84,38,2,enamel)}
    ${line('M-41 13V-17H40M-34 17H29', white, .8)}
    ${line('M-32-15H32V15H-32Z M-8-15V15', ink, .9)}
    ${screw(-37,0,47,.58)}${screw(37,0,-20,.58)}
    <g transform="translate(-20 -5)">
      ${repeat([-1,1], side => `<path fill="${ink}" transform="scale(${side} 1) rotate(45)" d="M-6-6L-3-8H5V-4H1V9H-1V-4H-6Z"/>`)}
    </g>
    ${print(-20,12,8.5,'7–20')}
    <g transform="translate(3 0)" stroke="${ink}" stroke-width="1.7" fill="none">${symbol}</g>
    ${print(22,10,28,digit,white)}${print(22,9,28,digit,'#8e3524')}
    ${line('M-30-16L-27-18M-38 10L-35 6M5-13L10-16M8 12L11 10', white, .7)}
  </g>`
}

function watch(digit) {
  return `<g>
    ${repeat([[-1,2],[1,1]], ([side,n]) => `<g transform="translate(${180 + side * 94} 180)">
      ${repeat(n === 1 ? [0] : [-31,31], y => rect(-9,y-14,18,28,4,black) + rect(-7,y-12,14,23,3,n === 1 ? '#dea53e' : '#b3b9b0') + line('M-5 ' + (y-9) + 'h10', white))}
    </g>`)}
    ${rect(84,114,192,141,21,black)}${rect(87,111,186,140,20,'#76827e')}
    ${rect(87,110,186,132,20,steel)}${rect(93,116,174,121,16,'#909e9e')}
    ${line('M89 178V132Q89 112 108 112H248M97 224V134Q97 121 111 121H252', white)}
    ${repeat([110,250], x => screw(x,136,38) + screw(x,218,-57))}
    <g transform="rotate(-10 180 180)">
      ${rect(120,30,120,300,8,black)}${rect(123,31,114,296,6,'#7e8d89')}
      ${rect(123,44,114,267,3,steel)}${rect(129,31,102,296,3,'#232f37')}
      ${rect(130,58,100,229,3,'#34404a')}${rect(130,78,100,151,2,'#3f4d56')}
      ${line('M125 53V277M235 117V304M131 34H223M138 73V140M222 219V265', '#d9efe454', 2)}
      ${repeat([84,105,126,239,260,281,302], y => rect(168,y,24,8,4,'#596267') + rect(168,y-2,24,8,4,'#13202a'))}
      ${rect(117,139,126,86,6,black)}${rect(117,136,126,82,5,'#7c8785')}
      ${rect(117,136,126,73,5,'#c8cfc7')}${rect(124,141,112,64,4,'#49595b')}
      ${line('M120 195V140H226M128 207H234V153',white,2)}
    </g>
    ${rect(129,151,102,60,6,black)}${rect(131,151,98,56,5,'#a8aca0')}
    ${line('M132 186V155H214M139 205H223',white,2)}
    ${plate(180,180,1,'#bfc3bc',digit,'<circle r="8"/><path d="M0-5V0L4 2M-6 0h.5M0 6v-.5"/>')}
  </g>`
}

function mapBack(digit) {
  const antenna = repeat([[168,38],[322,30]], ([x,y]) => {
    const d = 'M245 120L' + x + ' ' + y
    return line(d,black,6) + line(d,steel,3.5) + line(d,white,1) +
      `<g transform="translate(${x} ${y})">${circle(6.6,ink)}${circle(5,'#b64732')}${line('M-3-1L-1-3','#ffb674')}</g>`
  })
  const vents = repeat([61,236], x => repeat([0,1,2,3,4,5,6,7,8], i => {
    const y = 151 + 8 * i
    return rect(x,y + 2,63,4,2,white) + rect(x,y,63,4,2,'#493e31')
  }))
  return `${antenna}
    ${rect(222,110,46,18,8,ink)}${rect(228,104,34,21,10,steel)}
    ${line('M231 117Q231 106 245 106',white,2)}
    ${repeat([68,259], x => rect(x,308,33,31,5,black) + rect(x,309,33,24,4,'#9ca692') + line('M' + (x+4) + ' 315v14', white, 3))}
    ${rect(33,119,294,205,25,black)}${rect(36,121,288,201,23,'#669889')}
    ${rect(36,121,288,196,23,'#a89b80')}${rect(36,120,288,191,23,'#e6d8b8')}
    ${rect(44,123,272,121,16,'#f0e6cf')}
    ${line('M40 244V147Q40 124 61 124H302M106 309H300Q320 309 320 289V235',white,2)}
    ${vents}
    ${repeat([58,302], x => screw(x,139,38) + screw(x,299,-22))}
    ${rect(138,161,84,47,3,'#615540')}${rect(140,163,80,43,2,'#c9b897')}
    ${print(180,180,12,'ЗАВТРА','#433c30')}${line('M146 184H214','#675341',1)}${print(180,198,9,'№ 018463','#433c30')}
    ${rect(82,231,196,64,5,'#68593e')}${rect(84,233,192,59,3,'#d6c5a3')}
    ${line('M86 285V235H273M85 291H273',white)}
    ${rect(163,232,34,8,2,'#594b37')}
    ${line('M169 243H190M169 246H183M169 249H183M169 252H183','#a3967f',2)}
    ${line('M92 263H101M96.5 259V267M119 263H128M135 263H144M139 259V267M162 263H171','#8c7c66',1.4)}
    ${line('M45 252L56 247M46 255L53 252M272 220L302 211M279 286L305 265M124 290L143 280M148 293L164 282',white,1)}
    ${plate(226,260,.91,'#d6b878',digit,'<path d="M-8 2Q-8-7-2-7L2-9Q10-10 8-1Q9 8-3 8Q-9 10-8 2ZM-5 1Q-5-3-1-4L2-6Q6-6 5-1Q4 5-2 5Q-6 6-5 1Z" stroke-width="1.2"/><path d="M-3 3L2-4V2L0 1Z" fill="#263c3c"/>')}
  `
}

function dialBase(digit) {
  const foot = `<g>${circle(22,black)}${circle(19,'#435652')}${circle(16,'#1f3032')}
    ${line('M-17 2Q-17-15-2-17M-10 10L-6 6M12-3L8-1','#829491',1)}
    ${screw(0,0,-25,1.2)}
  </g>`
  return `${rect(45,135,150,22,4,ink)}${rect(49,137,142,14,3,steel)}
    ${line('M50 139H180',white,1.8)}
    ${rect(211,133,64,22,6,ink)}${rect(218,125,50,23,5,'#b68a4e')}
    ${rect(222,121,42,27,4,'#ece0b9')}${rect(242,121,4,17,1,'#b14a2e')}
    ${line('M226 124V140M231 124V140M236 124V140M252 124V140M257 124V140M262 124V140','#b6a789',2)}
    ${rect(22,143,316,76,14,black)}${rect(24,145,312,71,13,'#a5a089')}
    ${rect(24,145,312,67,12,'#e6d8b8')}${rect(24,145,312,44,11,'#689e8f')}
    ${rect(30,149,300,34,5,'#86b9a6')}${rect(24,184,312,7,2,ink)}
    ${line('M28 175V159Q28 148 40 148H316M31 208H323M50 193H306',white,1.6)}
    ${repeat([42,318], x => screw(x,162,37,.86) + screw(x,201,7,.86))}
    ${repeat([78,282], x => `<g transform="translate(${x} 180)">${foot}</g>`)}
    ${line('M101 173L113 164M103 174L115 165M76 209L85 206M227 179L250 163M290 210L295 208',white,1.1)}
    ${plate(180,180,.99,'#eddcb0',digit,'<path d="M-4 2H-5A4 4 0 0 1-5-6A5 5 0 0 1 4-5A3.6 3.6 0 0 1 5 2H4"/><path d="M-1-3L-4 4H0L-1 9L5 1H1L3-3Z" fill="#263c3c" stroke="none"/>')}
  `
}

function coatBack({ lined, hatchMask, seasonStitches }) {
  const copper = '#db7837'
  return `<g stroke="#503b27" stroke-width="4">
    <path fill="#b5975a" d="M133 43L80 66Q61 76 54 116L24 284L78 297L100 181L89 322Q180 334 271 322L260 181L282 297L336 284L306 116Q299 76 280 66L227 43Z"/>
    <path fill="#876536" d="M133 33Q180 39 227 33L230 59Q180 70 130 59ZM89 308Q180 319 271 308V322Q180 334 89 322Z"/>
    <path fill="#924e30" d="M42 172L83 182L73 222L34 211ZM318 172L277 182L287 222L326 211Z"/>
    ${line('M74 81Q101 88 100 181M286 81Q259 88 260 181M101 120Q180 131 259 120', '#775736', 3)}
  </g>
  <g transform="translate(180 229) scale(.52)">
    ${rect(-73,-61,146,122,6,'#665637')}
    <path d="M-61 -54H-37M37 -54H61M-61 54H61" stroke="#f2d096" stroke-dasharray="8 6" stroke-width="2"/>
    <g transform="translate(-53 -34) rotate(40)">
      <path d="M0-11Q-13 0 0 11Q13 0 0-11" fill="#f2d096"/>
      ${line('M0 -4V10','#594625',2)}
    </g>
    ${seasonContacts.map((dye, i) => {
      const x = (i - 1.5) * 16
      return rect(x-6,-58,12,8,1,lined || seasonStitches ? dye : '#f2d096') + rect(x-2.5,-55,5,2,0,'#3b301e')
    }).join('')}
    <circle r="39" fill="none" stroke="#423620" stroke-width="12"/>
    ${repeat([-1,1], sign => `<g transform="scale(${sign} ${-sign})">
      <circle cx="57" cy="18" r="6" fill="none" stroke="#c59f54" stroke-width="4"/>
      ${line('M57 18Q52 14 47 16L37 12',copper,5)}
    </g>`)}
    ${lined ? repeat([33,39,45], r => `<circle r="${r}" fill="none" stroke="${copper}" stroke-width="5"/>`) : ''}
    ${rect(-4,28,8,21,2,hatchMask & 1 ? '#8ccbdd' : '#f2d096')}
    ${rect(-4,-49,8,21,2,hatchMask & 2 ? '#e8652d' : '#f2d096')}
  </g>`
}

export function inspectionDrawing(id, subject = {}) {
  const draw = id === 'watch' ? watch : id === 'karta' ? mapBack : id === 'pogoda' ? dialBase : null
  const image = id === wireId ? reelDrawing() : id === 'coat' ? coatBack(subject) : draw?.(imprintDigits.get(id))
  if (!image) return ''
  return `<svg viewBox="0 0 360 360" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" text-anchor="middle"
    font-size="12" font-family="monospace" font-weight="700" stroke-linejoin="round" stroke-linecap="round">${image}</svg>`
}
