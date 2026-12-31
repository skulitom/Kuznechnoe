// Small relief prints on the shop's existing label sheet. One circle
// covers the end of a tin, with a strip below for the fluting on caps.
const tau = Math.PI * 2
export const metalEnds = ['tin', 'wide']
export const screwTops = { jar: 8, glass: 21, milk: 36, pet: 32, snap: 32 }

function ring(c, r, thickness, color, x = 0, y = 0, stretch = 1) {
  c.beginPath()
  c.ellipse(x, y, r, r * stretch, 0, 0, tau)
  c.lineWidth = thickness
  c.strokeStyle = color
  c.stroke()
}

function pressed(c, r) {
  ring(c, r, 3, '#626259')
  ring(c, r, 2, '#fafbef', -.7, -.9)
}

function metal(c, kind) {
  const steel = c.createLinearGradient(-54, -12, 53, 24)
  for (const [i, tone] of ['#999b92', '#f7f7ec', '#afb2a8', '#d3d7ce', '#878d86'].entries())
    steel.addColorStop(i / 4, tone)
  c.fillStyle = steel
  c.fillRect(-66, -66, 132, 132)
  pressed(c, 59)
  pressed(c, 55)
  if (kind === 'can') {
    c.fillRect(-66, 64, 132, 34)
    c.fillStyle = '#767a72'
    c.beginPath()
    c.ellipse(0, 25, 22, 18, 0, 0, tau)
    c.fill()
    ring(c, 21, 2.5, '#fafafa', 0, 26, .84)
    ring(c, 18, 2, '#41443c', 0, 25, .85)
  } else {
    pressed(c, 48)
    pressed(c, 37)
  }

  // A raised oval pull ring, its shadow and the rivet at the hinge.
  c.scale(kind === 'wide' ? .8 : 1, kind === 'wide' ? .8 : 1)
  ring(c, 13, 9, '#54574e', 1, -9, 1.4)
  ring(c, 13, 7, '#f7f6e9', 0, -11, 1.4)
  ring(c, 13, 3, '#b9bdb1', 0, -11, 1.4)
  ring(c, 5, 6, '#4f504a', 0, 11)
  ring(c, 3, 6, '#eceee2', -1, 10)
}

// The instance tint supplies the colour of the cap and its tamper band.
function closure(c, teeth) {
  const light = c.createLinearGradient(-42, -50, 52, 65)
  light.addColorStop(0, '#fff')
  light.addColorStop(.48, '#e6e6e6')
  light.addColorStop(1, '#acacac')
  c.fillStyle = light
  c.fillRect(-66, -66, 132, 132)
  ring(c, 54, 4, '#929292')
  ring(c, 54, 2.5, '#fff', 0, 1.7)
  ring(c, 61, 2, '#fff')
  c.fillStyle = '#d6d6d6'
  c.fillRect(-66, 64, 132, 34)
  for (let i = 0; i < teeth; i++) {
    const x = i * 128 / teeth - 64
    c.fillStyle = '#929292'
    c.fillRect(x, 67, 1.7, 25)
    c.fillStyle = '#fff'
    c.fillRect(x + 1.7, 67, 1.1, 25)
  }
  c.fillStyle = '#fff'
  c.fillRect(-66, 64, 132, 3)
  c.fillStyle = '#737373'
  c.fillRect(-66, 89, 132, 3)
}

// Use a two-pixel gutter so the shelf tickets never bleed into a lid.
export function paintEnd(c, kind, x, y, size) {
  c.save()
  c.translate(x + size / 2, y + size / 2)
  c.scale(size / 128, size / 128)
  if (kind in screwTops) {
    closure(c, screwTops[kind])
    if (kind === 'snap') {
      c.rotate(.47)
      for (const [dy, colour] of [[2, '#858585'], [-1, '#fff']]) {
        ring(c, 16, 3.6, colour, 0, dy, 1.58)
        c.beginPath()
        c.moveTo(0, dy - 25)
        c.bezierCurveTo(-11, dy - 3, 11, dy + 3, 0, dy + 25)
        c.stroke()
      }
    }
  } else metal(c, kind)
  c.restore()
}
