// Original patterns, drawn once on the first visit. Regions use top-left UVs.
export const cloth = {
  oak: [0, 0, 0.5, 0.5],
  cherry: [0.5, 0, 0.25, 0.5],
  drape: [0.75, 0, 0.25, 0.5],
  painting: [0.5, 0.75, 0.25, 0.25],
  lace: [0.75, 0.75, 0.25, 0.125],
  porcelain: [0.75, 0.875, 0.125, 0.125],
  mosaic: [0.875, 0.875, 0.125, 0.125],
}

export function flatPaint(surface) {
  return surface(1024, 1024, g => {
    let seed = 120
    const rand = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296
    const fill = (x, y, w, h, c) => {
      g.fillStyle = c
      g.fillRect(x, y, w, h)
    }
    function bloom(x, y, r, color, petals = 8) {
      g.fillStyle = color
      for (let i = 0; i < petals; i++) {
        const a = Math.PI * 2 * i / petals
        g.beginPath()
        g.ellipse(x + r * 0.53 * Math.cos(a), y + r * 0.53 * Math.sin(a), r * 0.5, r * 0.18, a, 0, Math.PI * 2)
        g.fill()
      }
    }
    fill(0, 0, 512, 512, '#885536')
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++) {
        g.save()
        g.translate(64 * i + 32, 64 * j + 32)
        if ((i + j) % 2) g.rotate(Math.PI / 2)
        for (let k = 0; k < 4; k++) {
          const y = k * 16 - 32
          fill(-32, y, 63.5, 15, 'hsl(' + (26 + rand() * 6) + ' 42% ' + (49 + rand() * 13) + '%)')
          for (let n = 0; n < 18; n++)
            fill(rand() * 42 - 32, y + rand() * 15, rand() * 22, 1, '#6235292a')
        }
        g.restore()
      }
    fill(512, 0, 256, 512, '#9a522b')
    for (let i = 0; i < 1300; i++) {
      const x = 512 + rand() * 256, y = rand() * 550 - 75
      g.strokeStyle = i % 2 ? '#5d221629' : '#f8bf691c'
      g.beginPath()
      g.moveTo(x, y)
      g.quadraticCurveTo(x + 8, y + 35, x, y + rand() * 170)
      g.stroke()
    }
    for (let i = 0; i < 256; i++) {
      const q = 0.76 + 0.18 * Math.sin(i * 0.193) + 0.06 * Math.cos(i * 0.37)
      fill(768 + i, 0, 1, 512, 'rgb(' + [255 * q, 225 * q, 201 * q] + ')')
    }
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 10; j++)
        bloom(789 + i * 43, 18 + j * 51 + i % 2 * 19, 14, '#ffefce81', 5)

    const sky = g.createLinearGradient(0, 768, 0, 1024)
    sky.addColorStop(0, '#60889b')
    sky.addColorStop(0.52, '#ffe1ac')
    sky.addColorStop(0.53, '#73919b')
    sky.addColorStop(1, '#334951')
    fill(512, 768, 256, 256, sky)
    g.fillStyle = '#fff3d0'
    g.beginPath()
    g.arc(677, 865, 16, 0, 2 * Math.PI)
    g.fill()
    for (let i = 0; i < 240; i++) {
      const x = 512 + rand() * 256
      fill(x, 903 + rand() * 118, 3 + rand() * 14, 2, Math.abs(x - 670) < 17 ? '#ffdea2' : '#b6dbc85c')
      fill(x, 900, 4, -(5 + rand() * (10 + Math.abs(x - 674) / 3)), '#344942')
    }
    for (let i = 0; i < 256; i++)
      fill(768 + i, 768, 1, 256, 'hsl(46 44% ' + (88 + Math.cos(i / 5) * 9) + '%)')
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 7; j++) bloom(790 + i * 42, 787 + j * 36, 13, '#ffffff88')
    // Pale wall tile with a narrow patterned border, and smaller floor tiles.
    fill(768, 896, 256, 128, '#9bafab')
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++) {
        const x = 768 + i * 16, y = 896 + j * 16
        fill(x + 1, y + 1, 15, 15, 'hsl(166 26% ' + (79 + 9 * rand()) + '%)')
        fill(x + 1, y + 1, 15, 1, '#ecfaf3')
        if (j === 1) {
          fill(x + 1, y + 1, 15, 15, '#367a78')
          bloom(x + 8, y + 8, 7, '#cce4d6', 4)
          fill(x + 7, y + 7, 2, 2, '#f8dfaa')
        }
        for (let k = 0; k < 4; k++) fill(x + 129 + k % 2 * 8, y + 1 + Math.floor(k / 2) * 8,
          7, 7, 'hsl(175 19% ' + (38 + 27 * rand()) + '%)')
      }
    const pixels = g.getImageData(0, 0, 1024, 1024)
    const data = pixels.data
    for (let i = 0; i < data.length; i += 4) {
      const n = (rand() - 0.5) * 24
      for (let j = 0; j < 3; j++) data[i + j] += n
    }
    g.putImageData(pixels, 0, 0)
  })
}
