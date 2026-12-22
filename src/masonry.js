import * as T from 'three'

// Only public-domain detail samples from the existing Commons photographs.
// The two source walls are almost frontal. Keep the brick courses horizontal.
export function masonry(surface, assets) {
  const brick = surface(1024, 512, (g, w, h) => {
    g.fillStyle = '#fffaf1'
    g.fillRect(0, 0, w, h)
    g.globalAlpha = 0.73
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 2; j++) {
        g.drawImage(assets.town.image, 714, 167, 197, 48, i * 512, j * 256, 512, 256)
      }
    g.globalCompositeOperation = 'multiply'
    g.globalAlpha = 0.16
    g.drawImage(assets.concrete_wall_004.image, 0, 0, w, h)
  })
  const concrete = surface(768, 768, (g, w, h) => {
    g.fillStyle = '#f8f7f2'
    g.fillRect(0, 0, w, h)
    g.globalAlpha = 0.42
    g.drawImage(assets.concrete_wall_004.image, 0, 0, w, h)
    // Rain beneath the horizontal joints.
    for (let i = 0; i < 48; i++) {
      let grad = g.createLinearGradient(0, 0, 0, 19 + Math.sin(i * 57) ** 4 * 470)
      grad.addColorStop(0, 'rgba(71,61,47,.24)')
      grad.addColorStop(1, 'rgba(74,60,45,0)')
      g.fillStyle = grad
      g.fillRect((i * 279.3) % w, 0, 2 + (i % 9) * 3, h)
    }
    g.fillStyle = '#585654'
    g.globalAlpha = 0.6
    g.fillRect(0, 0, 6, h)
    g.fillRect(0, 0, w, 7)
    g.fillStyle = '#fff'
    g.fillRect(6, 0, 3, h)
    g.fillRect(0, 7, w, 3)
  })
  return { brick, concrete }
}

// Bake the small interior details into the shared panes. They stay fixed
// behind the reflective surface and cost no extra meshes at street level.
function dressWindow(g, rect, i) {
  const style = i % 8
  const glaze = g.createLinearGradient(0, 27, 0, 165)
  glaze.addColorStop(0, '#304250b8')
  glaze.addColorStop(.5, '#25344187')
  glaze.addColorStop(1, '#1c282bd1')
  rect(glaze, 26, 27, 204, 138)
  g.save()
  g.beginPath()
  g.rect(26, 27, 204, 138)
  g.clip()
  if (style === 1 || style === 6) {
    const end = style === 1 ? 91 : 140
    rect('#ccc9b8ab', 26, 27, 204, end - 27)
    for (let y = 30; y < end; y += 5) {
      rect('#3c3b375e', 26, y, 204, 1.8)
      rect('#f0ece255', 26, y + 2, 204, 1.2)
    }
    rect('#c4bfb1', 26, end, 204, 3)
    rect('#f5f3e567', 206, 28, 1.5, end + 6)
  } else if (style !== 0 && style !== 3) {
    const cloth = style === 4 ? '#dbc4aca8' : style === 7 ? '#b1bfbaab' : '#ebe5d6ad'
    for (const dir of [-1, 1]) {
      g.save()
      g.translate(dir === 1 ? 26 : 230, 27)
      g.scale(dir, 1)
      const w = (style === 5 ? 92 : 56) + dir * (i % 3) * 6
      const tie = style === 2 || style === 4
      for (let j = 0; j < w; j += 8) {
        // Pleats gather towards the tie, then fan back out at the sill.
        const hem = 137 + 3 * Math.sin(j), waist = tie ? j * .45 : j
        g.beginPath()
        g.moveTo(j, 0)
        g.lineTo(j + 9, 0)
        g.quadraticCurveTo(j + 10, 38, waist + 8, 93)
        g.lineTo(j + 8, hem)
        g.lineTo(j, hem + 2)
        g.lineTo(waist, 93)
        g.quadraticCurveTo(j + 1, 39, j, 0)
        g.fillStyle = cloth
        g.fill()
        g.strokeStyle = '#392e3029'
        g.lineWidth = 1.7
        g.stroke()
      }
      if (tie) rect('#907356', 0, 91, w * .5 + 3, 4)
      g.restore()
    }
  }
  if ([0, 2, 4, 7].includes(style)) {
    const x = style === 0 || style === 4 ? 84 : 175
    g.translate(x, 165)
    g.scale(i < 8 ? 1 : .78, 1)
    for (let j = 0; j < 11; j++) {
      const a = j * 2.4 + i, dx = Math.sin(a) * 24, dy = -35 + Math.cos(a * 4) * 14
      g.strokeStyle = '#405034'
      g.beginPath()
      g.moveTo(0, -9)
      g.lineTo(dx, dy)
      g.stroke()
      g.fillStyle = ['#314333', '#55643c', '#6d7c4d'][j % 3]
      g.beginPath()
      g.ellipse(dx, dy, 5, 11, Math.sin(a), 0, 2 * Math.PI)
      g.fill()
    }
    rect(style === 2 ? '#b7b4a2' : '#955e47', -13, -17, 26, 17)
    rect('#271b1845', -13, -17, 8, 17)
    rect(style === 2 ? '#d8d4c6' : '#bf8060', -16, -18, 32, 5)
  }
  g.restore()
}

// Shared atlas of local window reflections, doorway finishes, shop and street
// plates. A margin around each tile keeps neighbours out of the mip levels.
export function fittings(surface, assets, buildings, architecture) {
  const plates = buildings.filter(
    ([id, , , , , number]) => number && (architecture[id] || id === 223392967 || id === 223392934),
  )
  const ids = new Map(plates.map(([id], i) => [id, i + 32]))
  const notices = plates.length + 32
  const cols = 8,
    rows = Math.ceil((notices + 1) / cols)
  const texture = surface(cols * 256, rows * 192, (g, w, h) => {
    const rect = (c, ...dims) => {
      g.fillStyle = c
      g.fillRect(...dims)
    }
    const lettering = (str, size, y, color, max = 211) => {
      g.textAlign = 'center'
      g.fillStyle = color
      g.font = 'bold ' + size + 'px Arial'
      g.fillText(str, 128, y, max)
    }
    const photo = [
      [624, 149, 53, 62],
      [722, 132, 50, 65],
      [805, 122, 54, 63],
      [629, 263, 51, 57],
      [728, 249, 50, 62],
      [810, 239, 58, 65],
      [476, 180, 42, 58],
      [546, 165, 49, 53],
    ]
    for (let i = 0; i <= notices; i++) {
      g.save()
      g.translate((i % cols) * 256, Math.floor(i / cols) * 192)
      rect('#6e6961', 0, 0, 256, 192)
      if (i < 20) {
        const leaves = i < 8 ? 2 : i < 16 ? 3 : 4
        const trim = ['#eeeae1', '#e9e4d5', '#fafcfc', '#bab6a9', '#e8efea', '#fcfaf7', '#aaa599', '#dfddd7'][
          i % 8
        ]
        rect('#3c3631', 6, 6, 244, 180)
        rect('#bdb5a6', 11, 12, 234, 171)
        rect('#4a443c', 14, 14, 228, 160)
        rect(trim, 19, 20, 218, 152)
        g.drawImage(assets.school.image, ...photo[i % 8], 26, 27, 204, 138)
        dressWindow(g, rect, i)
        for (let j = 1; j < leaves; j++) {
          const x = 26 + (204 * j) / leaves
          rect('#45453e', x - 5, 26, 10, 140)
          rect(trim, x - 3, 26, 6, 140)
        }
        if (i % 4 === 2 || i >= 16) rect(trim, 22, 64, 213, 6)
        const shade = g.createLinearGradient(0, 8, 0, 66)
        shade.addColorStop(0, '#0a0a0acd')
        shade.addColorStop(1, '#0a0a0a00')
        rect(shade, 12, 10, 231, 66)
        rect('#ede7dc', 7, 176, 242, 5)
      } else if (i < 24) {
        // Paint and torn paper on the entrance door at 3 Sadovaya,
        // photo 186259, 3dfxVoodoo3, CC BY-SA 4.0 (public/licenses.txt).
        const variant = i - 20
        let seed = 180242 + i
        const noise = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
        const tint = ['#914f4a', '#834d35', '#737e82', '#5b6b5c'][variant]
        rect('#282527', 0, 0, 256, 192)
        const left = variant % 2 === 0
        const edge = left ? 80 : 176
        g.save()
        g.beginPath()
        g.rect(13, 11, 230, 171)
        g.clip()
        g.translate(left ? 0 : 256, 0)
        g.scale(left ? 1 : -1, 1)
        const cropped = (x, y, w, h, u, v, span, rise) =>
          g.drawImage(assets.courtwork.image, 1536 + x, 2880 + y, w, h, u, v, span, rise)
        // End the photo sample above the plant in front of the door.
        if (variant === 1 || variant === 2) {
          cropped(743, 630, 31, 79, 13, 11, 230, 170)
          cropped(726, 635, 12, 63, 13, 11, 65, 170)
        } else {
          cropped(722, 629, 56, 72, 13, 11, 230, 154)
          cropped(740, 690, 32, 21, 13, 165, 230, 21)
        }
        g.globalAlpha = variant === 0 ? 0.24 : 0.54
        rect('#402e2b', 13, 11, 230, 172)
        g.globalAlpha = 1
        g.globalCompositeOperation = 'color'
        rect(tint, 8, 8, 240, 181)
        g.globalCompositeOperation = 'screen'
        g.globalAlpha = 0.21
        g.drawImage(assets.concrete_wall_004.image, variant * 42, 0, 438, 744, 13, 11, 230, 171)
        g.globalAlpha = 1
        g.globalCompositeOperation = 'source-over'
        const shade = g.createLinearGradient(0, 11, 0, 182)
        shade.addColorStop(0, '#100b0b95')
        shade.addColorStop(0.15, '#14141916')
        shade.addColorStop(0.68, '#cbb7a114')
        shade.addColorStop(1, '#27191266')
        g.fillStyle = shade
        g.fillRect(12, 10, 232, 173)
        for (let j = 0; j < 390; j++) {
          const x = noise() * 230 + 13
          const y = j < 170 ? 183 - noise() ** 2 * 21 : 13 + noise() * 168
          rect(j % 2 ? '#e6d0b42c' : '#170a0c34', x, y, noise() * 2.9, noise() * 1.32)
        }
        // Chipped paint along the opening edge and the weld by the pull.
        for (let j = 0; j < 62; j++) {
          const x = 84 + noise() ** 3 * 18
          const y = noise() * 167 + 12
          rect(noise() > 0.41 ? '#140e0f60' : '#bd997053', x, y, 0.3 + noise() * 1.9, 0.17 + noise() ** 2 * 4)
        }
        g.restore()
        rect('#221d1c', edge - 2, 11, 4, 171)
        rect('#ffffff26', edge + 2, 11, 2, 171)
        for (const x of [14, 241]) rect('#1711128c', x, 12, 2, 171)
        for (const y of [33, 147]) {
          rect('#171311ad', left ? 235 : 14, y, 7, 12)
          rect('#948880', left ? 236 : 15, y, 3, 11)
        }
        const intercom = edge + (left ? -32 : 32)
        rect('#202122', intercom - 12, 67, 24, 26)
        rect('#a8a297', intercom - 11, 67, 22, 24)
        rect('#182326', intercom - 8, 69, 16, 5)
        rect('#4d724f', intercom - 7, 70, 6, 1)
        for (let j = 0; j < 4; j++)
          for (let k = 0; k < 3; k++) rect('#423b35', intercom + k * 6 - 8, 76 + j * 3.2, 4, 2.32)
        const grip = edge + (left ? 17 : -17)
        rect('#1e1513ad', grip - 3, 83, 9, 24)
        rect('#9b8b7c', grip - 2, 83, 5, 23)
        rect('#d6cfc4', grip - 2, 83, 2, 23)
      } else if (i === 24) {
        rect('#efeade', 4, 4, 248, 184)
        for (let y = 12; y < 182; y += 6) rect('#aaa48f', 11, y, 234, 1.3)
      } else if (i === 25) {
        rect('#692331', 1, 1, 254, 190)
        rect('#aa3952', 9, 8, 238, 174)
        for (const x of [36, 54, 68]) {
          g.fillStyle = '#df262b'
          g.beginPath()
          g.arc(x, 112 - (x % 8) * 5, 15, 0, Math.PI * 2)
          g.fill()
          g.fillStyle = '#86a342'
          g.beginPath()
          g.ellipse(x, 66, 9, 22, -1.2, 0, Math.PI * 2)
          g.fill()
        }
        g.translate(32, 0)
        lettering('ЯГОДКА', 78, 123, '#fff0ae', 146)
      } else if (i === 26) {
        rect('#e0d8c4', 0, 0, 256, 192)
        rect('#333633', 14, 9, 228, 175)
        g.drawImage(assets.town.image, 427, 130, 57, 54, 22, 18, 211, 121)
        rect('#958c78', 31, 145, 184, 31)
        rect('#ded8ce', 188, 90, 9, 24)
      } else if (i === 27) {
        rect('#e4e3dd', 0, 0, 256, 192)
        g.strokeStyle = '#485969'
        g.lineWidth = 6
        g.strokeRect(12, 14, 232, 164)
        lettering('ПРИВОКЗАЛЬНАЯ', 24, 62, '#344455')
        lettering('51/1', 96, 150, '#344455')
      } else if (i === 28 || i === 29) {
        const ink = i === 28 ? '#294a6a' : '#285548'
        rect(ink, 0, 0, 256, 192)
        rect('#eeeada', 11, 12, 234, 168)
        rect(ink, 15, 16, 226, 160)
        lettering('ДЕТСКИЙ САД', 26, 52, '#f8f4de')
        lettering(i === 28 ? '6А' : '4', 106, 150, '#f8f4de')
      } else if (i === 30) {
        rect('#362f2c', 0, 0, 256, 192)
        for (const x of [11, 130]) {
          rect('#e5e1d6', x, 10, 115, 172)
          g.drawImage(assets.school.image, ...photo[5], x + 10, 17, 95, 107)
          rect('#162b37bb', x + 10, 17, 95, 107)
          rect('#c1beb2', x + 9, 132, 97, 42)
          rect('#d8d6ce', x + 13, 134, 90, 38)
          g.fillStyle = '#f7c54a'
          g.beginPath()
          g.ellipse(x + 57, 66, 12, 7, 0, 0, 2 * Math.PI)
          g.fill()
        }
      } else if (i === 31) {
        rect('#484642', 0, 0, 256, 192)
        rect('#272b2c', 16, 17, 224, 160)
        for (let x = 23; x < 238; x += 19) rect('#828780', x, 19, 5, 157)
        for (const y of [54, 138]) rect('#63655e', 15, y, 226, 9)
      } else if (i === notices) {
        rect('#353a3f', 0, 0, 256, 192)
        rect('#5b686e', 11, 11, 234, 170)
        lettering('ОБЪЯВЛЕНИЯ', 20, 33, '#ede8d8')
        for (const [x, y, w, h, color] of [
          [19, 43, 70, 86, '#eae2cb'], [97, 43, 61, 53, '#d8e2e4'],
          [166, 43, 71, 100, '#ead6ad'], [54, 124, 52, 45, '#fff8e5'], [111, 101, 47, 62, '#eaded5'],
        ]) {
          rect(color, x, y, w, h)
          rect('#535159', x + 7, y + 7, w - 16, 5)
          for (let line = 19; line < h - 7; line += 6)
            rect('#807c7a', x + 6, y + line, w - 13 - (line * 7) % 16, 2)
        }
      } else if (i >= 32) {
        const [id, , , , , number] = plates[i - 32]
        const street = architecture[id] ? architecture[id]['addr:street'] || '' : 'Приозерское шоссе'
        rect('#fffdf3', 0, 0, 256, 192)
        g.strokeStyle = '#363737'
        g.lineWidth = 4
        g.strokeRect(11, 11, 234, 170)
        lettering(street.toUpperCase(), 23, 43, '#282826')
        lettering(number, 139, 162, '#1d2123')
      }
      g.restore()
    }
  })
  texture.wrapS = texture.wrapT = T.ClampToEdgeWrapping
  function uv(i) {
    const x = i % cols,
      y = Math.floor(i / cols)
    const l = (x + 0.025) / cols,
      r = (x + 0.975) / cols,
      t = 1 - (y + 0.035) / rows,
      b = 1 - (y + 0.965) / rows
    return [l, b, r, b, r, t, l, t]
  }
  return { texture, uv, ids, notices }
}
