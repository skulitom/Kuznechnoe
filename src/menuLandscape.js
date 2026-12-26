// A two-colour print for each shoreline. Keep the view still while selecting a save.
export function lakeside() {
  let seed = 37
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const repeat = (n, make) => Array.from({ length: n }, (_, i) => make(i)).join('')
  const pine = (x, y, h) => `<use href="#spruce" transform="translate(${x | 0} ${y | 0}) scale(${h / 100})"/>`
  function wood(left, end, y, h, color) {
    const line = i => y + 12 * Math.sin(i / 69) + 7 * Math.sin(i / 23)
    const stand = repeat(Math.floor((end - left) / h * 10), () => {
      const x = left + (end - left) * rand()
      return pine(x, line(x), (.42 + rand() * .72) * h)
    })
    return `<g fill="${color}"><path d="M${left} ${y + 50}${repeat(Math.ceil((end-left)/9), i => 'L' + (left+9*i) + ' ' + (line(left+9*i) - 5 | 0))}L${end} ${y + 50}Z"/>${stand}</g>`
  }
  function block(x, y, color, levels, cols) {
    const w = 12 + cols * 13, h = 8 + levels * 14
    return `<g transform="translate(${x} ${y-h})" fill="${color}">
      <path d="M0 0h${w}v${h}H0Z"/><path fill="#243d4b" d="M${w} 0l22 5v${h}h-22Z"/>
      <path d="M-2 -3H${w+1}v4H-2Zm17 0v-6h7v6m28 0v-14h2v14M43 -13h16v1H43m25 10v-6h12v6" fill="#333e47"/>
      ${repeat(levels, j => repeat(cols, i => `<path fill="${rand() < .23 ? '#ffe198' : '#324954'}" d="M${8+i*13} ${7+j*14}h6v7h-6z"/>`))}
    </g>`
  }
  function tower(x, y, scale) {
    return `<g transform="translate(${x} ${y}) scale(${scale})" stroke="#263f47" fill="none" stroke-width="2.7">
      <path d="M-33 0L-7 -137V-200L0 -220 7 -200V-137L33 0M-22 -54H22M-18 -85H18M-12 -116H12M-7 -144H7M-7 -173H7"/>
      <path d="M-33 0L22 -54L-18 -85L12 -116L-7 -144L7 -173L-7 -200M33 0L-22 -54L18 -85L-12 -116L7 -144L-7 -173L7 -200" stroke-width="1.5"/>
      ${repeat(3, i => `<path d="M-39 ${-193 + 27*i}h78l-32 -10h-14Z M-37 ${-193 + 27*i}v9m74 -9v9"/>`)}
    </g>`
  }
  return `<svg aria-hidden="true" class="lakeScene" viewBox="0 0 1600 960" preserveAspectRatio="xMidYMid slice">
    <defs>
      <linearGradient id="dawn" x2="0" y2="1"><stop stop-color="#447780"/><stop offset=".47" stop-color="#eac2a0"/><stop offset=".82" stop-color="#ffb26e"/><stop offset="1" stop-color="#ffda9c"/></linearGradient>
      <linearGradient id="water" x2="0" y2="1"><stop stop-color="#e19263"/><stop offset=".32" stop-color="#75898a"/><stop offset="1" stop-color="#184a57"/></linearGradient>
      <radialGradient id="glow"><stop stop-color="#ffee99"/><stop offset="1" stop-color="#ffb75e" stop-opacity="0"/></radialGradient>
      <path id="spruce" d="M0 -100L-6 -79L-3 -81L-10 -68L-5 -70L-14 -55L-8 -58L-18 -41L-11 -43L-20 -30L-12 -33L-23 -17L-2 -20V1H2V-20L22 -16L12 -32L20 -28L12 -43L17 -41L8 -58L14 -55L5 -71L10 -68L4 -82L6 -79Z"/>
    </defs>
    <path fill="url(#dawn)" d="M0 0H1600V565H0Z"/>
    <circle cx="1082" cy="388" r="402" fill="url(#glow)"/>
    <circle cx="1082" cy="388" r="88" fill="#fff4bd"/>
    <g fill="#fff2ce" opacity=".36">
      <path d="M350 198l370 -12 80 -17 61 6 31 -5 65 17 152 6-258 6ZM1040 271l120 -10 49 -15 59 2 59 -13 43 7 78 9 152 -3v26Z"/>
      <path d="M565 336l106 -9 91 -13 54 6 107 -2 65 9 152 4-165 3Z"/>
    </g>
    <path fill="#ba7c64" d="M0 523L170 330 646 448 812 397 928 426 1001 461 1138 426 1228 439 1402 354 1600 440V550H0Z"/>
    ${wood(0, 1600, 480, 39, '#905f57')}
    ${wood(0, 1600, 506, 40, '#655965')}
    ${block(728,519,'#bd8568',4,9)}${block(838,521,'#d5986c',5,9)}
    ${block(1179,523,'#d59266',3,7)}${block(1270,522,'#c47d54',5,11)}
    ${wood(0, 1600, 531, 38, '#3c5056')}
    <path fill="url(#water)" d="M0 541H1600V960H0Z"/>
    ${repeat(165, i => {
      const y = 542 + rand() * 320, w = 5 + rand() * 98, sun = i < 96
      const x = sun ? 1082 - w/2 + (rand()-.5)*(y-320)*.55 : rand()*1600
      return `<rect x="${x|0}" y="${y|0}" width="${w|0}" height="${1+rand()*3}" fill="${sun?'#ffdc94':'#39576a'}" opacity="${rand()*.6}"/>`
    })}
    <path d="M0 494Q530 466 916 566L830 580 902 586 0 648ZM1600 492L1252 550 1355 566 1302 573 1600 600Z" fill="#2b454b"/>
    ${tower(1342,542,1.14)}${tower(880,536,.54)}
    <g stroke="#32434b" fill="none" stroke-width="1.6">
      ${repeat(3, i => `<path d="M520 ${360+25*i}Q735 ${478+18*i} 860 ${437+i*14}Q1070 ${489+i*18} 1300 ${332+i*31}Q1470 ${359+i*28} 1640 ${260+i*28}"/>`)}
    </g>
    <g fill="none" stroke="#253f46" stroke-linecap="round" stroke-width="3">
      <path d="M924 222q10 -3 17 6 5 -11 19 -12m-72 40q7 0 13 6 5 -9 13 -9m110 -64q6 -1 10 4 2 -6 11 -8"/>
    </g>
    ${wood(0, 750, 643, 176, '#203e45')}${wood(1370, 1600, 625, 145, '#263e44')}
    <path fill="#203c42" d="M0 638L755 637 847 675 745 698 668 700 520 740 0 789ZM1600 593L1414 591 1282 657 1275 667 1188 679 1366 701 1600 675Z"/>
    <g fill="#132e36">
      ${pine(711,737,492)}${pine(643,756,550)}${pine(785,742,276)}${pine(816,759,184)}
      ${pine(1522,818,818)}${pine(1438,787,527)}${pine(1380,788,290)}
      <path d="M0 620L610 607 703 693 796 710 841 750 870 750 921 818 1087 903 1229 845 1348 761 1600 710V960H0Z"/>
    </g>
    ${wood(0, 620, 784, 470, '#0f2932')}
    <path fill="#0f2932" d="M0 782L548 744 642 777 740 777 819 844 884 857 952 915 1170 911 1291 859 1408 848 1600 743V960H0Z"/>
    <g fill="#0b222b">${pine(112,943,1039)}${pine(287,1000,925)}${pine(1566,982,828)}${pine(1282,974,275)}${pine(1332,965,339)}</g>
  </svg>`
}
