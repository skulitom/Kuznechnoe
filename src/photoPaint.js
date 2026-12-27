import { piece } from './sceneAssets.js'
import { awayWith } from './sheet.js'
import { paintSunPanes } from './sunGlass.js'

// Sheets that borrow a piece of one of the town's photographs. The workers can
// paint these too, so nothing here may need the page.

// Aged stucco on the station corner. The southern section of the long
// elevation retained much more red paint than the end by the junction.
// Use the original concrete detail and the shared public school glass.
export function renderFinish(surface, assets) {
  return awayWith(surface, 'renderFinish', assets, ['eastwork', 'concrete_wall_004'])(2048, 1024, (g, w, h) => {
    for (let i = 0; i < 2; i++) {
      const top = i * 512
      const base = g.createLinearGradient(0, top, 0, top + 512)
      for (const [t, color] of [
        [0, '#977453'],
        [0.12, '#deb578'],
        [0.58, '#e2b272'],
        [0.94, '#d6a162'],
        [1, '#947354'],
      ])
        base.addColorStop(t, color)
      g.fillStyle = base
      g.fillRect(0, top, w, 512)
      const faded = g.createRadialGradient(195, top + 400, 56, 190, top + 400, 890)
      faded.addColorStop(0, '#b05c4afd')
      faded.addColorStop(0.47, '#b55f49ca')
      faded.addColorStop(1, '#b1664c00')
      g.fillStyle = faded
      g.globalAlpha = i ? 0.22 : 1
      g.fillRect(0, top, w, 512)
      g.globalAlpha = 1
      if (!i) {
        // Blend a section of the plaster from plate 186282 into the left
        // pier, with a soft return onto the ochre section of the wall.
        for (let j = 0; j < 20; j++) {
          g.globalAlpha = 0.88 * (1 - j / 20) ** 0.45
          g.drawImage(
            assets.eastwork.image,
            ((566 + j * 8.6) * 2) / 3,
            768 + 328 * 0.75,
            (8.6 * 2) / 3,
            124 * 0.75,
            j * 32,
            top,
            32,
            512,
          )
        }
        g.globalAlpha = 1
      }
      const tile = assets.concrete_wall_004.image
      g.globalCompositeOperation = 'multiply'
      for (const [step, opacity] of [
        [1024, 0.31],
        [512, 0.21],
        [256, 0.16],
      ]) {
        g.globalAlpha = opacity
        for (let j = 0; j < w; j += step)
          for (let k = 0; k < 512; k += step)
            g.drawImage(
              tile,
              0,
              0,
              tile.width,
              tile.height * Math.min(1, 512 / step),
              j,
              top + k,
              step,
              Math.min(512, step),
            )
      }
      g.globalCompositeOperation = 'source-over'
      g.globalAlpha = 1
      // Uneven repairs in the render, strongest at ground level.
      let seed = 51 + i
      const random = () => (seed = Math.imul(seed, 48271) >>> 0) / 4294967296
      for (let j = 0; j < 680; j++) {
        const x = random() * w,
          y = top + 12 + 492 * (1 - random() ** 2.1),
          r = 1 + random() ** 2 * 18
        g.fillStyle = random() > 0.52 ? '#7956431b' : '#e7d4b224'
        for (let a = 0; a < 18; a++) {
          const width = r * (0.04 + random() * 0.47)
          g.fillRect(x + (random() - 0.5) * r, y + (random() - 0.5) * r, width, width * (0.2 + random()))
        }
      }
      for (let k = 0; k < 190; k++) {
        const x = (k * 117.63) % w,
          y = top + 509,
          depth = 12 + Math.cos(k * 1.58) ** 14 * 75
        const mark = g.createLinearGradient(0, y, 0, y - depth)
        mark.addColorStop(0, '#553f305a')
        mark.addColorStop(1, '#44312700')
        g.fillStyle = mark
        g.fillRect(x, y - depth, 3 + Math.sin(k) ** 6 * 32, depth)
      }
    }
  })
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
// `plates` holds the street and the number of each house that has a sign.
export const signSheet = plates => {
  const notices = plates.length + 32, cols = 8
  return { notices, cols, rows: Math.ceil((notices + 1) / cols) }
}
export function fittingsPaint(surface, assets, plates) {
  const { notices, cols, rows } = signSheet(plates)
  return awayWith(surface, 'fittingsPaint', assets, ['school', 'courtwork', 'concrete_wall_004', 'town'], plates)(cols * 256, rows * 192, (g, w, h) => {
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
        g.drawImage(assets.school.image, ...piece('school', i % 8, assets.school.image), 26, 27, 204, 138)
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
          g.drawImage(assets.school.image, ...piece('school', 5, assets.school.image), x + 10, 17, 95, 107)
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
        const [street, number] = plates[i - 32]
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
}

// Reconstruct the shop from the winter views. Make the masonry and the
// sunburst locally so no photographic pixels are needed for this address.
export function redBrick(surface, assets) {
  return awayWith(surface, 'redBrick', assets, ['concrete_wall_004', 'concrete_moss'])(1536, 1152, (g, W, h) => {
    let seed = 417
    const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    g.fillStyle = '#856453'
    g.fillRect(0, 0, W, h)
    for (let row = 0; row < 40; row++) {
      const y = (row * h) / 40
      for (let j = -1; j <= 15; j++) {
        const x = j * 96 + (row % 2) * 48
        const light = random() * 26 - 14
        const col = `rgb(${157 + light},${69 + light + random() * 9},${44 + 0.82 * light + random() * 7})`
        g.fillStyle = '#58362a'
        g.fillRect(x + 0.57, y + 0.57, 94.3, 26.39)
        g.fillStyle = col
        g.beginPath()
        g.roundRect(x + 1.53, y + 2.23 + random(), 92.16, 23.35 + random() * 1.26, 1.64 + random())
        g.fill()
        g.fillStyle = '#efb3884a'
        g.fillRect(x + 4.7, y + 3.53, 82.1, 1.05)
        for (let n = 0; n < 10; n++) {
          g.fillStyle = random() > 0.5 ? '#64291b24' : '#fb9d7928'
          g.fillRect(
            x + random() * 77 + 2,
            y + random() * 22 + 2.8,
            random() * 14 + 0.63,
            random() * 2.8 + 0.32,
          )
        }
      }
    }
    g.globalAlpha = 0.54
    g.globalCompositeOperation = 'overlay'
    g.drawImage(assets.concrete_wall_004.image, 0, 0, W, h)
    g.globalAlpha = 0.185
    g.globalCompositeOperation = 'multiply'
    g.drawImage(assets.concrete_moss.image, 0, 0, W, h)
    g.globalCompositeOperation = 'source-over'
    g.globalAlpha = 0.66
    const im = g.getImageData(0, 0, W, h)
    for (let i = 0; i < im.data.length; i += 4) {
      const v = (random() + random() - 1) * 26
      for (let j = 0; j < 3; j++) im.data[i + j] += v
    }
    g.putImageData(im, 0, 0)
  }, { willReadFrequently: true })
}

// The trees opposite in the windows of the Solnishko shop.
export function shopGlass(surface, assets) {
  return awayWith(surface, 'shopGlass', assets, ['foliage'])(1024, 768, (g, w, h) => {
    g.save()
    g.scale(1, 2 / 3)
    const glass = g.createLinearGradient(0, 0, 0, h)
    glass.addColorStop(0, '#64767f')
    glass.addColorStop(0.52, '#2b3031')
    glass.addColorStop(1, '#201e19')
    g.fillStyle = glass
    g.fillRect(0, 0, w, h)
    g.globalAlpha = 0.397
    for (let j = 0; j < 6; j++)
      g.drawImage(
        assets.foliage.image,
        (j % 4) * 768,
        0,
        768,
        768,
        j * 201 - 207,
        41 + ((j * 159) % 236),
        591,
        709,
      )
    g.fillStyle = '#aaadb3'
    g.globalAlpha = 0.091
    for (let j = 0; j < 20; j++) g.fillRect((j * 1173) % 1024, 0, 3 + ((j * 23) % 34), h)
    g.restore()
    paintSunPanes(g, assets.foliage.image)
  })
}
