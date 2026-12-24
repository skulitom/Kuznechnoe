// A view across the stepped granite faces from the haul road.
export function quarryScene() {
  const pines = (x, count, height) => Array.from({ length: count }, (_, i) =>
    `<use href="#pitPine" transform="translate(${x + i * 5} ${49 + Math.sin(i * .43) * 3}) scale(${height * (.65 + .3 * Math.cos(i * 13.7))})"/>`,
  ).join('')
  return `<svg class="quarryScene" aria-hidden="true" viewBox="0 0 300 145">
    <defs>
      <linearGradient id="pitSky" x2="0" y2="1">
        <stop stop-color="#cb7864"/><stop offset=".47" stop-color="#ffcb80"/>
      </linearGradient>
      <path id="pitPine" d="M0-22l-4 11 2-1-4 8 2-1-3 6H7L4-5l2 1-4-8 2 1Z"/>
    </defs>
    <path fill="url(#pitSky)" d="M0 0h300v145H0z"/>
    <circle cx="215" cy="33" r="24" fill="#ffe5a1" opacity=".28"/>
    <circle cx="215" cy="33" r="17" fill="#fff1bd"/>
    <path fill="#ffe9bb" opacity=".55" d="M36 19h84l-30 2H40zm104 9h53l-12 2h-35zm85-11h56l-41 2z"/>
    <path fill="#a96258" d="M0 33l43-5 77 17 44-10 38 7 51-13 47 14v31H0z"/>
    <g fill="#664453">${pines(0,61,.71)}</g>
    <path fill="#b57962" d="M0 39l72 5 38 10 71-6 45-4 74 6v95H0z"/>
    <path fill="#684c55" d="M0 44l59 2 47 11 65-5-9 12-52 6-48-9-62-1zm300 4-78-2-42 9 9 10 51-6 60 7z"/>
    <path fill="#eaaf7b" d="M0 65l62-3 47 10 41-3 76-8 74 7v5l-77-9-69 8-47 3-51-10-56 3z"/>
    <path fill="#484155" d="M0 69l42-3 72 10 65-6 71-1 50 12v19H0z"/>
    <path fill="#bd856c" d="M0 79l104 11 55-6 103-9 38 8v22H0z"/>
    <path fill="#376678" d="M70 98l147-12 54 6-15 10-142 16z"/>
    <path stroke="#ffcd86" d="M186 93h36m-50 4h29m-10 3h17"/>
    <path fill="#303446" d="M0 44l48 10 18 25 52 10 13 19 74-5 28-17 67-18v77H0z"/>
    <path fill="#d59768" d="M0 99l49 5 86 12 77-1 51-21 37-7v5l-28 7-58 24-91 3L0 114z"/>
    <g fill="#162b37"><use href="#pitPine" transform="translate(7 99) scale(4)"/>
      <use href="#pitPine" transform="translate(30 105) scale(2.65)"/>
      <use href="#pitPine" transform="translate(295 106) scale(3.3)"/>
      <path d="M0 102l69 14 34 14 104-4 93-30v49H0z"/>
    </g>
    <g transform="translate(89 93) rotate(7)">
      <path fill="#ffb534" d="M0 1h36l-3 5H22l-3 7H5zm25 6h9l5 9H6v-3h18z"/>
      <path fill="#c06538" d="M4 4h16l-3 6H8z"/><path fill="#253745" d="M27 8h6l2 4h-8z"/>
      <g fill="#162331" stroke="#573e35" stroke-width="1.6"><circle cx="11" cy="17" r="5"/><circle cx="31" cy="17" r="5"/></g>
    </g>
  </svg>`
}

// Lake palettes, including the secret night sky.
export function lakeWallpaper(theme) {
  const [top, horizon, glow, ridge, bank, water, ink] = {
    signal: ['#080e31', '#407d91', '#6fffea', '#386089', '#153358', '#183957', '#070e25'],
    default: ['#216589', '#96d6da', '#ffe69e', '#5899ac', '#216374', '#4caeba', '#062d39'],
    lagoon: ['#123a69', '#4ce3bc', '#ddfff7', '#3185a0', '#104065', '#269690', '#061e38'],
    ember: ['#8a4155', '#ffb670', '#fff3ba', '#ca6860', '#85405c', '#d87a62', '#321f3a'],
    lilac: ['#402973', '#f1a5cf', '#fff2df', '#a36fa8', '#584275', '#9365a8', '#241e44'],
  }[theme || 'default']
  const line = (count, start, width, y, height, seed) =>
    Array.from({ length: count }, (_, i) => {
      const scale = height * (0.68 + 0.32 * Math.sin(i * 31.1 + seed))
      return `<use href="#fir" transform="translate(${start + (i * width) / count} ${y}) scale(${scale})"/>`
    }).join('')
  return `<svg class="lake" aria-hidden="true" style="--sky:${top};--horizon:${horizon};--glow:${glow}" viewBox="0 0 360 345" preserveAspectRatio="none">
    <defs>
      <linearGradient id="near" x2="0" y2="1">
        <stop stop-color="${bank}"/><stop offset="1" stop-color="${ink}"/>
      </linearGradient>
      <linearGradient id="water" x2="0" y2="1">
        <stop stop-color="${horizon}"/><stop offset=".46" stop-color="${water}"/><stop offset="1" stop-color="${ink}"/>
      </linearGradient>
      <path id="pine" d="M0-68l-4 14 2-2-4 9 3-2-7 13 5-2-8 11 7-2-11 15 9-3L-20-4l17-3v8h5v-8l16 3-10-13 7 3-9-15 6 2-8-12 5 3-6-13 3 2-5-10 2 2Z"/>
      <path id="fir" d="M0 -84L-5 -63 -2 -65 -10 -49 -6 -50 -14 -33 -9 -35 -17 -17 -12 -19 -21 -3 -2 -8 -2 0 2 0 2 -8 22 -3 11 -20 16 -18 8 -36 13 -33 5 -52 10 -49 2 -65 5 -63Z"/>
    </defs>
    <g fill="url(#near)" opacity=".63"><use href="#pine" transform="translate(32 207) scale(1.26)"/>
      <use href="#pine" transform="translate(70 210) scale(.94)"/>
      <use href="#pine" transform="translate(325 200) scale(1.18)"/></g>
    <path fill="#fff" opacity=".26" d="M82 176q12-5 34-4t30 1l50 3zm169-24 39-4q20-11 44-3l26-4v11zM0 143l70 3 25 3H0z"/>
    ${theme === 'signal' ? `<g fill="#affffa">
      ${Array.from({length: 55}, (_, i) => `<circle cx="${i * 113 % 359}" cy="${i * 67 % 128}" r="${0.4 + i % 4 * 0.23}"/>`).join('')}
      <path opacity=".25" d="M140 216l30-69h20l30 69z"/>
      <path d="M147 143q31-32 66 0l-16 9h-34z" fill="#091734"/>
      <ellipse cx="180" cy="145" rx="31" ry="2.3"/>
    </g>` : `<g stroke="${bank}" fill="none" stroke-width="1.9" stroke-linecap="round">
      <path d="M165 144q6 0 9 5 2-6 8-7m-39 11q5 0 7 3 2-4 6-4m27-17q5-1 7 2 1-4 6-5"/>
    </g>`}
    <path fill="${ridge}" d="M0 152Q55 168 80 181T178 193Q205 190 247 177T310 169L360 151V215H0Z"/>
    <g fill="${bank}">${line(85, 0, 368, 208, 0.25, 3)}
      <path d="M0 172Q56 173 95 189T235 204L360 182V217H0Z"/>
    </g>
    <path fill="url(#water)" d="M0 209H360V345H0Z"/>
    <g fill="${glow}">${Array.from({ length: 21 }, (_, i) => {
      const w = 5 + (1 + Math.sin(i * 5.3)) * (29 - i)
      return `<rect x="${250 - w / 2 + Math.sin(i * 2.4) * 13}" y="${209 + i * 3.9}" width="${w}" height="1.8" rx="1" opacity="${1 - i / 23}"/>`
    }).join('')}</g>
    <path stroke="white" stroke-width="1.1" opacity=".45" d="M66 234h75m31-16h30m-55 28h37m68 16h49m-155 12h68m65-53h70"/>
    <g fill="${ink}">
      <path d="M0 212q48-14 94 0l45 8H0zm360-14-47 21-45 9h92z"/>
      ${line(17, -4, 95, 216, 0.85, 1)}${line(10, 301, 70, 219, 0.72, 6)}
      <path d="M78 214v-14l11-11h18l14 13h-5v13z"/>
      <path d="m76 201 13-12h19l12 12h-18l-13-9-10 10" fill="${glow}"/>
      <path d="M86 202h5v8h-5zm16 1h8v5h-8z" fill="#ffd78d"/>
      <path opacity=".33" d="M0 220h126l-26 4 19 2-88 6zM360 228h-76l76 10z"/>
      <path d="M0 229q35 16 66 22l38 14-25 2 68 6-31 4 70 6 42-4-28-3 94-13-46-2 55-11 57-17v114H0Z"/>
      ${line(9, -10, 76, 283, 1.39, 3)}${line(7, 309, 72, 279, 1.68, 4)}
      <use href="#pine" transform="translate(36 278) scale(2.12)"/>
      <use href="#pine" transform="translate(342 278) scale(2.36)"/>
    </g>
  </svg>`
}

export function graniteScene(found) {
  const trees = Array.from({ length: 43 }, (_, i) =>
    `<use href="#spruce" transform="translate(${i * 8} 117) scale(${0.27 + (i * 17 % 31) * 0.01})"/>`
  ).join('')
  return `<svg class="graniteScene" aria-hidden="true" viewBox="0 0 336 158">
    <defs>
      <linearGradient id="twilight" x2="0" y2="1">
        <stop stop-color="#201c47"/><stop offset=".7" stop-color="${found ? '#65dbcf' : '#e1afae'}"/>
      </linearGradient>
      <radialGradient id="aura">
        <stop stop-color="#51f8ff" stop-opacity=".68"/><stop offset="1" stop-color="#43d7ff" stop-opacity="0"/>
      </radialGradient>
      <path id="ridgeLight" d="M-61 0l9-18 20-12 29-5 31 4 25 12 9 18-12 8-94 1Z M-54-5l18-6 42 3 27-5 23 8"/>
      <path id="spruce" d="M0-97l-8 29 5-3-11 23 9-3-15 25 12-4-17 26 22-4v10h6V-8l22 4-17-27 12 5L5-52l9 4-11-23 5 3Z"/>
    </defs>
    <path fill="url(#twilight)" d="M0 0h336v158H0z"/>
    <circle fill="#fff0c6" cx="236" cy="44" r="19"/>
    <path fill="#fff4cf" d="M102 16l1 5 4 1-4 1-1 5-1-5-4-1 4-1zm109 12 1 3 3 1-3 1-1 3-1-3-3-1 3-1z"/>
    <path fill="#574c82" d="M0 59l70 10 70 31 62-12 104-23 30 13v56H0z"/>
    <g fill="#30345d">${trees}<path d="M0 108l133 5 203-9v54H0z"/></g>
    <g fill="#16263e">
      <use href="#spruce" transform="translate(42 132) scale(1.21)"/><use href="#spruce" x="73" y="127"/>
      <use href="#spruce" transform="translate(275 127) scale(1.12)"/><use href="#spruce" x="301" y="119"/>
      <path d="M0 110l175 20 161-24v52H0Z"/>
    </g>
    <g transform="translate(168 128) scale(1.38 1)">
      ${found ? '<ellipse cy="-15" rx="89" ry="55" fill="url(#aura)"/>' : ''}
      <path fill="#25293e" d="M-61 0l9-18 20-12 29-5 31 4 25 12 9 18-12 8-94 1z"/>
      <path fill="#777393" d="M-57-6l6-11 19-12 29-5 31 4 24 12 8 14-29-13-20 2-24-10-19 1Z"/>
      <path fill="#444466" d="M-58-3l25-20 17 1-11 6-6 11-15 1zm42-8 13-8 22 5 14-1 23 11-17-3-15 4z"/>
      ${found ? `<g stroke="#7ffaff" fill="none" stroke-linejoin="round">
        <use href="#ridgeLight" stroke-width="8" opacity=".16"/>
        <use href="#ridgeLight" stroke-width="3.5" opacity=".48"/>
        <use href="#ridgeLight" stroke="#c6ffff" stroke-width="1.25"/>
      </g>` : ''}
      <g transform="translate(-35 -4)" fill="none" stroke="${found ? '#aafaff' : '#47475f'}">
        <circle r="4"/><path d="M0-2.5V0l2 1.2M0 0l-2 1.2"/>
      </g>
    </g>
    <g fill="#0a172b"><path d="M0 114l135 22 80-2 121-15v39H0z"/>
      <use href="#spruce" transform="translate(4 146) scale(1.6)"/>
      <use href="#spruce" transform="translate(333 142) scale(1.47)"/>
    </g>
    <path fill="#384263" d="M157 136l22 1-10 5 33 16h-47l5-6-15-10z"/>
  </svg>`
}

export function catPortrait(coat) {
  const [fur, patch] = {
    ginger: ['#ffa548', '#c6602a'],
    calico: ['#fff3db', '#454453'],
    smoke: ['#9bafc1', '#546779'],
    brown: ['#bb805a', '#74442d'],
    black: ['#292833', '#1c1c26'],
    tuxedo: ['#44404d', '#272434'],
    silver: ['#e4e4ea', '#727b94'],
    tortie: ['#483237', '#e58840'],
    midnight: ['#444c66', '#232432'],
    snow: ['#fffbf2', '#ece4db'],
    biscuit: ['#e8bc89', '#b97250'],
    slate: ['#8299b0', '#393b50'],
    seal: ['#e9d9c3', '#49383b'],
    honey: ['#ffcd66', '#d76e28'],
    magpie: ['#fff6e6', '#262433'],
    cream: ['#f8e3c2', '#dcae78'],
    apricot: ['#f8c794', '#e08a50'],
    ash: ['#cbc6c0', '#8b837f'],
    soot: ['#56555f', '#2d2c33'],
    patches: ['#f7f0e4', '#8793a3'],
    brick: ['#b5583c', '#702f22'],
    chocolate: ['#70492f', '#40281c'],
    lynx: ['#cfb389', '#5b4531'],
    ember: ['#443a3f', '#c4532a'],
    unknown: ['#546c7b', '#506371'],
  }[coat]
  const eyes = ['tuxedo', 'black', 'midnight', 'tortie', 'soot', 'chocolate', 'ember'].includes(coat) ? '#ffe78f'
    : coat === 'seal' || coat === 'snow' ? '#549be4' : '#251d24'
  const mask = {
    calico: '<path fill="#f4a542" d="M9 26Q14 10 33 11q-1 11-24 15Z"/><path fill="#454453" d="M54 19Q31 4 39 23t15-4"/>',
    tortie: '<path fill="#e58840" d="M7 32Q7 15 22 12L33 11Q22 24 25 22T11 36ZM42 15q12 1 9 9t-9-9"/>',
    magpie: '<path fill="#262433" d="M12 17Q32 4 54 19Q64 37 47 39T36 22L26 20Z"/>',
    patches: '<path fill="#f0b483" d="M9 26Q14 10 33 11q-1 11-24 15Z"/><path fill="#8793a3" d="M54 19Q31 4 39 23t15-4"/>',
    lynx: '<path d="M8 3 5-1 10 5M57 3l3-4-5 6" stroke="#5b4531" stroke-width="2.4" fill="none"/><g fill="#5b4531"><circle cx="24" cy="17" r="1.8"/><circle cx="32" cy="15" r="2"/><circle cx="40" cy="17" r="1.8"/><circle cx="28" cy="21" r="1.5"/><circle cx="36" cy="21" r="1.5"/><circle cx="12" cy="30" r="1.7"/><circle cx="52" cy="30" r="1.7"/></g>',
    seal: '<ellipse cx="32" cy="31" rx="19" ry="16" fill="#49383b"/>',
  }
  return `<svg width="52" height="46" viewBox="0 0 64 56" aria-hidden="true">
    <path d="M7 29Q3 2 8 3q7 0 15 9a42 42 0 0 1 18 0Q54 1 57 3t0 26C68 60-4 60 7 29Z" fill="${fur}"/>
    ${
      coat === 'unknown'
        ? '<text x="32" y="42" fill="#e2ebef" font-size="27" text-anchor="middle">?</text>'
        : `
    <path d="M11 21 9 8l10 8m34 5 2-13-10 8" fill="#f39a86"/>
    ${mask[coat] ?? `<path d="m20 13 5 10 2-11m1-1 4 12 4-12m2 1 2 11 4-10" fill="${patch}"/>`}
    <path d="M20 43Q18 37 25 35l7-6 7 6q7 2 5 8c-4 9-20 9-24 0" fill="${coat === 'black' ? '#494651' : '#fff2dc'}"/>
    <g stroke-width="5" stroke-linecap="round">
      <path stroke="${coat === 'magpie' ? '#549be4' : eyes}" d="M20 29v3"/>
      <path stroke="${coat === 'magpie' ? '#f6bb54' : eyes}" d="M44 29v3"/>
    </g>
    <path fill="none" stroke="#402e2a" stroke-width="1.7" d="M26 40q3 4 6-1 3 5 6 1"/>
    <path d="M28 35h8l-4 5" fill="#e08079"/><path stroke="#fff" d="M14 37 2 35m13 6L3 43m47-6 12-2m-13 6 12 2"/>`
    }
  </svg>`
}
