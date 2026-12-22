import { owlFront, petardFront } from './crackerArt.js'

// Artwork shared by the fascia boards, price cards and product wrappers.
export function shopPrint(surface) {
  const crops = {}
  const map = surface(2048, 2048, (g) => {
    let slot = 0
    function print(id, bg, fg, title, sub = '', motif = '', narrow = false) {
      const x = (slot % 4) * 512,
        y = Math.floor(slot++ / 4) * 128
      const w = narrow ? 112 : 512
      crops[id] = [(x + 2) / 2048, (y + 2) / 2048, (w - 4) / 2048, 124 / 2048]
      g.save()
      g.translate(x, y)
      g.beginPath()
      g.rect(0, 0, w, 128)
      g.clip()
      g.fillStyle = bg
      g.fillRect(0, 0, w, 128)
      const path = (color, px, py, r, points = 0) => {
        g.fillStyle = color
        g.beginPath()
        if (!points) g.arc(px, py, r, 0, Math.PI * 2)
        else
          for (let i = 0; i < points * 2; i++) {
            const a = (i * Math.PI) / points,
              size = r * (i % 2 ? 0.45 : 1)
            g.lineTo(px + Math.sin(a) * size, py - Math.cos(a) * size)
          }
        g.fill()
      }
      if (motif === 'sun') {
        path('#fabb32', 64, 64, 56, 15)
        path('#fff192', 64, 64, 29)
        path('#9d421b', 54, 59, 3)
        path('#9d421b', 74, 59, 3)
        g.beginPath()
        g.arc(64, 64, 13, 0.23, 2.91)
        g.lineWidth = 3
        g.strokeStyle = '#9d421b'
        g.stroke()
      }
      if (motif === 'ice') {
        for (let k = 0; k < 16; k++) path('#ffffff45', k * 38, (k * 73) % 128, 13, 6)
        g.fillStyle = '#ffb855'
        g.beginPath()
        g.moveTo(36, 58)
        g.lineTo(94, 58)
        g.lineTo(65, 120)
        g.fill()
        path('#fff5c9', 65, 48, 31)
        path('#63352d', 66, 32, 21)
        path('#eb5555', 75, 16, 9)
      }
      if (motif === 'spark') {
        for (let i = 0; i < 5; i++) {
          const a = (i * 43) % w,
            b = 20 + ((i * 61) % 106)
          path(i % 2 ? '#ff425a' : '#ffc82f', a, b, 34, 14)
          path('white', a, b, 12, 7)
        }
        path('#fff58a', 56, 47, 50, 18)
        path('#ff582d', 56, 47, 21, 11)
      }
      if (motif === 'dumplings') {
        for (let j = 4; j >= 0; j--) {
          const a = 43 + (j % 2) * 44,
            b = 38 + Math.floor(j / 2) * 28
          path('#ac633a', a, b, 24)
          path('#fff3ce', a, b - 2, 22)
          path('#dfb077', a, b - 4, 12)
          path('#fff9df', a, b + 1, 11)
        }
        path('#458259', 87, 91, 15, 5)
      }
      const sheen = g.createLinearGradient(0, 0, 0, 128)
      sheen.addColorStop(0, '#ffffff35')
      sheen.addColorStop(0.53, '#ffffff00')
      sheen.addColorStop(1, '#230e0829')
      g.fillStyle = sheen
      g.fillRect(0, 0, w, 128)
      g.lineWidth = 2
      g.strokeStyle = fg + '88'
      g.strokeRect(7, 7, w - 14, 114)
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillStyle = fg
      const offset = !narrow && motif ? 54 : 0
      if (motif === 'spark') {
        g.shadowBlur = 5
        g.shadowColor = '#000'
      }
      g.font = narrow ? 'italic 900 30px Arial' : sub ? 'bold 58px Georgia' : 'bold 69px Arial'
      g.fillText(title, w / 2 + offset, narrow ? 90 : sub ? 48 : 67, w - 2 * offset - (narrow ? 13 : 39))
      if (sub) {
        g.font = 'bold 31px Arial'
        g.fillText(sub, w / 2 + offset, 96, w - 2 * offset - 35)
      }
      g.restore()
    }
    for (const [id, text, second, bg] of [
      ['bread', 'Свежая выпечка', 'ПИРОЖКИ   •   СЛОЙКИ', '#973633'],
      ['sweets', 'К чаю', 'ПЕЧЕНЬЕ   •   ПРЯНИКИ', '#a6532f'],
      ['toys', 'Игрушки', 'СОЛНЫШКО', '#21767b'],
      ['stair', '2 этаж    ↑', 'ИГРУШКИ  •  ФЕЙЕРВЕРКИ', '#277478'],
      ['food', '←  Выпечка', 'МОРОЖЕНОЕ   •   ПЕЛЬМЕНИ', '#993835'],
      ['turn', '←  2 этаж', 'ИГРУШКИ  •  ФЕЙЕРВЕРКИ', '#287579'],
      ['down', '1 этаж  →', 'ВЫХОД   •   ПРОДУКТЫ', '#98392d'],
    ])
      print(id, bg, '#fff3d0', text, second, 'sun')
    print('cold', '#1780b0', '#ffffff', 'Мороженое', 'ПЛОМБИР   •   ЭСКИМО', 'ice')
    print('fire', '#39205f', '#fff192', 'Фейерверки', 'САЛЮТЫ   •   РАКЕТЫ', 'spark')
    print('rockets', '#322052', '#ffe79a', 'РАКЕТЫ × 6', '', 'spark')
    print('sparklers', '#094954', '#fff0b2', 'БЕНГАЛЬСКИЕ', 'ОГНИ × 6', 'spark')
    print('petards', '#f5b92c', '#a3221a', 'ПЕТАРДЫ', '«ДЯТЕЛ» × 20')
    print('owls', '#17151d', '#ffe9f2', 'ФИЛИН × 4', 'БОЛЬШИЕ ПЕТАРДЫ')
    print('door', '#f5eed4', '#842920', 'ОТКРЫТО')
    print('exit', '#267558', '#f9fff2', 'ВЫХОД')
    print('badge', '#fff2c6', '#892431', 'Солнышко', '', 'sun')
    print('checkout', '#19433b', '#adffb0', '0.00 ₽')
    print('hatch', '#753830', '#fff3d1', 'ПОДНЯТЬ  ↑')
    print('freezer', '#146294', '#fffefe', 'Пельмени')
    print('frozen', '#ffeac8', '#91302b', 'Домашние', 'ПЕЛЬМЕНИ', 'dumplings')
    print('ural', '#27715d', '#fff3cd', 'Уральские', 'ПЕЛЬМЕНИ', 'dumplings')
    print('siberia', '#2869a4', '#ffffff', 'Сибирские', 'ПЕЛЬМЕНИ', 'dumplings')
    print('ginger', '#d99849', '#6e2d20', 'Пряники', 'ТУЛЬСКИЕ')
    print('labels', '#fff1cd', '#5f4332', '85 ₽')
    print('sale', '#ffd64c', '#953223', '59 ₽')
    print('toyPrice', '#fff3cd', '#5f4332', '350 ₽')
    print('way', '#287357', '#fffbea', '←   ВЫХОД')
    print('cake', '#fff2da', '#b23527', 'Ватрушка   45 ₽')
    print('bun', '#fff2da', '#b23527', 'Булочка   39 ₽')
    print('pie', '#fff2da', '#b23527', 'Пирожок   42 ₽')
    print('puff', '#fff2da', '#b23527', 'Слойка   55 ₽')
    print('pack', '#f6bf58', '#713923', 'Топлёное молоко')
    print('choc', '#892931', '#fff2bf', 'Шоколад')
    print('candy', '#167857', '#fffde1', 'Мятные')
    print('cookie', '#f5dab4', '#7e2123', 'Овсяное')
    print('game', '#488c9d', '#fff4cb', 'Мозаика', '120 ДЕТАЛЕЙ', 'sun')
    print('blocks', '#d94b2b', '#fff7c9', 'Кубики', 'АЗБУКА', 'sun')
    print('dolls', '#ac4270', '#ffeeb1', 'Куклы', 'ДЛЯ ДЕТЕЙ', 'sun')
    for (const [i, [bg, title]] of [
      ['#392178', 'ОРИОН'],
      ['#b12032', 'САЛЮТ'],
      ['#08458c', 'КОСМОС'],
      ['#315139', 'ГРОМ'],
    ].entries())
      print('sky' + i, bg, '#fff4a0', title, '', 'spark', true)
    for (const [i, bg] of ['#145c9d', '#bd3131', '#339b95', '#84325a'].entries())
      print('ice' + i, bg, '#ffffff', i % 2 ? 'Эскимо' : 'Пломбир', '', 'ice')
    // The bottom of the sheet has room for two box fronts.
    for (const [id, draw, x, w, h] of [['petardBox', petardFront, 8, 338, 496], ['owlBox', owlFront, 360, 661, 496]]) {
      draw(g, x, 1544, w, h)
      crops[id] = [(x + 1) / 2048, 1545 / 2048, (w - 2) / 2048, (h - 2) / 2048]
    }
  })
  return (parts) => {
    const sign = (id, x, y, d, w, h, nx = 0, nd = -1) => parts.label(map, x, y, d, w, h, nx, nd, crops[id])
    sign.top = (id, x, y, d, w, h) => {
      const l = x - w / 2,
        r = x + w / 2,
        a = d + h / 2,
        b = d - h / 2
      parts.panel(
        map,
        [
          [r, y, a],
          [l, y, a],
          [l, y, b],
          [r, y, b],
        ],
        crops[id],
      )
    }
    return sign
  }
}

export function tiledFloor(surface) {
  return surface(1536, 1104, (g, w, h) => {
    g.scale(w / 12, h / 8.65)
    let seed = 32
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    g.fillStyle = '#978978'
    g.fillRect(0, 0, 12, 8.65)
    for (let i = 0; i < 30; i++)
      for (let j = 0; j < 22; j++) {
        const x = i * 0.4,
          y = j * 0.4
        const rim = i === 2 || i === 17 || j === 17 || j === 9
        g.fillStyle = rim ? '#a88b6c' : rand() < 0.52 ? '#e4d6bc' : '#ddcdb5'
        g.fillRect(x, y, 0.394, 0.393)
        g.fillStyle = '#fff6df'
        g.fillRect(x, y, 0.39, 0.006)
        if (!rim && (j + i) % 2) {
          g.save()
          g.translate(x, y)
          g.rotate(Math.PI / 4)
          g.fillStyle = '#76664e'
          g.fillRect(-0.042, -0.042, 0.084, 0.084)
          g.restore()
        }
      }
    for (let i = 0; i < 36000; i++) {
      g.fillStyle = i % 2 ? '#3d211118' : '#fffef330'
      g.fillRect(rand() * 12, rand() * 8.65, 0.02, 0.012)
    }
    for (const [x, d, a, b] of [
      [0, 4.89, 6.04, 0.94],
      [7.26, 4.89, 0.53, 0.94],
      [3.02, 0.34, 2.53, 0.97],
      [0, 1.15, 0.83, 3.6],
      [0, 7.78, 7.82, 0.87],
      [7.79, 3.43, 4.21, 5.22],
      [0, 0, 12, 0],
      [0, 0, 0, 8.65],
      [12, 0, 0, 8.65],
    ]) {
      for (let i = 0; i < 18; i++) {
        const r = 0.0019 * i * i
        g.fillStyle = '#36251c0a'
        g.fillRect(x - r, 8.65 - d - b - r, a + 2 * r, b + 2 * r)
      }
    }
    for (const x of [2.3, 5.5, 9.9]) {
      const light = g.createRadialGradient(x, 5.8, 0, x, 5.8, 2.15)
      light.addColorStop(0, '#fffbea68')
      light.addColorStop(1, '#fffbea00')
      g.fillStyle = light
      g.fillRect(x - 2.2, 3.6, 4.4, 4.5)
    }
  })
}
