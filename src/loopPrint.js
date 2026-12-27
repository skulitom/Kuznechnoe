// The moving impression and the print beneath it share the same linework.
const ribbon = `
  <path d="M70 75C23 120-10 40 26 18C54 1 73 39 85 49M58 63C27 90 14 43 34 32C48 24 59 44 75 59"/>
  <path d="M64 69C25 105 2 41 30 25C51 12 66 42 80 54" stroke-width="4" stroke-linecap="butt" stroke-dasharray="5 6"/>
  <path d="M41 39L50 51L41 64L32 51ZM41 39V64M32 51H50"/>
  <path d="M41 39V51H32ZM50 51L41 64V51Z" fill="currentColor"/>
  <path d="M66 21L62 13M73 18L71 10M80 16V9M87 18L89 10M94 21L98 13" stroke-width="1.4"/>`

const prints = {
  echo: ribbon + `<g transform="rotate(180 80 54)">${ribbon}</g>`,
  station: `
    <path d="M12 9L58 18H102L148 9M71 18L80 25L89 18M71 18L80 10L89 18M68 10H92"/>
    <path d="M24 79V20H35V79M18 25H51L61 18M35 39L49 25M136 79V20H125V79M142 25H109L99 18M125 39L111 25"/>
    <path d="M24 34L35 44L24 54L35 64L24 74M136 34L125 44L136 54L125 64L136 74M11 76H45M115 76H149" stroke-width="1.2"/>
    <path d="M61 81L34 99H44L67 81M99 81L126 99H116L93 81M53 96H107M61 90H99M10 84H47M113 84H150M23 91H37M123 91H137"/>
    <path d="M51 74V38Q51 26 68 26H92Q109 26 109 38V74L101 81H59ZM51 37H109M51 57H109M54 77H106"/>
    <path d="M56 42H77V52H56ZM83 42H104V52H83ZM63 31H94L91 34H60Z" fill="currentColor"/>
    <path d="M67 63H93L80 71ZM68 74H92" stroke-width="2.6"/>
    <circle cx="60" cy="66" r="4"/><circle cx="100" cy="66" r="4"/>
    <path d="M49 43H45V50H49M111 43H115V50H111M66 81V86H70V81M94 81V86H90V81M75 81V85H85V81"/>
    <path d="M56 60H67M93 60H104M56 73H63M97 73H104" stroke-width="1.3"/>`,
  scales: `
    <path d="M9 96H148M15 91H68L79 96M22 86H61L66 91M76 90H92L100 85H126L134 79H151M107 90H143" stroke-width="1.7"/>
    <path d="M31 86L37 43H50L55 86ZM34 69H53M36 56H51M37 43L51 56L34 69L55 86M50 43L36 56L53 69L31 86"/>
    <path d="M12 44V35H31V44ZM19 35L38 14H49L59 35M48 14L123 25M38 14L43 35M32 35L123 25H136V33L31 44Z"/>
    <path d="M36 35L47 42L57 32L68 40L78 30L89 37L99 28L109 35L118 26L127 34L135 26M16 39H26" stroke-width="1.5"/>
    <path d="M50 44H66L70 56V62H52M56 48H63L65 55H57Z" fill-rule="evenodd"/>
    <path d="M113 36L116 47H123L126 35M119 47V51Q124 55 119 57Q115 58 115 54M117 57L102 67M122 57L133 64"/>
    <path transform="translate(0 -4)" d="M98 78L102 70L114 65L133 68L136 75L125 81H108ZM102 70L119 73L133 68M119 73L125 81"/>
    <path d="M104 69L102 73M109 70L106 75M113 71L111 76M117 72L115 76M81 76H94M86 71H96M136 60H146M141 55H151" stroke-width="1.3"/>`,
  fold: `
    <path d="M57 25C95 8 144 12 149 37C154 64 99 95 47 91C17 89 3 76 14 56" stroke-width="2.5"/>
    <path d="M76 25Q111 15 132 26M137 67Q106 94 61 98M35 85Q18 82 17 73" stroke-dasharray="3 6"/>
    <g transform="rotate(-17 43 47)" stroke-width="3">
      <path d="M24 13L56 18V34L24 29ZM27 30V47M53 34V43"/>
      <path d="M24 47L50 42L72 50V56L47 62L24 54ZM31 47.5L50 44.5L65 50L47 53Z" fill="currentColor" stroke-width="2" fill-rule="evenodd"/>
      <path d="M27 55L25 76M47 61V85M69 56L71 78M54 61V71M26 65L47 73L70 67" stroke-width="4"/>
      <path d="M30 26L36 19M37 27L43 20M44 28L50 21" stroke-width="2"/>
    </g>
    <circle cx="106" cy="51" r="21" stroke-width="3"/>
    <path d="M93 59A16 16 0 0 0 122 50Q117 65 93 59Z" fill="currentColor"/>
    <path d="M92 47Q94 40 101 38" stroke-width="4"/>
    <path d="M133 42L140 39M134 51H140M128 62L132 64M81 31L86 35M92 75L88 81"/>`,
}

export function loopPrint(id) {
  return Object.hasOwn(prints, id) ? prints[id] : ''
}

export const thumbprint = `<g class="traceThumb" transform="translate(177 99) rotate(21)" stroke="#9f3929" opacity=".86" stroke-width="1.6">
  <path d="M-20 -6C-20 -34 19 -35 20 -8M-19 11Q-20 6 -20 -1M20 -3Q21 11 16 18"/>
  <path d="M-15 16Q-17 8 -16 -6C-15 -25 11 -29 16 -9Q20 9 11 22"/>
  <path d="M-10 21Q-14 7 -12 -7C-10 -21 8 -21 12 -9Q16 8 6 24"/>
  <path d="M-5 23Q-10 6 -8 -7C-6 -16 6 -16 8 -7Q11 6 5 17M3 21L1 25"/>
  <path d="M-4 6Q-6 -9 0 -9C6 -9 6 12 0 16Q-3 14 -4 10M0 -4V7M0 20V21"/>
</g>`
