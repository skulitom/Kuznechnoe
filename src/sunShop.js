import { redBrick, shopGlass } from './photoPaint.js'
import { reflections, sunPane } from './sunGlass.js'
import { shopAngle, shopPoint, landingSteps, posts, curb, shopRails, rearStoop } from './shopPlan.js'
import { doorX, leaf } from './sunPlan.js'
import { installSunShop } from './sunInterior.js'
import { onTrim } from './spatialBatches.js'

function signArt(surface) {
  return surface(768, 384, (g, W, h) => {
    const bg = g.createLinearGradient(0, 0, 0, h)
    bg.addColorStop(0, '#bbb598')
    bg.addColorStop(0.19, '#f4eccb')
    bg.addColorStop(0.85, '#fbf1d3')
    bg.addColorStop(1, '#d7caa3')
    g.fillStyle = bg
    g.fillRect(0, 0, W, h)
    g.translate(384, 192)
    for (let j = 0; j < 36; j++) {
      g.fillStyle = j % 2 ? '#f3c232' : '#e0ac29'
      g.beginPath()
      g.moveTo(-13.6, 128)
      g.lineTo(7, j % 2 ? 188 : 172)
      g.lineTo(12, 129)
      g.fill()
      g.rotate(Math.PI / 18)
    }
    g.strokeStyle = '#c59a21'
    g.lineWidth = 8
    g.fillStyle = '#ffe965'
    g.beginPath()
    g.arc(0, 0, 144, 0, Math.PI * 2)
    g.fill()
    g.stroke()
    g.fillStyle = '#912e1c'
    g.fillRect(-384, -63, 768, 126)
    g.font = 'italic 900 114px Arial'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.lineWidth = 8
    g.strokeStyle = '#431a11'
    g.strokeText('СОЛНЫШКО', 3, 7, 740)
    g.fillStyle = '#ffe362'
    g.fillText('СОЛНЫШКО', 0, 1, 740)
  })
}
export function finishBrickwork(brick, scene, surface, assets) {
  const walls = brick.finish(scene, redBrick(surface, assets), {}, true)
  walls.material.bumpMap = assets.concrete_wall_004
  walls.material.bumpScale = 0.058
  walls.material.emissive.setHex(0x39241a)
}

// The shuttered shop is entered from the other side. The back leaf
// stays shut, with the steel frame and hood fixed to the outside brick.
function serviceDoor(box, tube, base, roof, local) {
  const { u, wall, width, steps } = rearStoop
  const iron = 0x413b35, zinc = 0x969388
  let back = 0
  for (const [out, level] of steps) {
    const y = level - base, mid = wall - (back + out) / 2
    const underside = y - .066, bottom = -.92
    box(u, (underside + bottom) / 2, mid, width - .046, underside - bottom, out - back, 0x777066)
    box(u, y - .033, mid - .012, width, .066, out - back + .024, 0xb1a999)
    back = out
  }
  box(u, -.029, wall - .117, 1.346, .062, .247, zinc)
  box(u, 1.061, wall - .064, 1.25, 2.14, .134, iron)
  box(u, 1.046, wall - .146, 1.125, 2.064, .041, 0x625e4e)
  for (const x of [u - .61, u + .61]) box(x, 1.066, wall - .139, .082, 2.128, .092, 0x514e41)
  for (const y of [.31, 1.76]) box(u - .561, y, wall - .183, .045, .165, .051, zinc)
  box(u, .177, wall - .173, 1.113, .302, .017, 0x4c473d)
  box(u + .43, 1.071, wall - .175, .104, .29, .021, iron)
  for (const h of [.995, 1.147]) tube([u + .43, h, wall - .18], [u + .43, h, wall - .25], .018, zinc)
  tube([u + .43, .99, wall - .25], [u + .43, 1.152, wall - .25], .019, zinc)

  // Turned-down edge and two knee braces under the existing hood.
  box(u, 2.249, wall - .486, 1.84, .124, 1.057, 0x48493b)
  roof?.awning(local, u, 2.311, wall - .486, 1.84, 1.057)
  box(u, 2.247, wall - 1.018, 1.87, .147, .044, zinc)
  for (const x of [u - .767, u + .767]) {
    box(x, 1.916, wall - .031, .094, .548, .071, iron)
    box(x, 2.158, wall - .464, .067, .066, .912, iron)
    tube([x, 1.7, wall - .052], [x, 2.146, wall - .792], .027, iron)
  }
}

// A pair of pipes tied into brick piers on either side of the shop entrance.
function forecourt({ box, local, tube, brick, solid, ground }) {
  const iron = 0x333537, strap = 0x53504a, edge = 0x736357
  for (const [i, u] of posts.entries()) {
    const y = ground(u, curb)
    box(u, y + .041, curb, .538, .194, .538, 0x65534a)
    box(u, y + .143, curb, .544, .028, .544, 0x89796b)
    // Two bricks around each face. Turn the bond at the corners and
    // start on a different part of the same brickwork at each pier.
    const corners = [[-1, 1], [1, 1], [1, -1], [-1, -1]]
    const corner = (j, h, r) => {
      const [x, z] = corners[j % 4]
      return [u + x * r, y + h, curb + z * r]
    }
    const at = (j, h, r) => local(...corner(j, h, r))
    const x = (i % 4) / 4, low = (i % 3) * .3
    for (let j = 0; j < 4; j++) {
      const l = x + j / 8, r = l + .125
      brick.face([at(j, .15, .254), at(j + 1, .15, .254), at(j + 1, .99, .254), at(j, .99, .254)],
        0xffffff, [l, low, r, low, r, low + .275, l, low + .275])
      solid.face([at(j, 1.04, .308), at(j + 1, 1.04, .308), local(u, y + 1.144, curb)], 0x615044, null, [0, 1, 2])
      // Raised folded seams along the hips of the sheet metal cap.
      tube(corner(j, 1.04, .308), [u, y + 1.144, curb], .007, 0x85715b)
    }
    box(u, y + .952, curb, .532, .077, .532, 0x704430)
    box(u, y + .996, curb, .581, .032, .581, 0x392f2a)
    box(u, y + 1.024, curb, .614, .039, .614, 0x503e31)
    box(u, y + 1.008, curb, .629, .013, .629, edge)
  }

  // Both sections meeting at a bend use the same upright. At a pier
  // the pipes instead terminate in sockets fixed to the brick faces.
  let last
  for (const [from, to, inside = []] of shopRails) {
    let previous
    for (const [u, w] of [from, ...inside.map(x => [x, curb]), to]) {
      const y = ground(u, w), pier = w === curb && posts.includes(u)
      if (!pier && (last?.u !== u || last.w !== w)) {
        const pole = (a, b, r, tint) => tube([u, y + a, w], [u, y + b, w], r, tint)
        pole(-.12, .831, .031, iron)
        pole(-.04, .113, .061, 0x665b52)
        pole(.109, .139, .044, strap)
        pole(.823, .847, .039, edge)
      }
      function socket(side, h) {
        if (!pier) return [u, y + h, w]
        box(u + side * .26, y + h, w, .024, .118, .096, iron)
        const at = (d, offset = 0) => [u + side * d, y + h + offset, w]
        tube(at(.27), at(.321), .034, strap)
        for (const dy of [-.046, .046]) tube(at(.271, dy), at(.279, dy), .007, edge)
        return at(.297)
      }
      if (previous) for (const h of [.23, .802]) tube(previous(1, h), socket(-1, h), .023, iron)
      last = { u, w }
      previous = socket
    }
  }
}

export function sunShop({ brick, glass, frame, rod, H, tops, scene, solid, surface, assets, Batch, season, apron }) {
  const [x, z] = shopPoint(0, 0)
  const base = 28.01
  const { local, box } = frame(x, base, z, shopAngle)
  const sign = new Batch(),
    tin = new Batch()
  const cream = 0xd4ccc0,
    grey = 0x9c9a92,
    trim = 0x58483e,
    dark = 0x28272a,
    pipe = 0x504a43
  const tube = (a, b, r = 0.021, c = pipe) => rod(local(...a), local(...b), r, c)
  const roof = 0x504a26
  const face = (l, r, y, t, d) =>
    [
      [l, y, d],
      [r, y, d],
      [r, t, d],
      [l, t, d],
    ].map((v) => local(...v))
  function panel(a, b, h, eaveLength) {
    const [u, w] = a,
      [v, s] = b,
      reps = Math.hypot(u - v, w - s) / 4.16
    brick.face([local(u, -0.296, w), local(v, -0.296, s), local(v, h, s), local(u, h, w)], 0xffffff, [
      0,
      0,
      reps,
      0,
      reps,
      (h + 0.296) / 3.08,
      0,
      (h + 0.296) / 3.08,
    ])
    const turn = Math.atan2(s - w, v - u)
    const { box } = frame(...local(u, 0, w), shopAngle + turn)
    box(reps * 2.08, -1.178, -0.052, reps * 4.16 + 0.045, 1.791, 0.189, 0x423329)
    box(reps * 2.08, -0.285, -0.01, reps * 4.16 + 0.045, 0.057, 0.158, 0x694736)
    const lintel = eaveLength ?? reps * 4.16
    if (lintel) box(lintel * 0.5, h - 0.069, 0.004, lintel + 0.184, 0.152, 0.186, 0x784433)
  }
  const eave = 5.611
  panel([0, 0], [doorX - leaf, 0], eave, 8.28)
  panel([doorX + leaf, 0], [12, 0], eave, 0)
  brick.face(face(doorX - leaf, doorX + leaf, 2.33, eave, 0), 0xffffff,
    [0, 0.8526, 0.36, 0.8526, 0.36, 1.918, 0, 1.918])
  panel([12, 0], [12, -8.65], eave, 0)
  panel([12, -8.65], [0, -8.65], eave)
  panel([0, -8.65], [0, 0], eave)
  // The shallow profiled roof runs behind a taller cross gable over the door.
  const ridge = 7.161
  function foldedSheet(pts, folds, col, crest, slope) {
    // The walker still crosses one smooth plane. Fold the visible sheet
    // into shallow trapezoids without a separate cylinder over each seam.
    const corners = pts.map(p => local(...p))
    tops.roof?.face(corners, undefined, true, 0, undefined, slope)
    const [a, b, c, d] = corners
    let low = a, high = d
    function strip(t, lift, tint) {
      const l = a.clone().lerp(b, t), h = d.clone().lerp(c, t)
      l.y += lift
      h.y += lift
      tin.face([low, l, h, high], tint)
      low = l
      high = h
    }
    for (let i = 0; i < folds; i++) {
      strip((i + .16) / folds, .016, col)
      strip((i + .29) / folds, .016, crest)
      strip((i + .45) / folds, 0, col)
      strip((i + 1) / folds, 0, col)
    }
  }
  for (const [u, w, width, depth] of [[4.065, -4.315, 8.73, 7.186], [10.32, -7.341, 3.96, 1.12]])
    tops.roof?.face([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => local(u + i * width / 2, ridge + .05, w + j * depth / 2)))
  for (const [edge, back] of [
    [0.44, false],
    [-9.09, true],
  ]) {
    // The front apron stops at the return of the brick gable.
    const end = back ? 12.29 : 8.36
    const toe = eave - 0.136
    foldedSheet(
      [
        [-0.31, toe, edge],
        [end, toe, edge],
        [end, ridge, edge + (back ? 1.22 : -1.22)],
        [-0.31, ridge, edge + (back ? 1.22 : -1.22)],
      ],
      back ? 119 : 82, roof, 0x655d37,
      // Too steep for hands to pull up on, but it carries whoever comes down it from the flat top.
      1.5,
    )
    const mid = (end - .31) / 2, out = back ? -1 : 1
    // Box gutter with a rolled lip and straps back to the wall.
    box(mid, toe - .049, edge, end + .31, .114, .156, 0x35382c)
    box(mid, toe, edge + out * .075, end + .33, .031, .032, 0x6a6855)
    for (let a = .57; a < end; a += 1.46)
      box(a, toe - .103, edge - out * .18, .048, .046, .524, 0x4b473c)
  }
  for (const u of [-0.015, 12.015])
    tin.face(
      [
        [u, eave - 0.144, u > 0 ? -6.748 : 0.443],
        [u, eave - 0.144, -9.092],
        [u, ridge, -7.88],
        [u, ridge, u > 0 ? -6.748 : -0.781],
      ].map((p) => local(...p)),
      roof,
    )
  box(4.065, ridge, -4.315, 8.73, 0.101, 7.186, 0x49492f)
  box(10.32, ridge, -7.341, 3.96, 0.101, 1.12, 0x49492f)
  const peak = 8.711
  brick.face(face(8.36, 12, 5.582, 7.11, 0.017), 0xffffff, [0, 0, 0.875, 0, 0.875, 0.496, 0, 0.496])
  brick.face(
    [local(8.36, 7.109, 0.017), local(12, 7.109, 0.017), local(10.18, peak, 0.017)],
    0xffffff,
    [0, 0.496, 0.875, 0.496, 0.437, 1.101],
    [0, 1, 2],
  )
  // Close the back of the high roof where it meets the flat top.
  brick.face(
    [local(8.36, ridge, -6.8), local(10.18, peak, -6.8), local(12, ridge, -6.8)],
    0xffffff,
    [0, 0.5, 0.437, 1.0, 0.875, 0.5],
    [0, 1, 2],
  )
  for (const u of [8.36, 12]) {
    const depth = u > 10 ? -6.807 : -0.842
    brick.face(
      [local(u, 5.61, 0), local(u, 5.61, depth), local(u, 7.114, depth), local(u, 7.114, 0)],
      0xffffff,
      [0, 0, -depth / 4.16, 0, -depth / 4.16, 0.5, 0, 0.5],
    )
    const a = 10.18 + (u - 10.18) * 1.124
    tin.face([local(u, 6.906, 0), local(a, 6.906, 0), local(a, 6.906, depth), local(u, 6.906, depth)], 0x625e56)
    foldedSheet(
      [
        [a, 6.906, 0.382],
        [a, 6.906, -6.84],
        [10.18, peak + 0.083, -6.84],
        [10.18, peak + 0.083, 0.382],
      ],
      66, 0x62605c, 0x82837f,
    )
    // Fold down the gable verge and turn the hem back under the sheet.
    const edge = (w, drop) => [local(a, 6.906 - drop, w), local(10.18, peak + .083 - drop, w)]
    tin.face([...edge(.382, -.018), ...edge(.382, .119).reverse()], 0x787976)
    tin.face([...edge(.382, .119), ...edge(.312, .119).reverse()], 0x504f48)
  }
  box(10.18, peak + 0.11, -3.228, 0.135, 0.103, 7.265, 0x908e81)
  // Sashes have depth, metal lintels and a slightly projecting drip edge.
  function windowAt(start, angle, u, y, width, h, style, pane) {
    const { local: pt, box } = frame(...local(...start), shopAngle + angle)
    const l = u - width / 2,
      r = u + width / 2
    const uv = (u * .127) % 1
    if (style !== 'shut') {
      glass.face([pt(l, y, .04), pt(r, y, .04), pt(r, y + h, .04), pt(l, y + h, .04)], 0xffffff,
        pane == null ? reflections(uv, .03, uv + .36, .974) : sunPane(pane))
    }
    for (const a of [l, r]) {
      box(a, y + h / 2, .046, .115, h + .12, .112, trim)
      box(a, y + h / 2, .081, .067, h + .074, .114, cream)
    }
    for (const b of [y, y + h]) box(u, b, .069, width, .072, .128, cream)
    box(u, y - .044, .116, width + .185, .072, .252, grey)
    if (pane != null && style !== 'open') {
      // Turn one course of the existing red brick sheet on end above
      // the window. Wrap its edges back into the wall and shade the soffit.
      const a = l - .131, b = r + .131, bottom = y + h + .043, top = bottom + .211
      const left = pt(a, bottom, .103), right = pt(b, bottom, .103)
      const tl = pt(a, top, .103), tr = pt(b, top, .103)
      const v = Math.round((b - a) / .077) / 40
      brick.face([left, right, tr, tl], 0xfff4eb, [0, 0, 0, v, 1 / 16, v, 1 / 16, 0])
      for (const x of [a, b])
        solid.face([pt(x, bottom, 0), pt(x, bottom, .103), pt(x, top, .103), pt(x, top, 0)], 0x823e2a)
      solid.face([tl, tr, pt(b, top, 0), pt(a, top, 0)], 0x924831)
      solid.face([left, right, pt(b, bottom, 0), pt(a, bottom, 0)], 0x58382b)
      box(u, y - .083, .229, width + .189, .03, .029, 0x79796e)
    }
    if (style === 'shut' || style === 'open') {
      box(u, y + h + 0.132, 0.128, width + 0.233, 0.276, 0.213, cream)
      // In the winter view the middle blind stops just below the roll.
      // The tracks continue to the sill even on that open bay.
      for (const k of [-1, 1]) {
        box(u + k * (width / 2 - .012), y + h / 2, .172, .072, h + .04, .104, 0xaca99f)
        box(u + k * (width / 2 - .004), y + h / 2, .224, .041, h + .028, .016, cream)
        box(u + k * (width / 2 + .084), y + h + .132, .235, .043, .264, .019, 0x96948b)
      }
      if (style === 'open') {
        box(u, y + h / 2, .071, .052, h, .094, cream)
        box(u, y + h * .663, .076, width, .047, .094, cream)
      }
      const drop = style === 'shut' ? h + 0.026 : 0.232
      box(u, y + h - drop * 0.5, 0.164, width - 0.016, drop, 0.052, 0xc7c4bb)
      for (let i = 0; i < drop / 0.057; i++)
        box(u, y + h - i * 0.057, 0.192, width - 0.022, 0.009, 0.008, 0xa5a29a)
      box(u, y + h - drop, .176, width - .08, .036, .086, 0x89877f)
      for (const k of [-1, 1]) box(u + k * .442, y + h - drop, .221, .114, .024, .024, 0x63625d)
    } else if (style === 'high') {
      box(u, y + h * .61, .077, width, .046, .108, cream)
      if (pane != null) box(u, y + h * .305, .071, .042, h * .61, .091, cream)
    }
  }
  const lowerSill = .538, lowerHeight = 1.604, upperSill = 3.535
  const front = (...p) => windowAt([0, 0, 0], 0, ...p)
  for (const [j, u] of [2.32, 4.91, 7.424].entries()) {
    front(u, lowerSill, 1.545, lowerHeight, j === 1 ? 'open' : 'shut', j === 1 ? 6 : null)
    front(u, upperSill, 0.813, 1.61, 'high', j)
  }
  front(10.115, upperSill, 0.759, 1.61, 'high', 3)
  front(10.115, 5.754, 0.672, 1.526, 'fixed', 1)
  for (const [i, u] of [1.926, 6.371].entries()) {
    windowAt([12, 0, 0], -Math.PI * 0.5, u, 3.51, 0.841, 1.61, 'high', 3 - i * 2)
    windowAt([12, 0, 0], -Math.PI * 0.5, u, 0.716, 0.888, 1.792, 'fixed', 4 + i)
  }
  // On the rear wall the middle ground-floor bay is the service door.
  for (const u of [1.7, 4.3, 9.64]) {
    if (u !== 4.3) windowAt([12, 0, -8.65], Math.PI, u, .758, .901, 1.47, 'high')
    windowAt([12, 0, -8.65], Math.PI, u, 3.56, .901, 1.47, 'high')
  }
  for (const u of [2.06, 6.52]) windowAt([0, 0, -8.65], Math.PI * 0.5, u, 3.51, 0.84, 1.61, 'high')
  serviceDoor(box, tube, base, tops.roof, local)
  const u = doorX
  for (const side of [-1, 1]) {
    box(u + side * (leaf + 0.055), 1.17, 0.033, 0.119, 2.38, 0.135, trim)
    box(u + side * (leaf + 0.021), 1.16, 0.103, 0.069, 2.32, 0.075, cream)
  }
  box(u, 2.377, 0.134, 1.648, 0.193, 0.173, cream)
  box(u, 2.529, 0.153, 0.332, 0.09, 0.241, 0xeddcbe)

  // Broad shallow steps with one return rail on either side.
  for (const [i, [depth, height]] of landingSteps.entries()) {
    const h = height - base
    const back = i ? landingSteps[i - 1][0] : 0
    box(u, h - 0.334, (depth + back) / 2, 2.798, 0.65, depth - back, 0x8e8274)
    box(u, h - 0.031, depth - 0.164, 2.833, 0.062, 0.361, 0xb7a99a)
    box(u, h - 0.049, depth + 0.016, 2.835, 0.018, 0.019, 0x67574c)
    if (!i) box(u, h - 0.021, 0.482, 2.829, 0.043, 0.984, 0xaf9e8d)
    apron.face(
      [
        local(8.513, h + 0.005, back),
        local(8.513, h + 0.005, depth + 0.012),
        local(11.318, h + 0.005, depth + 0.012),
        local(11.318, h + 0.005, back),
      ],
      0xcabeb1,
      [0, 0, 0, 0.475, 1, 0.475, 1, 0],
    )
    for (const a of [8.554, 11.29]) {
      box(a, h + 0.385, depth - 0.065, 0.038, 0.811, 0.038, dark)
      box(a, h + .024, depth - .065, .103, .046, .103, 0x4a4846)
      if (i) {
        const [prev, level] = landingSteps[i - 1]
        for (const lift of [.306, .795])
          tube([a, h + lift, depth - .065], [a, level - base + lift, prev - .065], lift > .7 ? .024 : .014, dark)
      }
      else {
        box(a, h + 0.79, 0.593, 0.051, 0.052, 1.171, dark)
        for (let j = 0; j < 6; j++) box(a, h + 0.375, 0.126 + j * 0.177, 0.021, 0.816, 0.021, dark)
      }
    }
  }
  // Shallow metal canopy on brackets with a corrugated front edge.
  const cy = (v) => 2.775 - v * 0.161
  const canopy = [
    [8.025, cy(0), 0], [11.815, cy(0), 0],
    [11.815, cy(1.839), 1.839], [8.025, cy(1.839), 1.839],
  ]
  foldedSheet(canopy, 43, 0x66665d, 0x92928c)
  tops.roof.face(canopy.map(p => local(...p)), undefined, false, 0.016)
  tops.roof.ledges?.push([local(8.025, cy(1.85), 1.85), local(11.815, cy(1.85), 1.85)])
  box(9.92, cy(1.82) - 0.054, 1.796, 3.796, 0.106, 0.065, 0x4c4b43)
  // Fold the sheet down over both ends. Carry the braces through to
  // the wall plates rather than leaving their lower ends in mid-air.
  for (const x of [8.025, 11.815]) {
    const edge = (v, h) => local(x, cy(v) - h, v)
    tin.face([edge(0, 0), edge(0, .107), edge(1.839, .107), edge(1.839, 0)], 0x585850)
  }
  for (const a of [8.477, 11.563]) {
    box(a, 2.298, .032, .118, .854, .073, dark)
    for (const y of [1.922, 2.596]) tube([a, y, .068], [a, y, .087], .018, grey)
    tube([a, 1.956, .06], [a, cy(1.34) - .064, 1.34], .037, dark)
    tube([a, cy(0) - .064, 0], [a, cy(1.8) - .064, 1.8], .039, dark)
  }
  // White roller boxes, the sun sign, a small security camera and conduit.
  // Fit the casing between the top of the rollers and the upstairs drips.
  const lower = lowerSill + lowerHeight + .291, upper = upperSill - .098
  box(6.04, (lower + upper) / 2, .088, 2.178, upper - lower, .188, 0x655842)
  sign.face(face(4.969, 7.111, lower + .016, upper - .016, .188), 0xffffff, [0, 0, 1, 0, 1, 1, 0, 1])
  for (const edge of [lower, upper]) box(6.04, edge, .114, 2.195, .027, .216, 0x836b49)
  tube([0.052, 2.258, 0.079], [0.78, 2.258, 0.079], 0.019, grey)
  tube([0.78, 2.258, 0.079], [0.78, 2.604, 0.079], 0.019, grey)
  box(0.78, 2.604, 0.174, 0.116, 0.137, 0.289, grey)
  box(0.715, 2.605, 0.341, 0.259, 0.131, 0.161, cream, -0.3)
  box(0.584, 2.606, 0.315, 0.031, 0.093, 0.089, 0x232420)
  // The higher gutter runs along the side wall into the front downpipe.
  tube([12.232, 6.87, -6.85], [12.232, 6.87, 0.382], 0.077, 0x56534d)
  box(12.299, 6.891, -3.234, .033, .027, 7.249, 0x88867d)
  for (let w = -.19; w > -6.85; w -= 1.28)
    box(12.15, 6.805, w, .331, .051, .064, 0x59554e)
  for (const a of [0.178, 11.818]) {
    const high = a > 10
    const bend = high ? 6.442 : 5.138
    const [x, y, z] = high ? [12.232, 6.86, .16] : [a, 5.464, .427]
    tube([x, y, z], [x, y - .134, z], .094, 0x584e43)
    tube([a, -0.464, 0.148], [a, bend, 0.148], 0.059, 0x644336)
    tube([a, bend, 0.148], [x, y - .098, z], 0.061, 0x614036)
    for (let j = 0; j < bend; j += 1.44) box(a, j, 0.106, 0.148, 0.053, 0.246, 0x59352a)
    tube([a, -0.454, 0.148], [a, -0.544, 0.343], 0.061, 0x4a3931)
  }
  forecourt({ box, local, tube, brick, solid, ground: (u, w) => H(...shopPoint(u, w)) - base })
  glass.finish(scene, shopGlass(surface, assets))
  const logo = sign.finish(scene, signArt(surface), onTrim)
  logo.material.emissiveMap = logo.material.map
  logo.material.emissiveIntensity = 0.209
  logo.material.emissive.setHex(0xffffff)
  const sheet = tin.finish(scene, null, {}, true)
  sheet.material.onBeforeCompile = (s) => {
    s.uniforms.snowSeason = season
    s.uniforms.roughMetal = { value: assets.rocky_gravel }
    s.vertexShader =
      'varying vec3 roofPoint;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n roofPoint=position;')
    s.fragmentShader =
      'uniform vec3 snowSeason;uniform sampler2D roughMetal;varying vec3 roofPoint;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         float seam=texture2D(roughMetal,roofPoint.xz*.438).g;
         float drift=texture2D(roughMetal,roofPoint.zx*.094).r;
         float white=roofPoint.y<32.? .806 : roofPoint.y>35.12?.317:.048;
         float frost=smoothstep(.4,.8,.79*seam+.904*drift);
         diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.79,.831,.869)*(.718+.828*seam),snowSeason.z*(white+.15*frost));`,
      )
  }
  return installSunShop(scene, surface)
}
