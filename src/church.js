import * as T from 'three'
import {
  churchPoint,
  churchAxis,
  churchBase,
  drainLine, drainRadius, pier,
  crossPost, crossArms, plaque,
  stepRun, stepHalf,
  naveCentre as centre,
  naveRadius,
  altar,
  apseRadius,
  memorial,
  porchStart,
  stepRise,
  treads,
  porchLevel,
} from './churchPlan.js'
const { PI, sin, cos, abs, sqrt } = Math
const chalk = 0xe8e7e2,
  shade = 0xc4c3bc,
  edge = 0xf2f1ec,
  reveal = 0x95918b,
  sill = 0x8c8271
const gold = 0xe9b957,
  claret = 0x722c2b,
  copper = 0x5a3026,
  iron = 0x413831

// Profiles estimated from the 2011 porch and apse views. All plan dimensions
// and heights are in metres. Frames take a horizontal outward normal angle.
export function parish({
  scene,
  frame,
  rod,
  cable,
  tops,
  H,
  assets,
  season,
  Batch,
  overcast,
  plants,
  roadLookup,
}) {
  const { local } = frame(1204.8, churchBase, 425.6, churchAxis)
  const surfaces = new Batch(),
    masonry = new Batch()
  let seed = 23983780
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  // The elevation drawings run left to right along each face. Reverse
  // their winding for the outward shadow bias on the plaster.
  const face = (pts, col, batch = surfaces) =>
    batch.face(pts, col, null, pts.length === 3 ? [0, 2, 1] : [0, 2, 1, 0, 3, 2])
  const band = (a, b, c, d, col, batch) => face([a, b, c, d], col, batch)
  const panel = (u, w, a) => {
    const P = (x, y, d = 0) => local(u + d * cos(a) - x * sin(a), y, w + d * sin(a) + x * cos(a))
    const sheet = (x, y, r, h, d, col) =>
      band(P(x - r, y, d), P(x + r, y, d), P(x + r, y + h, d), P(x - r, y + h, d), col)
    const trim = (x, y, r, h, d, thick, col) => {
      sheet(x, y, r, h, d + thick, col)
      for (const s of [-r, r])
        band(P(x + s, y, d), P(x + s, y + h, d), P(x + s, y + h, d + thick), P(x + s, y, d + thick), col)
      for (const b of [y, y + h])
        band(P(x - r, b, d), P(x + r, b, d), P(x + r, b, d + thick), P(x - r, b, d + thick), col)
    }
    // Both arched recesses and the open porch use the same stepped mouldings.
    function arch(x, y, r, span, d, colour, thick = 0, steps = 18) {
      function p(i, r0, z) {
        return P(x + r0 * cos((i * PI) / steps), y + r0 * sin((i * PI) / steps), z)
      }
      for (let i = 0; i < steps; i++) {
        const a = p(i, r, d),
          b = p(i + 1, r, d)
        if (!span) face([a, b, P(x, y, d)], colour)
        else band(a, b, p(i + 1, r + span, d), p(i, r + span, d), colour)
        if (thick) band(a, b, p(i + 1, r, d - thick), p(i, r, d - thick), colour)
      }
    }
    function recess(x, base, head, r, d) {
      sheet(x, base, r, head - base, d, 0xdbdad5)
      arch(x, head, r, 0, d, 0xd6d4ce)
      // The upper lip of the whitewash shades the inset most at its crown.
      const rim = (j, inset) => {
        const a = j * PI / 18, radius = r - inset * (.18 + .82 * sin(a))
        return P(x + radius * cos(a), head + radius * sin(a), d + .006)
      }
      for (let j = 0; j < 18; j++)
        band(rim(j, .074), rim(j + 1, .074), rim(j + 1, 0), rim(j, 0), 0xafada5)
      arch(x, head, r, 0.08, d + 0.077, edge, 0.075)
      for (const sign of [-1, 1]) trim(x + sign * (r + 0.044), base, 0.044, head - base, d, 0.078, chalk)
    }
    function opening(x, base, height, width, d = 0.035, kind = 'window') {
      const r = width / 2,
        head = base + height - r,
        door = kind === 'door'
      const fill = (r, off, col) => {
        sheet(x, base, r, head - base, d + off, col)
        arch(x, head, r, 0, d + off, col)
      }
      fill(r + 0.045, 0, reveal)
      fill(r, 0.014, 0x312828)
      fill(r - 0.036, 0.021, door ? 0x542f24 : 0x303c42)
      if (!door) {
        sheet(x - r * 0.22, base + 0.034, r * 0.46, head - base - 0.035, d + 0.025, 0x47565e)
        sheet(x + 0.046, base + 0.023, 0.01, head - base, d + 0.029, iron)
      } else {
        const half = r * 0.5
        for (const sign of [-1, 1])
          for (const [b, t] of [
            [base + 0.18, 0.54],
            [base + 0.92, head - base - 1.03],
          ]) {
            const cx = x + sign * half
            trim(cx, b, half - 0.091, t, d + 0.022, 0.026, 0x683d2c)
            sheet(cx, b + 0.044, half - 0.127, t - 0.094, d + 0.053, 0x47241c)
          }
        sheet(x, base, 0.016, head - base, d + 0.063, iron)
        const handle = h => P(x - .092, base + h, d + .105)
        for (const h of [.98, 1.25]) rod(P(x - .092, base + h, d + .021), handle(h), .025, 0x98754c)
        rod(handle(.98), handle(1.25), .027, 0x98754c)
      }
      arch(x, head, r + 0.023, 0.067, d + 0.118, shade, 0.1)
      arch(x, head, r + 0.086, 0.039, d + 0.157, edge, 0.06)
      for (const sign of [-1, 1]) trim(x + sign * (r + 0.075), head - 0.04, 0.09, 0.064, d, 0.127, shade)
      if (kind === 'drum') {
        // The narrow lights under the gold dome have white splayed sills,
        // visible from the road as pale wedges below the dark frames.
        const foot = s => P(x + s * (r + .048), base - .302, d + .124)
        const top = s => P(x + s * r, base, d + .024)
        const back = s => P(x + s * (r + .048), base - .302, -.018)
        band(foot(-1), foot(1), top(1), top(-1), edge)
        band(back(-1), back(1), foot(1), foot(-1), shade)
        for (const s of [-1, 1]) band(back(s), P(x + s * r, base, -.018), top(s), foot(s), shade)
      } else trim(x, base - 0.052, r + 0.05, 0.052, d, 0.13, sill)
    }
    return { P, sheet, trim, arch, recess, opening }
  }
  function pipe(P, x, y) {
    const line = drainLine(P, x, y)
    for (let i = 1; i < line.length; i++) rod(line[i - 1], line[i], drainRadius, copper)
    for (let k = 1; k < y - 0.3; k += 1.66) rod(P(x, k, 0.06), P(x, k, 0.33), 0.039, iron)
  }
  function plinth(f, half) {
    f.sheet(0, -1.02, half, 2.02, 0, 0x575248)
    for (let j = -3; j < 6; j++) {
      let y = -0.42 + j * 0.232
      for (let x = -half; x < half;) {
        const w = Math.min(half - x, 0.25 + rand() * 0.46)
        const col = new T.Color([0x8c8881, 0x96877b, 0x746e68, 0x9d958b, 0x797474][Math.floor(rand() * 5)])
        const point = (x, y) => f.P(x, y + rand() * 0.024, 0.017 + 0.017 * rand())
        band(
          point(x + 0.012, y),
          point(x + w, y),
          point(x + w, y + 0.207),
          point(x + 0.012, y + 0.207),
          col,
          masonry,
        )
        x += w
      }
    }
    f.trim(0, 0.976, half, 0.064, 0, 0.074, 0x7b756a)
    f.trim(0, 1.039, half, 0.293, 0, 0.048, shade)
    f.trim(0, 1.332, half, 0.054, 0, 0.071, 0xb7b4ab)
  }
  // Four scalloped wall heads support a radial standing-seam roof.
  const archHeight = (t) =>
    8.47 + 1.79 * sqrt(Math.max(0, 1 - t * t)) + 1.21 * Math.pow(Math.max(0, 1 - (t / 0.456) ** 2), 0.72)
  for (let i = 0; i < 4; i++) {
    const a = PI * 0.5 * i,
      side = i % 2,
      r = side ? 5.98 : naveRadius,
      half = side ? naveRadius : 5.98
    const F = panel(centre + cos(a) * r, sin(a) * r, a)
    const { P, opening, recess } = F
    plinth(F, half)
    F.sheet(0, 1.01, half, 7.46, 0, chalk)
    for (let j = 0; j < 56; j++) {
      const segment = (n, kind) => {
        const t = n / 28 - 1,
          h = archHeight(t)
        switch (kind) {
          case 0:
            return P(t * half, 8.47)
          case 1:
            return P(t * half, h)
          case 2:
            return P(t * (half + 0.17), h + 0.015, 0.17)
          case 3:
            return P(t * (half + 0.17), h + 0.15, 0.17)
          case 4:
            return P(t * 3.15, 11.84, 3.15 - r)
          case 5:
            return P(t * 1.71, 12.08, 1.71 - r)
        }
      }
      for (let k = 0; k < 5; k++) {
        const batch = k >= 3 ? tops : surfaces
        band(
          segment(j, k),
          segment(j + 1, k),
          segment(j + 1, k + 1),
          segment(j, k + 1),
          [chalk, shade, copper, claret, 0x812e2c][k],
          batch,
        )
      }
      if (j % 3 === 0) rod(segment(j, 3), segment(j, 4), 0.019, copper)
    }
    for (const x of [-4.13, 4.13]) {
      recess(x, 1.407, 7.38, 1.016, 0.016)
      opening(x, 7.04, 0.768, 0.265)
    }
    // Above the apse and west gable only the head of the middle
    // recess shows. The long walls have the same arch down to the plinth.
    recess(0, side ? 1.39 : 7.52, 7.87, 2.262, 0.016)
    if (i === 0) opening(4.02, 1.45, 2.88, 1.02, 0.063, 'door')
    else opening(0, 8.84, 0.616, 0.228)
    if (side) {
      opening(0, 1.16, 3.32, 1.76, 0.064, 'door')
      for (const x of [-0.84, 0, 0.84]) opening(x, 5.16, x === 0 ? 1.16 : 0.98, 0.324)
      for (const x of [-0.59, 0, 0.59]) opening(x, 7.05, x === 0 ? 0.68 : 0.53, 0.204)
      for (let k of [-1, 1]) pipe(P, k * (half - 0.119), 8.537)
    }
  }

  // The lower west volume has its own gable and a second, open
  // porch. Recesses below the eaves are blind except for the centre group.
  const west = panel(-8.6, 0, PI)
  function gable(start, end, width, low, high) {
    for (const side of [-1, 1]) {
      const p = (t, x) => local(x, high - t * (high - low), side * width * t)
      band(p(0, start), p(1, start), p(1, end), p(0, end), 0x78352c, tops)
      for (const u of [start, end]) rod(p(0, u), p(1, u), 0.105, copper)
      for (let t = start + 0.31; t < end; t += 0.488) rod(p(0, t), p(1, t), 0.021, copper)
      rod(p(1, start), p(1, end), 0.086, copper)
    }
  }
  gable(-8.98, -3.4, 5.93, 6.41, 8.7)
  plinth(west, 5.69)
  west.sheet(0, 1.02, 5.69, 5.48, 0, chalk)
  face([west.P(-5.69, 6.48), west.P(5.69, 6.48), west.P(0, 8.68)], chalk)
  for (const side of [-1, 1]) {
    const f = panel(-6.1, side * 5.69, (side * PI) / 2)
    plinth(f, 2.5)
    f.sheet(0, 1, 2.5, 5.42, 0, chalk)
    f.opening(0, 2.99, 2.11, 0.4)
    pipe(west.P, side * 5.6, 6.38)
    west.recess(3.98 * side, 1.41, 4.91, 1.135, 0.016)
    west.recess(3.98 * side, 2.68, 4.96, 0.316, 0.059)
  }
  west.recess(0, 3.52, 6.19, 1.58, 0.023)
  west.opening(0, porchLevel, 3.65, 1.79, 0.139, 'door')
  for (const x of [-0.682, 0, 0.682]) west.opening(x, 5.67, x === 0 ? 1.34 : 0.8, 0.29, 0.068)
  const porch = panel(-11.538, 0, PI)
  const { box } = frame(1204.8, churchBase, 425.6, churchAxis)
  // Side reveals and the semicircular soffit between the columns.
  for (const sign of [-1, 1]) {
    box(pier.u, 0.82, sign * pier.w, pier.width, 1.68, pier.depth, 0xd7d4cd)
    rod(local(pier.u, 1.637, sign * pier.w), local(pier.u, 2.88, sign * pier.w), pier.radius, chalk)
    box(pier.u, 3.142, sign * pier.w, pier.width, 0.64, pier.depth, chalk)
  }
  function vault(f, r, half, base, peak) {
    const { P } = f
    const roof = (x) => peak - (abs(x) / half) * (peak - base)
    function at(i, h) {
      const angle = (i / 32) * PI,
        x = r * cos(angle)
      return P(x, h ? roof(x) : 3.43 + sin(angle) * r)
    }
    for (let i = 0; i < 32; i++) band(at(i, 0), at(i + 1, 0), at(i + 1, 1), at(i, 1), chalk)
    f.arch(0, 3.43, r, 0.104, 0.108, shade, 0.94, 32)
    f.arch(0, 3.43, r + 0.115, 0.163, 0.168, edge, 0.16, 32)
    for (const s of [-1, 1]) {
      const p = (x, h) => P(s * x, h ? roof(x) : 3.43)
      band(p(r, 0), p(half, 0), p(half, 1), p(r, 1), chalk)
    }
  }
  vault(porch, 1.079, 2.036, 4.73, 5.94)
  for (const sign of [-1, 1]) vault(panel(-9.577, 2.036 * sign, (sign * PI) / 2), 0.978, 1.959, 4.75, 4.75)
  gable(-11.792, -8.54, 2.277, 4.662, 5.994)
  porch.opening(0, 5.15, 0.423, 0.248, 0.019)
  // Open bell cote. Bells hang below a timber headstock on the ridge.
  for (const side of [-1, 1]) {
    const f = panel(-10.13 + side * 0.71, 0, side < 0 ? PI : 0)
    function opening(g, half, r) {
      for (const j of [-1, 1]) g.sheet(j * (half + r) * 0.5, 5.54, (half - r) * 0.5, 0.93, 0, chalk)
      const p = (k, top) => g.P(r * cos((k * PI) / 22), top ? 7.365 : 6.47 + r * sin((k * PI) / 22))
      for (let k = 0; k < 22; k++) band(p(k, 0), p(k + 1, 0), p(k + 1, 1), p(k, 1), chalk)
      for (const j of [-1, 1]) g.sheet(j * (half + r) * 0.5, 6.47, (half - r) * 0.5, 0.895, 0, chalk)
      g.arch(0, 6.47, r, 0.079, 0.014, edge, 0.16)
    }
    opening(f, 1.01, 0.47)
    face([f.P(-1.01, 7.34), f.P(1.01, 7.34), f.P(0, 7.93)], chalk)
    const g = panel(-10.13, side * 1.01, (PI / 2) * side)
    opening(g, 0.71, 0.301)
  }
  gable(-11.06, -9.212, 1.311, 7.28, 8.08)
  box(-10.13, 6.904, 0, 1.44, 0.094, 0.119, 0x473628)
  rod(local(-10.13, 6.89, 0), local(-10.13, 6.426, 0), 0.03, iron)
  for (const [y, r] of [
    [6.346, 0.097],
    [6.278, 0.161],
    [6.158, 0.208],
    [6.06, 0.244],
    [6.018, 0.285],
    [5.966, 0.323],
    [5.79, 0.042],
  ]) {
    rod(local(-10.13, y, 0), local(-10.13, y + (y < 5.8 ? 0.22 : 0.124), 0), r, 0x624e32)
  }
  for (let i = 0; i < treads; i++) {
    const x = porchStart + i * stepRun,
      h = (i + 1) * stepRise
    const end = i === treads - 1 ? -8.566 : x + stepRun
    const centre = (x + end) / 2
    for (const sign of [-1, 1]) {
      const mid = sign * stepHalf / 2
      box(centre, h / 2 - 0.121, mid, end - x, h + 0.103, stepHalf, 0x766d62)
      box(centre - 0.006, h - 0.035, mid, end - x + 0.016, 0.07, stepHalf, i % 2 ? 0x9e988f : 0xa49b8c)
    }
  }

  // Cylindrical drums, moulded string courses and staggered masonry.
  function cylinder(u, r, base, top, col, half = false) {
    const n = half ? 48 : 80
    const p = (i, h) => local(u + r * cos((i * PI) / 48 - PI / 2), h, r * sin((i * PI) / 48 - PI / 2))
    const q = (i, h) => (half ? p(i, h) : local(u + r * cos((2 * i * PI) / n), h, r * sin((2 * i * PI) / n)))
    for (let j = 0; j < n; j++) band(q(j, base), q(j + 1, base), q(j + 1, top), q(j, top), col)
  }
  function rings(u, r, y, half) {
    let last = r
    for (const [dr, h, c] of [
      [0.05, 0.082, shade],
      [0.097, 0.048, edge],
      [0.175, 0.14, chalk],
      [0.214, 0.038, sill],
      [0.214, 0.091, copper],
      [0.031, 0.048, shade],
    ]) {
      const n = half ? 48 : 88
      const p = (j, d, b) =>
        local(
          u + d * cos((j * (half ? PI : 2 * PI)) / n - PI / 2),
          b,
          d * sin((j * (half ? PI : 2 * PI)) / n - PI / 2),
        )
      for (let i = 0; i < n; i++)
        band(p(i, last, y), p(i + 1, last, y), p(i + 1, r + dr, y + h), p(i, r + dr, y + h), c)
      last = r + dr
      y += h
    }
  }
  cylinder(altar, apseRadius, 1.02, 7.06, chalk, true)
  for (let j = 0; j < 28; j++) {
    const a = ((j + 0.5) * PI) / 28 - PI / 2
    const r = apseRadius * cos(PI / 56)
    plinth(panel(altar + cos(a) * r, r * sin(a), a), apseRadius * sin(PI / 56) + 0.004)
  }
  for (const i of [-1.5, -0.5, 0.5, 1.5]) {
    const a = i * PI * 0.235
    panel(altar + apseRadius * cos(a), apseRadius * sin(a), a).opening(0, 4.55, 1.535, 0.451, 0.011)
  }
  rings(altar, apseRadius, 6.811, true)
  cylinder(centre, 2.896, 11.61, 12.02, 0x7a3932)
  cylinder(centre, 2.815, 11.97, 15.187, chalk)
  for (let j = 0; j < 10; j++) {
    const a = (2 * PI * j) / 10
    panel(centre + 2.815 * cos(a), 2.815 * sin(a), a).opening(0, 12.91, 1.382, 0.376, 0.017, 'drum')
  }
  rings(centre, 2.815, 14.905, false)

  // A sheet-metal skin with diagonal joints. Reflected skylight and
  // a low tree line shift in the curved panels as the viewer moves.
  const gilding = new T.ShaderMaterial({
    uniforms: { season, overcast, grain: { value: assets.concrete_wall_004 } },
    vertexShader: `
      varying vec3 N,W; varying vec2 panel;
      void main(){
        W=(modelMatrix*vec4(position,1.)).xyz;
        N=mat3(modelMatrix)*normal;
        panel=uv;
        gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);
      }`,
    fragmentShader: `
      varying vec3 N,W; varying vec2 panel;uniform vec3 season;
      uniform sampler2D grain; uniform float overcast;
      void main(){
        // A straight-jointed apron below the diagonal courses.
        vec2 diag=vec2(panel.x+panel.y,panel.y-panel.x);
        vec2 aa=fwidth(diag);
        vec2 tile=panel.y < 1. ? panel : diag;
        vec2 inset=.5-abs(fract(tile)-.5);
        float joint=min(abs(panel.y-1.),min(inset.x,inset.y));
        float scale=max(aa.x,aa.y);
        float mask=1.-smoothstep(.06,.79,scale);
        float seams=1.-smoothstep(.005,.016+.51*scale,joint);
        float fleck=fract(sin(dot(floor(tile),vec2(14.672,41.163)))*21378.157);
        vec3 T=texture2D(grain,panel*.12).rgb;
        vec3 n=normalize(N+vec3(.032,.025,-.018)*mask*(fleck-.5)+.08*(T-.38));
        vec3 ray=reflect(normalize(W-cameraPosition),n);
        float shine=pow(max(0.,dot(ray,sunRay)),32.)*(1.-.86*overcast);
        float sky=smoothstep(-.21,.32,ray.y+.21*(T.g-.3));
        float edge=pow(1.-max(dot(-normalize(W-cameraPosition),n),0.),4.);
        vec3 colour=mix(vec3(.154,.087,.022),vec3(.914,.536,.157),sky);
        colour*=.64+.62*max(0.,dot(n,sunRay))+.42*(T.g-.26);
        colour+=vec3(1.02,.86,.621)*(shine*1.47+edge*.54);
        colour*=(1.+(fleck-.5)*.179*mask)*(1.-.62*mask*seams);
        colour=mix(colour,colour*vec3(.85,.92,1.21)+.058,overcast);
        colour=mix(colour,vec3(.77,.84,.9),season.z*smoothstep(.6,.95,n.y+.1*T.g));
        gl_FragColor=vec4(colour,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  function dome(u, y, profile, half = false) {
    const geo = new T.LatheGeometry(
      profile.map((p) => new T.Vector2(...p)),
      half ? 64 : 96,
      0,
      half ? PI : 2 * PI,
    )
    // Count sheets along the curve, not by the number of points picked
    // to describe it. The apse spans only a half circle.
    const courses = [0]
    for (let j = 1; j < profile.length; j++) {
      const [r, h] = profile[j], [prev, low] = profile[j - 1]
      courses.push(courses[j - 1] + Math.hypot(r - prev, h - low) / .36)
    }
    const uv = geo.attributes.uv
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, uv.getX(i) * (half ? 31 : 50), courses[i % profile.length])
    const mesh = new T.Mesh(geo, gilding)
    mesh.rotation.y = -churchAxis
    mesh.position.copy(local(u, y, 0))
    mesh.castShadow = true
    scene.add(mesh)
  }
  dome(centre, 15.29, [
    [2.895, 0],
    [2.862, 0.427],
    [2.778, 0.812],
    [2.561, 1.294],
    [2.332, 1.602],
    [1.946, 1.992],
    [1.52, 2.289],
    [1.012, 2.519],
    [0.613, 2.704],
    [0.338, 2.935],
    [0.198, 3.229],
    [0.09, 3.706],
    [0.02, 3.899],
  ])
  dome(
    altar,
    7.206,
    [
      [3.586, 0],
      [3.46, 0.409],
      [3.18, 0.919],
      [2.862, 1.335],
      [2.381, 1.741],
      [1.82, 2.087],
      [1.28, 2.34],
      [0.535, 2.51],
      [0, 2.58],
    ],
    true,
  )
  const cross = (x, y, w) => local(centre + x, y, w)
  const spindle = (a, b, r) => rod(cross(...a), cross(...b), r, gold)
  spindle([0, 18.889, 0], [0, 21.367, 0], 0.054)
  for (const [y, r] of [
    [19.07, 0.158],
    [19.29, 0.118],
    [19.53, 0.075],
    [21.35, 0.105],
  ]) {
    spindle([0, y - 0.099, 0], [0, y + 0.099, 0], r)
  }
  for (const [y, r] of [
    [20.786, 0.69],
    [21.144, 0.332],
  ]) {
    spindle([0, y, -r], [0, y, r], 0.054)
    for (const sign of [-1, 1]) {
      spindle([0, y - 0.144, sign * r], [0, y + 0.144, sign * r], 0.054)
      spindle([0, y, sign * (r - 0.062)], [0, y, sign * (r + 0.144)], 0.046)
    }
  }
  for (let j = 0; j < 40; j++) {
    const p = (i) => [0, 20.406 + 0.423 * sin((PI * i) / 20), 0.423 * cos((PI * i) / 20)]
    spindle(p(j), p(j + 1), 0.023)
  }
  spindle([0, 19.945, -0.41], [0, 20.163, 0.41], 0.033)
  for (let j = 0; j < 4; j++) {
    const a = PI / 4 + (PI * j) / 2
    cable(local(centre, 20.74, 0), local(centre + 2.643 * cos(a), 16.45, 2.643 * sin(a)), 0x746b5f)
  }

  const [mu, mw] = memorial
  const [wx, wz] = churchPoint(mu, mw),
    b = H(wx, wz) - churchBase
  const stick = (x, y, X, Y, r, c = 0x774422) => rod(local(mu, b + y, mw + x), local(mu, b + Y, mw + X), r, c)
  box(mu, b - 0.024, mw, 1.173, 0.361, 1.404, 0x766860)
  box(mu, b + 0.152, mw, 1.18, 0.067, 1.41, 0x918d84)
  for (const sign of [-1, 1]) {
    box(mu, b + 0.229, mw + 0.664 * sign, 1.186, 0.098, 0.08, 0x676259)
    box(mu + sign * 0.558, b + 0.229, mw, 0.08, 0.098, 1.379, 0x675f52)
  }
  for (let j = 0; j < 38; j++) {
    const x = mu + rand() * 0.86 - 0.41,
      z = mw + rand() * 1.14 - 0.57
    const h = b + 0.23 + 0.29 * rand()
    rod(local(x, b + 0.176, z), local(x, h, z), 0.012, 0x53632b)
    for (let i = 0; i < 3; i++) {
      const sign = i % 2 === 0 ? 1 : -1
      rod(local(x, h - 0.071, z), local(x + 0.05 * sign, h - 0.038, z + 0.059 * i - 0.05), 0.025, 0x3f6421)
    }
    rod(local(x, h, z), local(x, h + 0.057, z), 0.04, [0xf0dfac, 0xdf762d, 0xb64037][j % 3])
  }
  const fitting = ([u, y, w, width, height, depth], color) => box(mu + u, b + y, mw + w, width, height, depth, color)
  fitting(crossPost, 0x885431)
  fitting(crossArms[0], 0x86512d)
  fitting(crossArms[1], 0x805031)
  stick(-1.126, 1.78, 0, 2.62, 0.042, iron)
  stick(1.126, 1.78, 0, 2.62, 0.042, iron)
  stick(-0.306, 0.754, 0.298, 1.005, 0.069)
  fitting(plaque, 0x383331)
  for (let j = 0; j < 4; j++)
    box(mu + 0.132, b + 1.63 - j * 0.081, mw + 0.513, 0.011, 0.012, 0.46 - rand() * 0.18, 0xb49e79)

  // Low regrowth in the opening between the raised drive and the lake.
  for (const [x, z, h, type] of [
    [1178.82, 406.35, 8.56, 2],
    [1185.1, 396.4, 11.84, 2],
    [1178.39, 392.22, 9.69, 2],
    [1182.06, 409.12, 8.83, -1],
    [1187.15, 415.82, 10.97, 2],
    [1185, 393.2, 10.5, -2],
    [1189.2, 393.6, 10.1, 2],
    [1192, 395.1, 8.5, 3],
    [1180.8, 410.5, 9.03, -2],
    [1190, 405.3, 11.3, -3],
    [1189, 400.3, 10.5, 1],
    [1193.4, 395.8, 8.94, -1],
    [1188, 415.7, 12.1, -1],
    [1189.1, 402.1, 9.27, 0],
    [1171.75, 406.46, 9.54, 2],
    [1194.7, 399, 7, 1],
    [1187.5, 419, 12, -2],
    [1186, 414.6, 9.3, 3],
    [1184, 417.1, 8.7, -3],
    [1186, 428.8, 12.9, 2],
    [1189, 434, 9.58, -3],
    [1230.8, 452.6, 10.3, 2],
    [1211, 412, 8.1, 1],
  ])
    if (!roadLookup.blocked(x, z, null, 0.48)) plants.trees.push([x, z, h, type])
  for (let j = 0; j < 6900; j++) {
    const x = 1114 + rand() * 80,
      z = 339 + rand() * 121
    const verge = z - 321.2 - (x - 1081.6) * 0.7738
    if (z > 394 && z < 410 && Math.abs(x - 1177 + Math.max(0,z-399)*.22) < 1.55) continue
    if (verge < 2.45 || H(x, z) < 12.6 || roadLookup.blocked(x, z, null, 0.12)) continue
    const s = sin(0.59 * x) + cos(0.23 * z) + sin(x * 0.11 - z * 0.17)
    if (verge > 8 && s > 1.21 && rand() < 0.12)
      plants.shrubs.push(
        x,
        H(x, z),
        z,
        0.51 + rand() * 1.68,
        4 + Math.floor(rand() * 4),
        rand(),
        rand(),
        rand(),
      )
    else plants.meadow.push(x, H(x, z), z, 0.17 + rand() * 0.65)
    if (j % 24 === 0) plants.flowers.push(x, H(x, z), z, 0.42 + 0.39 * rand())
  }
  function plaster(batch, texture, isRock) {
    const m = batch.finish(scene, null, {}, true).material
    m.customProgramCacheKey = () => (isRock ? 'churchBase' : 'churchWall')
    m.onBeforeCompile = (s) => {
      s.uniforms.skin = { value: texture }
      s.vertexShader =
        'varying vec3 churchPos;\n' +
        s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nchurchPos=position;')
      s.fragmentShader =
        'varying vec3 churchPos; uniform sampler2D skin;\n' +
        s.fragmentShader.replace(
          '#include <color_fragment>',
          `
      #include <color_fragment>
      vec3 st=churchPos;
      vec2 uvChurch=vec2(st.x+.513*st.z,st.y+.08*st.x);
      float dirt=texture2D(skin,uvChurch*.21).g;
      float grain=texture2D(skin,vec2(st.z-.496*st.x,st.y)*.84).r;
      diffuseColor.rgb*=${isRock ? 'clamp(.24+1.85*dirt+2.07*grain,.41,1.54)' : 'clamp(.845+.311*dirt+.166*grain,.78,1.117)'};
      float contact=1.-smoothstep(26.36,28.3,st.y+grain);
      diffuseColor.rgb*=1.-contact*.31-.123*max(0.,sin(st.x*.6+st.z*.9))*dirt;
      vec2 pos=st.xz-vec2(1204.8,425.6);
      vec2 dp=vec2(dot(pos,vec2(.58736,.80933)),dot(pos,vec2(-.80933,.58736)));
      float strip=abs(dp.y);
      float porchShade=(1.-smoothstep(1.56,2.94,strip))*smoothstep(-11.33,-8.36,dp.x)*(1.-smoothstep(-8.36,-7.84,dp.x));
      float streak=texture2D(skin,vec2(uvChurch.x*.62,st.y*.097)).g;
      float along=1.-smoothstep(.08,1.3,abs(strip-5.6));
      diffuseColor.rgb*=.957+.149*grain-.53*porchShade*(1.-smoothstep(30.76,32.3,st.y));
      diffuseColor.rgb*=1.-.206*along*streak-.093*contact*(1.-dirt);
     `,
        )
    }
  }
  plaster(masonry, assets.rocky_gravel, true)
  plaster(surfaces, assets.concrete_wall_004, false)
}
