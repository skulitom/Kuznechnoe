// Small glossy pictures for the computer in the study, all drawn here.
const fade = (id, a, b) => `<linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`
const page = `<path d="M7 3h13l6 6v20H7z" fill="#fff" stroke="#7a8aa0"/><path d="M20 3v6h6" fill="#d5deea" stroke="#7a8aa0"/>`
const folder = `${fade('f', '#ffe58c', '#f0b840')}<path d="M3 8q0-2 2-2h7l3 3h12q2 0 2 2v14q0 2-2 2H5q-2 0-2-2z" fill="#d99b2b"/><path d="M3 13h26v12q0 2-2 2H5q-2 0-2-2z" fill="url(#f)" stroke="#c4861d" stroke-width=".8"/>`
const round = (a, b, body) => `${fade('r', a, b)}<circle cx="16" cy="16" r="13.5" fill="url(#r)" stroke="#fff" stroke-width="2"/>${body}`
const bin = (more = '') => `${fade('b', '#f4f9f4', '#a9c3b8')}${more}<path d="M7 11h18l-2 18H9z" fill="url(#b)" fill-opacity=".92" stroke="#648577"/><path d="M12 14l1 12M16 14v12M20 14l-1 12" stroke="#7f9f91" fill="none"/><ellipse cx="16" cy="11" rx="9.4" ry="2.4" fill="none" stroke="#648577" stroke-width="1.6"/>`
const drive = `${fade('d', '#f1f3f5', '#aab4be')}<path d="M4 13l4-5h16l4 5v10H4z" fill="url(#d)" stroke="#66717c"/><path d="M4 13h24" stroke="#fff"/>`

const shapes = {
  printer: `${fade('c', '#f6f3df', '#9197a2')}<g stroke="#4d586b" stroke-linejoin="round">
    <path d="M7 15V2H24V15" fill="#fff"/><path d="M10 5H20M10 8H17" stroke="#91a1ba"/>
    <path d="M2 15l4-5h20l4 5v10H2Z" fill="url(#c)"/><path d="M2 15H30M6 20H26" stroke-width="1.5"/>
    <path d="M9 20H24L22 30H5Z" fill="white"/><path d="M10 24H20M9 27H16" stroke="#587aab"/>
    <circle cx="26" cy="17.5" r="1.3" fill="#81cd58" stroke="#458e39"/></g>`,
  // A cottage window looking out on a pine and the sun.
  logo: `<rect x="2.5" y="2.5" width="27" height="27" rx="3" fill="#8f5c2f"/><rect x="5" y="5" width="22" height="22" fill="#a3d5f5"/><circle cx="22" cy="10" r="3" fill="#ffd65c"/><path d="M5 21q6-4 11-2t11-2v10H5z" fill="#76b54a"/><path d="M10.500 8l3.500 6h-7zM10.500 11.500l5 8.500h-10z" fill="#2d6d3d"/><path d="M15 5h2v22h-2zM5 15h22v2H5z" fill="#fff"/>`,
  computer: `${fade('s', '#8cc6f5', '#2b63b8')}<rect x="4" y="4" width="24" height="19" rx="2" fill="#ece8dc" stroke="#8d8877"/><rect x="7" y="7" width="18" height="12.500" fill="url(#s)" stroke="#53606f" stroke-width=".7"/><path d="M12 23h8l2 4H10z" fill="#d6d0c0" stroke="#8d8877"/><circle cx="25" cy="21.300" r=".8" fill="#4bb04f"/>`,
  folder,
  docs: `<path d="M9 2h13v14H9z" fill="#fff" stroke="#8296b0"/><path d="M11.500 5.500h8M11.500 8h8" stroke="#7ba3d6"/>${folder}`,
  text: `${page}<path d="M10 12h13M10 15.500h13M10 19h13M10 22.500h9" stroke="#6b8fc4" stroke-width="1.300"/>`,
  picture: `<rect x="3" y="6" width="26" height="20" fill="#fff" stroke="#7a8aa0"/><rect x="5.500" y="8.500" width="21" height="15" fill="#9ccdf0"/><circle cx="21" cy="12.500" r="2" fill="#ffd65c"/><path d="M5.500 23.500v-4l6-6 5 5 3-2.500 7 5v2.500z" fill="#4d9150"/>`,
  notepad: `${fade('n', '#d9ecff', '#8fbbe8')}<rect x="6" y="5" width="20" height="24" rx="1.500" fill="url(#n)" stroke="#416b9c"/><path d="M9 12h14M9 16h14M9 20h14M9 24h9" stroke="#fff" stroke-width="1.500"/>${[9, 13, 17, 21].map(x => `<path d="M${x + 1} 3v5" stroke="#4d5a6b" stroke-width="1.800" stroke-linecap="round"/>`).join('')}`,
  paint: `<path d="M15 6c8-1 14 4 13 10-1 4-5 3-7 4s0 4-3 6C11 29 3 23 3 16 3 10 9 7 15 6z" fill="#e9c48e" stroke="#97693a"/><circle cx="10" cy="13" r="2.400" fill="#d8392c"/><circle cx="16.500" cy="10.500" r="2.400" fill="#f3c22f"/><circle cx="22.500" cy="13" r="2.400" fill="#3c8d45"/><circle cx="9" cy="19" r="2.400" fill="#2c67c9"/><path d="M29 3L17 18" stroke="#6d4526" stroke-width="2.200" stroke-linecap="round"/><path d="M18.500 15.500l1.500 1.500c-1 3-3 4-5 4 1-2 1-4 3.500-5.500z" fill="#36424f"/>`,
  mines: `<path d="M16 3v26M3 16h26M7 7l18 18M25 7L7 25" stroke="#22262b" stroke-width="2.200" stroke-linecap="round"/><circle cx="16" cy="16" r="8.500" fill="#2b3037"/><circle cx="13" cy="12.800" r="2.400" fill="#e8edf2"/>`,
  calc: `${fade('c', '#eef3fa', '#b2c2d8')}<rect x="6" y="3" width="20" height="26" rx="2" fill="url(#c)" stroke="#5f728c"/><rect x="9" y="6" width="14" height="5" fill="#cfe6b8" stroke="#6d7f5c" stroke-width=".7"/>${[14, 18.5, 23].map((y, j) => [9, 14, 19].map((x, i) => `<rect x="${x}" y="${y}" width="4" height="3" rx=".6" fill="${i === 2 ? '#d25b45' : j === 2 && i === 0 ? '#4c78bd' : '#fff'}" stroke="#7b8ba1" stroke-width=".5"/>`).join('')).join('')}`,
  // Shortcuts to the games: a crowbar, a barrel on a spark, a car from above, a palm at sunset, a beacon.
  half: `${fade('h', '#f2a23c', '#a34f12')}<rect x="2.500" y="2.500" width="27" height="27" rx="4" fill="url(#h)" stroke="#4a2508"/><path d="M8 25L21 9q2-3 5 0M8 25l-2-2" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M8 25L21 9q2-3 5 0M8 25l-2-2" fill="none" stroke="#7d2a22" stroke-width="3" stroke-linecap="round"/>`,
  half2: `${fade('i', '#33465a', '#121a24')}<rect x="2.500" y="2.500" width="27" height="27" rx="4" fill="url(#i)" stroke="#0a0f15"/><path d="M4 27l7-7M9 28l5-8M4 22l8-3" stroke="#ffb04a" stroke-width="2" stroke-linecap="round"/><rect x="14" y="6" width="11" height="14" rx="2" fill="#4d7d9a" stroke="#cfe3ee" transform="rotate(18 20 13)"/><path d="M15 10l11 3.500M13.500 15l11 3.500" stroke="#cfe3ee"/>`,
  gta2: `<rect x="2.500" y="2.500" width="27" height="27" rx="4" fill="#4b4e53" stroke="#1d1f22"/><path d="M16 3v4M16 25v4" stroke="#f3d654" stroke-width="2"/><g transform="rotate(24 16 16)"><rect x="10.500" y="6" width="11" height="20" rx="3" fill="#e2b23a" stroke="#4c3708"/><rect x="12" y="10.500" width="8" height="3.500" fill="#20303f"/><rect x="12" y="20" width="8" height="2.500" fill="#20303f"/></g>`,
  andreas: `${fade('j', '#ffb54d', '#c2406a')}<rect x="2.500" y="2.500" width="27" height="27" rx="4" fill="url(#j)" stroke="#4d1c2f"/><circle cx="21" cy="19" r="5.500" fill="#ffe9a0"/><path d="M3 24h26v3q0 2-2 2H5q-2 0-2-2z" fill="#3a2036"/><path d="M12 25q-1-8 1-14" fill="none" stroke="#2b1a26" stroke-width="2"/><path d="M13 11q-6-3-8 3M13 11q-3-6-8-4M13 11q2-6 7-4M13 11q6-2 8 4" fill="none" stroke="#2b1a26" stroke-width="2" stroke-linecap="round"/>`,
  hammer: `${fade('k', '#5b6b88', '#1d2433')}<rect x="2.500" y="2.500" width="27" height="27" rx="4" fill="url(#k)" stroke="#0e121b"/><path d="M9 27V8" stroke="#e8dfc4" stroke-width="2.200" stroke-linecap="round"/><path d="M10 7h14l-4 4.500 4 4.500H10z" fill="#3767b0" stroke="#d9e6fb"/><path d="M5 27h22" stroke="#c9a24a" stroke-width="2.500"/>`,
  bin: bin(),
  binFull: bin(`<path d="M10 11l3-7 5 2 5-1 1 6z" fill="#fff" stroke="#8296b0"/><path d="M13 9l6-3" stroke="#9fb1c7"/>`),
  disk: `${drive}<circle cx="24" cy="19" r="1.300" fill="#48b14c"/><path d="M7 19h9" stroke="#66717c" stroke-width="1.500"/>`,
  floppy: `<path d="M5 5h20l2 2v20H5z" fill="#33496b" stroke="#1d2b42"/><rect x="10" y="5" width="12" height="8" fill="#c8d0da"/><rect x="17" y="6.500" width="3" height="5" fill="#33496b"/><rect x="8.500" y="16" width="15" height="11" fill="#fff"/><path d="M11 19.500h10M11 22.500h10" stroke="#9fb1c7"/>`,
  disc: `${drive}<circle cx="16" cy="11" r="8.500" fill="#e6ecf5" stroke="#8796aa"/><path d="M16 11L9 6M16 11l7 5" stroke="#b9d8f2" stroke-width="2.500"/><circle cx="16" cy="11" r="2.200" fill="#fff" stroke="#8796aa"/>`,
  info: round('#7ab4f5', '#2459b8', `<path d="M16 14v9" stroke="#fff" stroke-width="3.400" stroke-linecap="round"/><circle cx="16" cy="9" r="2.100" fill="#fff"/>`),
  warn: `${fade('w', '#ffe777', '#f1b51c')}<path d="M16 3L30 28H2z" fill="url(#w)" stroke="#a9780a" stroke-linejoin="round"/><path d="M16 12v8" stroke="#3a2c06" stroke-width="3" stroke-linecap="round"/><circle cx="16" cy="24" r="1.700" fill="#3a2c06"/>`,
  ask: round('#7ab4f5', '#2459b8', `<path d="M12 12.500q0-4 4-4t4 3.700q0 2.300-2.200 3.400T16 19" fill="none" stroke="#fff" stroke-width="2.800" stroke-linecap="round"/><circle cx="16" cy="23.500" r="1.800" fill="#fff"/>`),
  power: `${fade('p', '#f58a68', '#c4301c')}<rect x="2.500" y="2.500" width="27" height="27" rx="5" fill="url(#p)" stroke="#fff" stroke-width="1.500"/><path d="M11 10.500a8 8 0 1 0 10 0" fill="none" stroke="#fff" stroke-width="2.800" stroke-linecap="round"/><path d="M16 7v8" stroke="#fff" stroke-width="2.800" stroke-linecap="round"/>`,
  restart: `${fade('q', '#8ed27d', '#2f8a34')}<rect x="2.500" y="2.500" width="27" height="27" rx="5" fill="url(#q)" stroke="#fff" stroke-width="1.500"/><path d="M22.500 12.500a7.600 7.600 0 1 0 1 5" fill="none" stroke="#fff" stroke-width="2.800" stroke-linecap="round"/><path d="M24.500 7.500v6h-6z" fill="#fff"/>`,
  away: `${fade('a', '#ffd877', '#dd9718')}<rect x="2.500" y="2.500" width="27" height="27" rx="5" fill="url(#a)" stroke="#fff" stroke-width="1.500"/><path d="M8 16h13M16 10.500l5.800 5.500-5.800 5.500" fill="none" stroke="#fff" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round"/>`,
  user: `${fade('u', '#a5d7f6', '#e8f3e2')}<rect width="32" height="32" fill="url(#u)"/><path d="M0 24q9-4 17-1t15-2v11H0z" fill="#75b34b"/><path d="M16 4l6 9h-3l5 7h-3l4 6H7l4-6H8l5-7h-3z" fill="#2f7040"/>`,
  sound: `<path d="M6 12h5l7-6v20l-7-6H6z" fill="#fff"/><path d="M22 11q3 5 0 10M25.500 8q5 8 0 16" fill="none" stroke="#fff" stroke-width="2.200" stroke-linecap="round"/>`,
  mute: `<path d="M6 12h5l7-6v20l-7-6H6z" fill="#fff"/><path d="M22 12l7 8M29 12l-7 8" stroke="#fff" stroke-width="2.200" stroke-linecap="round"/>`,
}
export const picture = name => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 32 32">${shapes[name]}</svg>`)

export const make = (tag, name = '', text) => {
  const node = document.createElement(tag)
  if (name) node.className = name
  if (text !== undefined) node.textContent = text
  if (tag === 'button') node.type = 'button'
  return node
}
export const image = (name, size) => Object.assign(make('img'), { src: picture(name), alt: '', width: size, height: size, draggable: false })
