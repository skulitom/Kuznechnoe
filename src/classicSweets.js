// Drawn wrappers for the long sweets counter at Yubileynaya 1. Faces are 200
// units wide, like all the others.
const treats = (k) => {
  const { H, rect, oval, path, at, say, lin, rad, star, snow, gold, ball, leaf, daisy, wheat, waffle, choc, grains, sealed, sweet, rand } = k
  // Four of the sweets themselves along the foot of the packet.
  const pile = (body, twist, y = H - 32) => { for (let i = 0; i < 4; i++) sweet(34 + i * 44, y - i % 2 * 7, 0.66, body, twist, i % 2 ? 0.36 : -0.3) }
  const whiteBear = (x, y, s) => at(x, y, 0, () => {
    path('M-52 26 L-47 -6 Q-42 -28 -14 -28 Q14 -30 26 -22 Q34 -32 48 -28 Q62 -24 66 -12 Q60 -2 46 -3 Q38 8 36 26 H24 L18 4 Q2 10 -14 5 L-22 26 H-36 L-34 8 L-41 26 Z', '#fdfefe', '#a9c3d6', 2)
    path('M39 -30 Q38 -38 45 -36 Q50 -34 48 -28 Z', '#fdfefe', '#a9c3d6', 1.6)
    oval(65, -13, 3.6, 3, '#1c2430')
    oval(52, -20, 2, 2.2, '#1c2430')
  }, s)
  const biscuit = (x, y, r, light, dark, tilt = 0) => {
    oval(x, y, r, r * 0.86, dark, tilt)
    oval(x - r * 0.05, y - r * 0.07, r * 0.92, r * 0.78, light, tilt)
  }
  const cone = (x, y, s) => at(x, y, 0, () => {
    path('M0 -30 Q8 -18 20 6 Q26 20 0 22 Q-26 20 -20 6 Q-8 -18 0 -30 Z', rad(-4, -6, 34, '#8a5a3a', '#4e2a18', '#2a130a'))
    for (let i = 0; i < 26; i++) { const y1 = -22 + rand() * 40, half = 3 + (y1 + 26) * 0.38; oval((rand() * 2 - 1) * half, y1, 1.5, 1.2, '#b98a5a') }
  }, s)
  return {
    sever() {
      rect(0, 0, 200, H, lin(0, 0, 0, H, '#0f2c63', '#2f6cb0', '#bfe0f1'))
      for (const [y, tone, a] of [[96, '#7fe0c455', 14], [112, '#c8f3a855', 20], [128, '#8fd0f855', 12]]) path(`M0 ${y} Q50 ${y - a} 100 ${y} T200 ${y - 8} V${y + 13} Q150 ${y + 6} 100 ${y + 15} T0 ${y + 14} Z`, tone)
      for (let i = 0; i < 14; i++) star(10 + (i * 53) % 182, 84 + (i * 31) % 58, 2.6, 4, '#ffffff', 0.3)
      path(`M0 ${H - 62} L34 ${H - 78} L92 ${H - 70} L150 ${H - 82} L200 ${H - 66} V${H} H0 Z`, '#eef7fb')
      path(`M0 ${H - 40} L60 ${H - 52} L128 ${H - 42} L200 ${H - 50} V${H} H0 Z`, '#cfe6f2')
      whiteBear(96, H - 92, 1.12)
      rect(0, 0, 200, 74, '#0d2350')
      say('МИШКА', 100, 41, 34, 'white', { font: 'black', width: 168 })
      say('на Севере', 100, 66, 25, '#9fdcff', { font: 'script' })
      sealed()
    },
    lastochka() {
      rect(0, 0, 200, H, lin(0, 0, 0, H, '#f7d24a', '#fdf0b0'))
      path(`M0 ${H * 0.62} Q60 ${H * 0.5} 200 ${H * 0.66} V${H} H0 Z`, '#2f78bd')
      path(`M0 ${H * 0.72} Q90 ${H * 0.6} 200 ${H * 0.78} V${H} H0 Z`, '#1d4f8f')
      at(104, 142, -0.24, () => {
        path('M-60 34 L-20 6 Q-4 -10 20 -10 Q38 -12 46 0 L56 3 L45 9 Q34 22 10 22 L-22 24 L-66 52 L-34 24 Z', '#17213f')
        path('M4 -6 Q-10 -40 -50 -54 Q-22 -46 20 -10 Z M10 8 Q10 44 -16 72 Q12 60 28 12 Z', '#17213f')
        path('M22 12 Q36 10 44 6 Q36 20 14 20 Z', '#fdf6e6')
        oval(41, -1, 4, 4, '#c8402c')
        oval(40, -4, 1.4, 1.4, 'white')
      }, 1.05)
      say('ЛАСТОЧКА', 100, 54, 33, '#17315f', { font: 'black', width: 184 })
      pile('#17315f', '#f7d24a')
      sealed()
    },
    burevestnik() {
      rect(0, 0, 200, H, lin(0, 0, 0, H, '#f3ead0', '#a9cfd8', '#3b8aa8'))
      path('M0 92 Q40 72 84 90 T200 84 V120 H0 Z', '#ffffff66')
      for (const [y, tone] of [[176, '#4a9bb5'], [196, '#2b7d9c'], [218, '#1b5f80']]) path(`M0 ${y} Q16 ${y - 18} 34 ${y} T68 ${y} T102 ${y} T136 ${y} T170 ${y} T204 ${y} V${H} H0 Z`, tone, '#ffffff88', 2)
      at(102, 138, -0.12, () => {
        path('M-84 -24 Q-40 -30 -10 -4 Q24 -34 86 -30 Q40 -14 16 10 Q2 22 -16 12 Q-34 -8 -84 -24 Z', '#26343f')
        path('M-14 4 Q4 0 14 8 L30 16 L12 18 Q-4 22 -14 12 Z', '#f4f1e6')
        path('M14 8 Q22 2 28 8 L38 12 L27 14 Z', '#26343f')
      })
      say('БУРЕВЕСТНИК', 100, 52, 28, '#154a66', { font: 'black', width: 186 })
      say('конфеты', 100, 76, 19, '#154a66', { font: 'script' })
      pile('#1b5f80', '#f3ead0')
      sealed()
    },
    shkolnye() {
      rect(0, 0, 200, H, '#e7bb3a')
      for (let i = 0; i < 9; i++) rect(0, 90 + i * 20, 200, 1.6, '#ffffff77')
      rect(26, 90, 1.8, 180, '#d2502c88')
      // A bell with a bow for the first of September.
      at(100, 164, 0.1, () => {
        path('M-38 34 Q-26 24 -26 -4 Q-26 -34 0 -36 Q26 -34 26 -4 Q26 24 38 34 Z', lin(-38, 0, 38, 0, '#b8741c', '#ffe58d', '#c98a24', '#8a5210'))
        rect(-40, 32, 80, 7, '#8a5210')
        oval(0, 44, 8, 8, '#8a5210')
        path('M0 -38 Q-34 -66 -40 -44 Q-40 -30 0 -38 Q34 -66 40 -44 Q40 -30 0 -38 Z', '#c8281f', '#7f120d', 2)
        path('M-3 -38 L-20 -12 M3 -38 L20 -12', null, '#c8281f', 8)
      }, 1.05)
      rect(0, 0, 200, 74, '#8a2a1c')
      say('ШКОЛЬНЫЕ', 100, 50, 33, '#ffe9a8', { font: 'black', width: 184 })
      pile('#8a2a1c', '#f7e0a0')
      sealed()
    },
    trufel() {
      rect(0, 0, 200, H, lin(0, 0, 200, H, '#3a1a52', '#6a3a86', '#2c1240'))
      rect(8, 14, 184, H - 28, null, gold, 3)
      for (const [x, y, s] of [[60, 182, 1.05], [140, 182, 1.05], [100, 150, 1.12]]) cone(x, y, s)
      say('ТРЮФЕЛИ', 100, 62, 34, '#ffe7a0', { font: 'serif', width: 170 })
      say('в какао', 100, 90, 22, 'white', { font: 'script' })
      pile('#4e2a18', '#e9c65c', H - 36)
      sealed()
    },
    grilyazh() {
      rect(0, 0, 200, H, lin(0, 0, 0, H, '#7a2a18', '#b5561f', '#5a1c10'))
      oval(100, 150, 88, 56, '#f7e3b2', 0, gold, 4)
      choc(46, 128, 74, 44)
      grains(122, 132, 34, 38, 90, ['#d9a35a', '#f3d596', '#a86a2a', '#c98a3c'], 4, 3)
      for (const [x, y, r] of [[40, 176, 11], [150, 184, 12], [160, 118, 10], [96, 186, 10]]) ball(x, y, r, '#e7b678', '#a8682c', '#5c3310')
      say('ГРИЛЬЯЖ', 100, 52, 37, '#ffe7a0', { font: 'black', width: 182 })
      say('в шоколаде', 100, 78, 21, 'white', { font: 'script' })
      pile('#5a1c10', '#e9c65c')
      sealed()
    },
    gusi() {
      rect(0, 0, 200, H, '#fdf3dc')
      for (let i = 0; i < 9; i++) path(`M${-20 + i * 28} ${H} L${10 + i * 28} 74 h9 L${-6 + i * 28} ${H} Z`, '#f8d9a0')
      at(100, 158, 0, () => {
        path('M-52 20 Q-60 -8 -34 -14 Q-6 -24 18 -8 Q22 -34 18 -48 Q18 -66 34 -66 Q50 -64 46 -44 Q44 -22 44 0 Q42 30 4 32 Q-36 36 -52 20 Z', 'white', '#8a8f96', 2.4)
        path('M46 -56 L64 -50 L46 -46 Z', '#ef8a1f')
        oval(36, -55, 2.6, 2.8, '#1c2430')
        path('M-30 4 Q-6 -8 12 8 Q-8 22 -30 4 Z', '#e4e9ec')
        for (const x of [-10, 12]) path(`M${x} 32 V48 M${x} 48 l-12 8 M${x} 48 l0 11 M${x} 48 l12 8`, null, '#ef8a1f', 5)
      }, 1.02)
      say('ГУСИНЫЕ', 100, 40, 30, '#c8501c', { font: 'black', width: 176 })
      say('ЛАПКИ', 100, 74, 34, '#c8501c', { font: 'black', width: 150 })
      pile('#fdf6e2', '#ef8a1f')
      sealed()
    },
    rakovye() {
      rect(0, 0, 200, H, '#fdf4ee')
      for (let i = -3; i < 9; i++) path(`M${i * 34} 0 h16 L${i * 34 + 86} ${H} h-16 Z`, '#e8503a')
      oval(100, 156, 84, 60, '#fffaf4', 0, '#c02a1c', 4)
      at(100, 164, 0, () => {
        for (const s of [-1, 1]) {
          path(`M${s * 12} -14 Q${s * 40} -22 ${s * 44} -40`, null, '#c02a1c', 5)
          path(`M${s * 38} -38 Q${s * 34} -62 ${s * 52} -58 L${s * 48} -48 L${s * 60} -52 Q${s * 62} -34 ${s * 44} -34 Z`, '#d8331f', '#8a1208', 2)
          for (let i = 0; i < 4; i++) path(`M${s * 11} ${-6 + i * 8} L${s * 30} ${2 + i * 10}`, null, '#c02a1c', 3)
          path(`M${s * 5} -28 Q${s * 16} -50 ${s * 8} -62`, null, '#c02a1c', 2)
          oval(s * 6, -24, 3, 3, '#1c1410')
        }
        path('M-13 -16 Q0 -38 13 -16 L12 8 H-12 Z', '#d8331f', '#8a1208', 2)
        for (let i = 0; i < 5; i++) path(`M${-12 + i} ${8 + i * 7} H${12 - i} L${11 - i} ${15 + i * 7} H${-11 + i} Z`, i % 2 ? '#e8503a' : '#d8331f', '#8a1208', 1.4)
        path('M-6 43 L-18 54 L0 50 L18 54 L6 43 Z', '#d8331f', '#8a1208', 1.6)
      }, 0.92)
      rect(0, 0, 200, 78, '#c02a1c')
      say('РАКОВЫЕ', 100, 38, 30, 'white', { font: 'black', width: 176 })
      say('ШЕЙКИ', 100, 69, 30, 'white', { font: 'black', width: 150 })
      pile('#fff6f0', '#d8331f')
      sealed()
    },
    kiskis() {
      rect(0, 0, 200, H, '#f8d435')
      for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) oval(18 + i * 36 + j % 2 * 14, 96 + j * 42, 5, 5, '#fff3b0')
      // The kitten from the wrapper, with a bow.
      at(100, 156, 0, () => {
        path('M-44 -8 L-42 -52 L-18 -36 Q0 -42 18 -36 L42 -52 L44 -8 Q46 34 0 38 Q-46 34 -44 -8 Z', '#fdf8ee', '#4a4440', 2.6)
        for (const s of [-1, 1]) {
          path(`M${s * 38} -42 L${s * 36} -22 L${s * 24} -32 Z`, '#f3a7a0')
          oval(s * 17, -8, 8, 10, '#5fa844', 0, '#2f2a28', 2)
          oval(s * 17, -7, 3, 8, '#1c1410')
          for (const a of [-4, 3, 10]) path(`M${s * 14} ${14 + a * 0.4} L${s * 48} ${10 + a}`, null, '#4a4440', 1.4)
        }
        path('M-5 8 H5 L0 14 Z', '#e06a6a')
        path('M0 14 Q-4 22 -11 18 M0 14 Q4 22 11 18', null, '#4a4440', 2)
        path('M0 42 Q-34 24 -34 44 Q-34 60 0 46 Q34 60 34 44 Q34 24 0 42 Z', '#d8331f', '#8a1208', 2)
      }, 0.98)
      say('КИС-КИС', 100, 62, 43, '#c8281f', { font: 'black', width: 182, edge: 'white', weight: 6 })
      say('ирис', 100, 87, 22, '#6a3a14', { font: 'script' })
      pile('#f2c62c', '#c8281f')
      sealed()
    },
    monpanse() {
      rect(0, 0, 200, 200, '#1f6a5a')
      oval(100, 100, 97, 97, '#f7ecd0')
      oval(100, 100, 88, 88, null, 0, '#c8923a', 3)
      const tones = ['#d8332c', '#f2a51e', '#5fae3c', '#e86a9a', '#f6da3a', '#8a4aa8']
      for (let i = 0; i < 20; i++) {
        const a = i * Math.PI / 10, x = 100 + 69 * Math.sin(a), y = 100 - 69 * Math.cos(a)
        oval(x, y, 9.4, 7.4, tones[i % 6], a, '#ffffff', 1.4)
        oval(x - 2, y - 2, 3, 2, '#ffffffaa', a)
      }
      oval(100, 100, 55, 55, '#1f6a5a', 0, '#c8923a', 3)
      say('МОНПАНСЬЕ', 100, 98, 19, '#ffe7a0', { font: 'serif', width: 100 })
      say('леденцы', 100, 120, 18, 'white', { font: 'script' })
      star(100, 74, 8, 5, '#ffe7a0')
    },
    kozinaki() {
      grains(0, 0, 200, H, 420, ['#e9d8b0', '#c98a3c', '#f6ebcf', '#8a5a24', '#b5712a'], 6, 2.8)
      path(`M52 0 H148 L158 ${H} H42 Z`, '#d8651c')
      say('КОЗИНАКИ', 100, 28, 21, 'white', { font: 'black', width: 98 })
      say('из семечек', 100, 45, 13, '#ffe7a0', { font: 'script' })
    },
    shcherbet() {
      grains(0, 0, 200, H, 130, ['#e8c78e', '#f4e2bc', '#d8a868', '#c08a4c'], 9, 6)
      rect(0, 34, 200, 60, '#2f6f4a')
      rect(0, 37, 200, 2, gold)
      rect(0, 89, 200, 2, gold)
      say('ЩЕРБЕТ', 100, 68, 34, '#fff3d0', { font: 'black', width: 168 })
      say('с арахисом', 100, 86, 16, '#ffe08a', { font: 'script' })
    },
    pastila() {
      rect(0, 0, 200, H, lin(0, 0, 200, 0, '#f9d7e0', '#fff4f2', '#d5ecd2'))
      for (let i = 0; i < 6; i++) at(30 + i * 28, 88, 0.12 * (i % 3 - 1), () => {
        rect(-12, -22, 24, 34, ['#ffffff', '#f6b8c8', '#f7e29a'][i % 3], '#00000022', 1.4)
        for (let j = 0; j < 4; j++) rect(-12, -18 + j * 8, 24, 1.4, '#ffffff88')
      })
      say('ПАСТИЛА', 100, 44, 37, '#b8305e', { font: 'serif', width: 170 })
      say('фруктовая', 158, 62, 15, '#5f8a3a', { font: 'script', width: 74 })
      leaf(36, 62, 22, 1.2)
      leaf(36, 62, 22, -1.2, '#6fa552')
    },
    kurabye() {
      rect(0, 0, 200, H, lin(0, 0, 0, H, '#fdf3dc', '#f3d9a2'))
      for (let i = 0; i < 11; i++) {
        const x = 34 + (i % 3) * 66 + (i > 5 ? -4 : 6) * (i % 2), y = 112 + Math.floor(i / 3) * 42
        for (let p = 0; p < 6; p++) oval(x + 13 * Math.sin(p * Math.PI / 3), y - 11 * Math.cos(p * Math.PI / 3), 10, 9, p % 2 ? '#e2ab58' : '#ecbd70')
        oval(x, y, 11, 9.5, '#f3cf8a')
        oval(x, y, 6, 5, '#b8241c')
        oval(x - 1.6, y - 1.4, 2, 1.5, '#ffffff99')
      }
      rect(0, 0, 200, 80, '#7f2a3a')
      say('КУРАБЬЕ', 100, 45, 37, '#ffe7a0', { font: 'serif', width: 176 })
      say('бакинское', 100, 70, 21, 'white', { font: 'script' })
      sealed()
    },
    ovsyanoe() {
      rect(0, 0, 200, H, lin(0, 0, 0, H, '#cfe6f0', '#f6eccb'))
      for (let i = 0; i < 9; i++) wheat(14 + i * 22, 190, 104 + (i * 31) % 22, (i % 3 - 1) * 0.1, '#cf9a30')
      for (const [x, y, r] of [[56, 192, 34], [142, 196, 35], [98, 220, 38]]) {
        biscuit(x, y, r, '#c98f4e', '#8f5a24', 0.1)
        for (let i = 0; i < 16; i++) { const a = rand() * 6.3, d = rand() * r * 0.68; oval(x + d * Math.cos(a), y + d * 0.8 * Math.sin(a), 3, 1.8, i % 3 ? '#e9c68c' : '#a86c30', a) }
      }
      rect(0, 0, 200, 78, '#8a4f1c')
      say('ОВСЯНОЕ', 100, 42, 34, '#fff1c8', { font: 'black', width: 180 })
      say('печенье', 100, 67, 22, 'white', { font: 'script' })
      sealed()
    },
    artek() {
      rect(0, 0, 200, H, lin(0, 0, 0, H, '#4aa6dc', '#c9ecf6'))
      path(`M0 ${H * 0.74} Q50 ${H * 0.66} 100 ${H * 0.74} T200 ${H * 0.72} V${H} H0 Z`, '#1f6fae')
      oval(166, 32, 17, 17, '#ffe27a')
      // Bear Mountain runs down to the sea.
      path(`M0 ${H * 0.74} V52 Q28 40 48 62 Q70 74 92 ${H * 0.74} Z`, '#4f8a4e')
      waffle(112, 78, 74, 30, 9)
      say('АРТЕК', 100, 60, 43, '#d8281f', { font: 'black', width: 160, edge: 'white', weight: 6 })
      say('вафли', 52, 112, 23, 'white', { font: 'script' })
    },
    solomka() {
      rect(0, 0, 200, H, '#c9342a')
      rect(12, 96, 176, H - 150, '#fdf0cf')
      for (let i = 0; i < 17; i++) at(26 + i * 9.4, 106 + (i * 7) % 18, (i % 3 - 1) * 0.05, () => {
        rect(-3.6, 0, 7.2, H - 172, lin(-3.6, 0, 3.6, 0, '#a8641c', '#f0b95a', '#b5712a'))
      })
      say('СОЛОМКА', 100, 54, 36, '#fff1c8', { font: 'black', width: 182 })
      say('сладкая', 100, 82, 23, '#ffd76a', { font: 'script' })
      wheat(24, H - 8, 44, 0.3)
      wheat(176, H - 8, 44, -0.3)
      say('к чаю', 100, H - 20, 25, 'white', { font: 'script' })
    },
    tort() {
      rect(0, 0, 200, H, lin(0, 0, 0, H, '#1d5fae', '#8ccaf0'))
      for (const [x, y, r] of [[22, 24, 11], [178, 26, 12], [150, 12, 7], [60, 12, 7]]) snow(x, y, r, '#ffffff')
      path(`M0 ${H - 26} L48 ${H - 34} L112 ${H - 24} L200 ${H - 32} V${H} H0 Z`, '#f4fafc')
      for (const [x, s] of [[26, 1], [172, -1]]) at(x, H - 44, 0, () => {
        oval(0, 0, 13, 22, '#1c2638')
        oval(3, 4, 8.4, 16, 'white')
        path('M6 -16 L18 -12 L6 -9 Z', '#f2a51e')
        oval(4, -14, 2, 2, 'white')
        path('M-12 -4 Q-20 8 -13 14 Z', '#1c2638')
        path('M-6 21 H8 L10 25 H-8 Z', '#f2a51e')
      }, s, 1)
      say('ПОЛЯРНЫЙ', 100, 56, 28, 'white', { font: 'black', width: 128 })
      say('торт вафельный', 100, 76, 15, '#ffe58a', { width: 108 })
      waffle(66, 86, 68, 20, 9)
      for (const y of [91, 98]) rect(66, y, 68, 2.4, '#5a2f1b')
      daisy(100, 22, 9, '#1d5fae', '#ffffff')
    },
  }
}

export const sweets = { treats }
