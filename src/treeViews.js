import * as T from 'three'
import { treeShape } from './treeDetail.js'

// A distant tree is a picture of the solid one that stands there when the walker comes
// close. Each form is photographed from several sides at the start, and the mirrored
// pictures serve the opposite sides. The sheets hold no colours: red is the light on the
// leaves, green the light on the wood and blue the snow or the white of a birch, all as
// square roots, so that far twigs blend the way the screen blends near ones.
const width = 2048, tall = { leafy: 4096, bare: 2304 }
const standing = { views: 5, cell: [292, 512], row: 7 }, sprays = { views: 4, cell: [256, 256] }
export { brightest } from './treeDetail.js'

// The solid shapes in the order of their rows, with a kind that has them.
export const forms = [
  { type: 0, kinds: [0] }, { type: 13, kinds: [.25] }, { type: 1, kinds: [1] }, { type: 11, kinds: [2.5] },
  { type: 2, kinds: [4], sheds: true }, { type: 14, kinds: [4.5], sheds: true },
  { type: 3, kinds: [6], sheds: true }, { type: 12, kinds: [7.25], sheds: true },
  { type: 7, kinds: [8, 9], sheds: true, held: true }, { type: 8, kinds: [8, 9], sheds: true, held: true },
  { type: 9, kinds: [8, 9], sheds: true }, { type: 10, kinds: [12] },
]

// Whole trees come first, those with needles before the others. Their pictures follow one another
// from row to row. The numbers of a kind's two shapes are neighbours.
const upright = 8, needled = 4
const rowsOf = bare => Math.ceil((upright - (bare ? needled : 0)) * standing.views / standing.row)
const spraysFrom = bare => rowsOf(bare) * standing.cell[1]
// The same limits for the shader. Up to there a form is a pine, has needles, is a birch and stands
// on a trunk. Bushes and boughs are the last two.
export const formLimits = { pine: 1.5, needles: 3.5, birch: 5.5, upright: 7.5, bush: 9.5, bough: 10.5 }
// The pictures of a form in one of the sheets: left, bottom, width and height in pixels.
export function cellOf(form, view, bare = false, sort = 0) {
  if (form < upright) {
    const n = (form - (bare ? needled : 0)) * standing.views + view
    return [n % standing.row * standing.cell[0], Math.floor(n / standing.row) * standing.cell[1], ...standing.cell]
  }
  return [(view + sort * sprays.views) * sprays.cell[0], spraysFrom(bare) + (form - upright) * sprays.cell[1], ...sprays.cell]
}
export const viewsOf = form => (form < upright ? standing : sprays).views
export const sheetSize = bare => [width, bare ? tall.bare : tall.leafy]

// How far a shape reaches from its axis, and from where to where in height, in tree heights.
export function frameOf({ attributes: { position } }) {
  let reach = 0, low = Infinity, high = -Infinity
  for (let i = 0; i < position.count; i++) {
    reach = Math.max(reach, Math.hypot(position.getX(i), position.getZ(i)))
    low = Math.min(low, position.getY(i))
    high = Math.max(high, position.getY(i))
  }
  const margin = 0.025 * (high - low)
  return new T.Vector3(reach * 1.05, low - margin, high + margin)
}

// Both the picture and its place follow from the same numbers as the solid tree.
export const viewGLSL = `
  uniform vec3 frames[${forms.length}];
  int formOf(vec4 base,vec4 species){
    float kind=species.x;
    if(kind<7.5)return (kind<.5?0:kind<3.5?2:kind<5.5?4:6)+(fract(kind)>.1?1:0);
    return kind>11.5?11:species.w>=0.?10:base.w<3.?9:8;
  }
  // The corner of the picture that is seen from a side. first.x is its number in the row there.
  vec3 viewAt(float i,float views,vec2 first,vec2 cell){
    i=mod(i+.5,2.*views)-.5;
    float mirrored=step(views-.5,i), n=first.x+floor(i-mirrored*views+.5), row=views>${sprays.views}.5?${standing.row}.:64.;
    float down=floor((n+.5)/row);
    return vec3(cell*vec2(n-down*row,first.y+down),mirrored);
  }
  // The picture goes from one side to the next as the viewer walks round the tree.
  vec3 treeVertex(vec4 base,vec4 species,vec2 corner,float bare,out vec2 spot,out vec2 cell,out vec3 one,out vec3 other,out float between,out float rise){
    float h,wide,a; vec3 foot;
    treePose(base,species,h,wide,a,foot);
    int form=formOf(base,species);
    bool parallel=projectionMatrix[3][3]!=0.;
    vec3 right=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
    vec3 up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
    vec3 dir=parallel?vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]):cameraPosition-foot;

    float views=form<${upright}?${standing.views}.:${sprays.views}.;
    float turn=(atan(dir.z,dir.x+.00001)-a)*views/3.14159265;
    vec2 sheet=vec2(${width}.,bare>.5?${tall.bare}.:${tall.leafy}.);
    cell=(form<${upright}?vec2(${standing.cell.map(n => n + '.')}):vec2(${sprays.cell.map(n => n + '.')}))/sheet;
    vec2 first=form<${upright}?vec2(${standing.views}.*(float(form)-(bare>.5?${needled}.:0.)),0.)
      :vec2(form<11?${sprays.views}.*mod(floor(species.x+.01),2.):0.,float(form-${upright})+(bare>.5?${spraysFrom(true) / sprays.cell[1]}.:${spraysFrom(false) / sprays.cell[1]}.));
    one=viewAt(floor(turn),views,first,cell);
    other=viewAt(floor(turn)+1.,views,first,cell);
    between=smoothstep(.4,.6,fract(turn));

    // Nothing is left of leaves that hang on modelled twigs.
    if(leavesOnly(species.w) && bare>.5){spot=vec2(0.);rise=0.;return base.xyz;}
    vec3 frame=frames[form];
    // A tree top on a modelled trunk has no roots.
    rise=mix(form<${upright} && species.w>1.5?.04:frame.y,frame.z,corner.y);
    spot=vec2(corner.x+.5,(rise-frame.y)/(frame.z-frame.y));
    // Face the eye, but leave distant crowns still while the viewer turns in place. Above or
    // directly beneath a branch the horizontal direction is undefined, so use the camera axis.
    float elevation=dir.y/max(.001,length(dir));
    if(!parallel){
      vec2 axis=vec2(dir.z,-dir.x);
      right.xz=mix(right.xz,axis/max(.001,length(axis)),1.-smoothstep(.3,.9,abs(elevation)));
    }
    vec3 offset=2.*corner.x*frame.x*wide*right+vec3(0.,rise,0.);
    offset+=smoothstep(.3,1.,elevation)*(rise-(form<${upright}?0.:.5*(frame.y+frame.z)))*vec3(up.x,0.,up.z)*.76;
    if(form<${upright})offset.xz+=rise*(species.yz-.5)*.071;
    return foot+h*offset;
  }`

// Take the pictures with the shader of the solid trees. A shape is drawn at twice the size
// of its cell and halved, which smooths the twigs. The leafless ones wait for the first need.
export function treeViews({ vertexShader, fragmentShader, uniforms, shapes, small }) {
  const scale = small ? 0.5 : 1, frames = forms.map(({ type }) => frameOf(treeShape(type, null, true)))
  const target = bare => {
    const [w, h] = sheetSize(bare)
    return new T.WebGLRenderTarget(w * scale, h * scale, {
      depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, anisotropy: small ? 1 : 2,
    })
  }
  const leafy = target(false), bare = target(true), taken = new Set()
  const season = { value: new T.Vector3() }
  const solid = new T.ShaderMaterial({
    side: T.DoubleSide, vertexShader, fragmentShader, defines: { SHEET: 1 },
    uniforms: { ...uniforms, season, overcast: { value: 0 }, breeze: { value: 0 } },
  })
  const h = 12, studio = new T.Scene(), stage = new T.Mesh(new T.BufferGeometry(), solid)
  stage.frustumCulled = false
  studio.add(stage)
  const lens = new T.OrthographicCamera(), eye = new T.Vector3()
  const picture = { value: null }
  const copy = new T.ShaderMaterial({
    depthTest: false, depthWrite: false, blending: T.NoBlending, uniforms: { picture },
    vertexShader: 'varying vec2 at; void main(){at=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: 'uniform sampler2D picture; varying vec2 at; void main(){gl_FragColor=texture2D(picture,at);}',
  })
  const print = new T.Mesh(new T.PlaneGeometry(2, 2), copy), press = new T.Scene().add(print)
  print.frustumCulled = false

  function pose({ type, held }, kind) {
    const source = shapes[type], { position, normal, surface } = source.attributes
    const shape = new T.InstancedBufferGeometry()
    // Three sorts the picture after uploading its corners. A phone can
    // already have let go of them by then. Measure the shared shape once.
    if (!source.boundingSphere) source.computeBoundingSphere()
    shape.boundingSphere = source.boundingSphere
    shape.setIndex(source.index)
    for (const [name, attribute] of Object.entries({ position, normal, surface })) shape.setAttribute(name, attribute)
    // Undo the burial of a trunk and the lift of a bough, so that the shape stands on zero.
    const tall = kind > 7.5 ? h : h * (1 + (kind < 3.5 ? 0.032 : 0.041)) + 0.08
    shape.setAttribute('base', new T.InstancedBufferAttribute(new Float32Array([0, kind > 11.5 ? -0.4 * h : h - tall, 0, tall]), 4))
    shape.setAttribute('species', new T.InstancedBufferAttribute(new Float32Array([kind, 0.5, 0.5, held ? -1 : 0]), 4))
    shape.instanceCount = 1
    return shape
  }
  function* shoot(renderer, sheet, isBare) {
    const scratch = new Map()
    const plate = ([w, d]) => {
      const key = w + 'x' + d
      if (!scratch.has(key)) scratch.set(key, new T.WebGLRenderTarget(w * 2 * scale, d * 2 * scale, { samples: small ? 0 : 4 }))
      return scratch.get(key)
    }
    // The smaller copies are made once, after the last picture.
    sheet.texture.generateMipmaps = false
    sheet.scissorTest = false
    renderer.setRenderTarget(sheet)
    renderer.clear()
    const jobs = forms.flatMap((form, i) => isBare && !form.sheds ? [] : form.kinds.map((kind, sort) => ({ form, i, kind, sort })))
    for (const [n, { form, i, kind, sort }] of jobs.entries()) {
      const { x: reach, y: low, z: high } = frames[i], shape = stage.geometry = pose(form, kind)
      Object.assign(lens, { left: -reach * h, right: reach * h, bottom: low * h, top: high * h, near: 1, far: 8 * h })
      lens.updateProjectionMatrix()
      for (let view = 0; view < viewsOf(i); view++) {
        const angle = view * Math.PI / viewsOf(i), [x, y, w, d] = cellOf(i, view, isBare, sort)
        lens.position.copy(eye.set(Math.cos(angle), 0, Math.sin(angle)).multiplyScalar(4 * h))
        lens.lookAt(0, 0, 0)
        const negative = plate([w, d])
        renderer.setRenderTarget(negative)
        renderer.clear()
        renderer.render(studio, lens)
        sheet.viewport.set(x * scale, y * scale, w * scale, d * scale)
        picture.value = negative.texture
        sheet.texture.generateMipmaps = n === jobs.length - 1 && view === viewsOf(i) - 1
        renderer.setRenderTarget(sheet)
        renderer.render(press, lens)
      }
      // The attributes belong to the shape, so only the numbers of this one go.
      for (const name of ['position', 'normal', 'surface']) shape.deleteAttribute(name)
      shape.setIndex(null)
      shape.dispose()
      if (n + 1 < jobs.length) yield
    }
    for (const plate of scratch.values()) plate.dispose()
  }
  let pending
  // Between two shapes the renderer belongs to the walk again. If the season
  // changes early, finish the same sheet before the first view that needs it.
  function draw(renderer, isBare, shots, all) {
    const target = renderer.getRenderTarget(), clear = renderer.autoClear
    const colour = renderer.getClearColor(new T.Color()), alpha = renderer.getClearAlpha()
    try {
      season.value.set(0, 0, isBare ? 1 : 0)
      renderer.setClearColor(0, 0)
      renderer.autoClear = false
      while (!shots.next().done) if (!all) return
      taken.add(isBare)
      if (isBare) pending = null
    } finally {
      renderer.setRenderTarget(target)
      renderer.setClearColor(colour, alpha)
      renderer.autoClear = clear
    }
  }
  return {
    frames, leafy: leafy.texture, bare: bare.texture,
    // Let the program compile next to the others.
    ask(renderer) {
      const before = renderer.getRenderTarget(), shape = stage.geometry = pose(forms[0], 0)
      renderer.setRenderTarget(leafy)
      renderer.compile(studio, lens)
      renderer.compile(press, lens)
      renderer.setRenderTarget(before)
      return shape
    },
    take(renderer, isBare = false) {
      if (taken.has(isBare)) return false
      const shots = isBare ? pending ?? shoot(renderer, bare, true) : shoot(renderer, leafy, false)
      draw(renderer, isBare, shots, true)
      return true
    },
    prepare(renderer, frame = requestAnimationFrame) {
      if (taken.has(true) || pending) return
      const shots = pending = shoot(renderer, bare, true)
      frame(function next() {
        if (pending !== shots) return
        draw(renderer, true, shots, false)
        if (pending) frame(next)
      })
    },
    // The sheets live on the graphics card alone and go when the browser loses it.
    forget() { pending = null; taken.clear() },
  }
}
