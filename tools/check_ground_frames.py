import sys,shutil,statistics
from pathlib import Path
from pointer import ignore_real_mouse
from game_start import loaded
from profile_walk import serve
from playwright.sync_api import sync_playwright

if sys.argv[1]=='instrument':
    for path,old,new in [
       ('src/world.js','const profile = window.walkProfiler','window.probe ??= {renderer,scene,camera,cover,H,Frustum:T.Frustum,Matrix:T.Matrix4,Perspective:T.PerspectiveCamera,load:()=>new T.TextureLoader().loadAsync("/plain.png")}; const profile = window.walkProfiler'),
       ('src/verges.js','  return vergeVisibility(patches, tiles, season)',r"""
  window.roadProbe={patches,tiles,season,mat,vergeVisibility}
  const compiled=mat.onBeforeCompile
  mat.onBeforeCompile=function(s,r){
    compiled.call(this,s,r)
    if(window.baseGrass) {
      s.vertexShader=s.vertexShader.replace("if(flower && !spire && season.y>.5){gl_Position=vec4(2.,2.,2.,1.);return;}","")
      s.fragmentShader=s.fragmentShader.replace("||season.z>.5||","||(!spire && v.y<.75 && season.y>.5)||season.z>.5||")
    }
  }
  return vergeVisibility(patches, tiles, season)"""),
       ('src/landscape.js','    return mat\n  })',r"""    const compile=mat.onBeforeCompile
    mat.onBeforeCompile=(s,r)=>{
      compile(s,r)
      if(window.baseGround){
        for(const [original,alt] of [["  vec4 coverWeights(float id) {\n    return vec4(float(abs(id-1.)<.46),float(abs(id-11.)<.49),\n                float((id>3.5 && id<6.5) || id>11.5),float(abs(id-7.)<.46 || (id>8.5 && id<10.5)));\n  }\n  vec4 coverAt(vec2 p) {\n    // Always sample the original grid, including on the edge of a shortcut.\n    float id=textureLod(cover,p,0.).r*255.;\n    return coverWeights(id>127.5?id-128.:id);\n  }\n  vec4 groundWeights(vec2 uv, vec2 m, vec2 grain) {\n    // markCover in the Pages build reserves the high bit for interiors.\n    // The original PNG has no flags and follows the full path everywhere.\n    float id=texture2D(cover,uv).r*255.;\n    if(id>127.5)return coverWeights(id-128.);\n    vec2 stray=sin(m.yx*.43+2.1*sin(m*.17))+.55*sin(m.yx*1.37+1.7*sin(m*.61));\n    uv+=(clamp(grain-.75,-.6,.6)*.36+stray*.85)/5600.;\n    vec2 dim=vec2(textureSize(cover,0));\n    vec2 pos=uv*dim-.5;\n    vec2 centre=(floor(pos)+.5)/dim;\n    vec2 w=fract(pos);\n    vec2 d=1./dim;\n    return mix(\n      mix(coverAt(centre),coverAt(centre+vec2(d.x,0.)),w.x),\n      mix(coverAt(centre+vec2(0.,d.y)),coverAt(centre+d),w.x),\n      w.y);\n  }","  vec4 coverWeights(vec2 p) {\n    float id=texture2D(cover,p).r*255.;\n    return vec4(float(abs(id-1.)<.46),float(abs(id-11.)<.49),\n                float((id>3.5 && id<6.5) || id>11.5),float(abs(id-7.)<.46 || (id>8.5 && id<10.5)));\n  }\n  vec4 groundWeights(vec2 uv) {\n    vec2 dim=vec2(textureSize(cover,0));\n    vec2 pos=uv*dim-.5;\n    vec2 centre=(floor(pos)+.5)/dim;\n    vec2 w=fract(pos);\n    vec2 d=1./dim;\n    return mix(\n      mix(coverWeights(centre),coverWeights(centre+vec2(d.x,0.)),w.x),\n      mix(coverWeights(centre+vec2(0.,d.y)),coverWeights(centre+d),w.x),\n      w.y);\n  }"],["      vec4 covered=groundWeights(vMapUv,m,grassGrain.rb);\n","      // The map of the ground cover has square cells. Its borders wander a metre or so to either side.\n      vec2 stray=sin(m.yx*.43+2.1*sin(m*.17))+.55*sin(m.yx*1.37+1.7*sin(m*.61));\n      vec4 covered=groundWeights(vMapUv+(clamp(grassGrain.rb-.75,-.6,.6)*.36+stray*.85)/5600.);\n"],["    float fresh=0.;\n    vec3 ochre=mix(vec3(.2,.137,.1),vec3(.36,.27,.225),noise(p*6.1));\n    if(autumn>0.){\n      fresh=autumn*smoothstep(.1,.5,leafy+.2*noise(p*.23));\n      ochre=mix(ochre,mix(vec3(.50,.25,.045),vec3(.72,.46,.055),noise(p*.9+3.)),fresh);\n    }\n","    float fresh=autumn*smoothstep(.1,.5,leafy+.2*noise(p*.23));\n    vec3 ochre=mix(mix(vec3(.2,.137,.1),vec3(.36,.27,.225),noise(p*6.1)),mix(vec3(.50,.25,.045),vec3(.72,.46,.055),noise(p*.9+3.)),fresh);\n"],["          float flecks=away<45.?mix(.5,noise(town*1.3),1.-smoothstep(20.,45.,away)):.5;\n          diffuseColor.rgb=mix(diffuseColor.rgb,leaves*(.72+.88*flecks),beyond*hides);","          diffuseColor.rgb=mix(diffuseColor.rgb,leaves*(.72+.88*mix(.5,noise(town*1.3),1.-smoothstep(20.,45.,away))),beyond*hides);"]]){
          if(!s.fragmentShader.includes(original))throw Error('Cannot replace '+original.slice(0,32))
          s.fragmentShader=s.fragmentShader.replace(original,()=>alt)
        }
        window.replaced=(window.replaced||0)+1
      }
    }
    return mat
  })"""),
       ('src/landscape.js','  return { samples, ...terrainMeshes','  window.landProbe={grounds,tex:draft.uniforms.cover}; return { samples, ...terrainMeshes')]:
        f=Path(path); s=f.read_text()
        assert s.count(old)==1
        f.write_text(s.replace(old,new))
    sys.exit(0)

url=serve('dist')
survey="""() => {
 const {Frustum,Matrix,Perspective,H}=window.probe
 const {patches,tiles,season,vergeVisibility}=window.roadProbe
 const items=patches.map(p=>({geometry:p.geometry})), check=vergeVisibility(items,tiles,season)
 const c=new Perspective(72,920/540,.08,6300), v=new Frustum(), m=new Matrix()
 let views=0,all=0,kept=0,submits=0,drawn=0,roots=0
 for(let x=-900;x<=1800;x+=75)for(let z=-1500;z<=900;z+=75){
   c.position.set(x,H(x,z)+1.65,z)
   check(c)
   for(let a=0;a<8;a++){
     c.rotation.y=a*Math.PI/4
     c.updateMatrixWorld()
     v.setFromProjectionMatrix(m.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse))
     views++
     for(let i=0;i<items.length;i++){
       const g=items[i].geometry
       if(g.boundingSphere.distanceToPoint(c.position)>142||!patches[i].intersectsFrustum(v))continue
       submits++
       all+=g.attributes.base.count
       if(items[i].visible){drawn++;kept+=g.attributes.base.count}
       else if(a===0){
        const b=tiles[i].base
        for(let k=0;k<b.length;k+=4)if((x-b[k])**2+(z-b[k+2])**2<=142**2)roots++
       }
     }
   }
 }
 if(roots)throw Error('Missed '+roots);return {views,all,kept,submits,drawn,roots}
}"""
trial="""async() => {
const {renderer:r,scene,camera:cam}=window.probe
const g=r.getContext(), one=new Uint8Array(4)
const {grounds,tex}=window.landProbe
const c=window.probe.cover
if(!window.plainCover){
 const p=await window.probe.load()
 Object.assign(p,{format:c.format,minFilter:c.minFilter,magFilter:c.magFilter,generateMipmaps:false})
 window.plainCover=p
}
const {patches,tiles,season,mat,vergeVisibility}=window.roadProbe
const kept=patches.map(p=>p.visible)
const prior=patches.map(p=>p.geometry.boundingSphere.distanceToPoint(cam.position)<=142)
const cards=[],grass=[]
for(const mesh of scene.children){
 if(mesh.material?.userData?.streetObjects && mesh.geometry?.attributes?.treeLimit && mesh.renderOrder===1)cards.push(mesh)
 if(mesh.name==='field' && mesh.geometry?.boundingSphere)grass.push([mesh.geometry.boundingSphere,mesh.geometry.boundingSphere.center.clone()])
}
function draw(before,all,vegetation=before) {
  if(!!window.baseGround!==before){
    window.baseGround=before
    for(const m of grounds){
      if(before)m.defines.BASE_GROUND=1
      else delete m.defines.BASE_GROUND
      m.needsUpdate=true
    }
  }
  if(!!window.baseGrass!==vegetation){
    window.baseGrass=vegetation
    if(vegetation)mat.defines.BASE_GRASS=1
    else delete mat.defines.BASE_GRASS
    mat.needsUpdate=true
  }
  patches.forEach((p,i)=>p.visible=vegetation?prior[i]:kept[i])
  tex.value=before?window.plainCover:c
  for(const m of cards)m.renderOrder=vegetation?0:1
  for(const [s,centre] of grass)if(vegetation)s.center.set(0,0,0);else s.center.copy(centre)
  const pixels=all?new Uint8Array(4*g.drawingBufferWidth*g.drawingBufferHeight):one
  const start=performance.now()
  r.render(scene,cam)
  g.readPixels(0,0,all?g.drawingBufferWidth:1,all?g.drawingBufferHeight:1,g.RGBA,g.UNSIGNED_BYTE,pixels)
  const ms=performance.now()-start
  return all?pixels:[ms,r.info.render.triangles,r.info.render.calls]
}
for(let i=0;i<6;i++)draw(i%2===0,false)
const before=draw(true,true), ground=draw(false,true,true), after=draw(false,true)
function diff(a,b){
 let sum=0,max=0,changed=0
 for(let i=0;i<a.length;i+=4){
  let d=0
  for(let j=0;j<4;j++)d=Math.max(d,Math.abs(a[i+j]-b[i+j]))
  if(d)changed++
  sum+=d;max=Math.max(max,d)
 }
 return {sum,max,changed}
}
const changed={season:season.value.toArray(),terrain:diff(before,ground),vegetation:diff(ground,after),replaced:window.replaced,grass:grass.length,cards:cards.length}
const samples=[[],[]]
for(let i=0;i<5;i++)for(const j of [0,1,1,0])samples[j].push(draw(!j,false))
draw(false,false)
return {samples,changed,position:cam.position.toArray(),size:[g.drawingBufferWidth,g.drawingBufferHeight],gpu:g.getParameter(g.getExtension("WEBGL_debug_renderer_info").UNMASKED_RENDERER_WEBGL)}
}"""
with sync_playwright() as pw:
    br=pw.chromium.launch(headless=True, executable_path=shutil.which("google-chrome"),args=['--mute-audio','--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    page=br.new_page(viewport={'width':920,'height':540},device_scale_factor=1,has_touch=True,is_mobile=True)
    ignore_real_mouse(page)
    page.set_default_timeout(420000)
    errors=[]
    page.on("pageerror",lambda e: errors.append(str(e)[:300]))
    page.on("console",lambda m: errors.append(m.text[:400]) if m.type=='error' and 'Shader Error' in m.text else None)
    page.add_init_script('window.checkShaders=true')
    for i,view in enumerate(['61.13567325,29.84790184,317.1,12,62','61.12220847,29.88232697,111.8,4,72','61.1246997,29.8606068,337,5,74']):
        print('Autumn view',view)
        if i==0:
            page.goto(url+'?lang=en&season=autumn&time=daytime&sky=clear#walk='+view)
            loaded(page,timeout=420000)
            print('Road survey',page.evaluate(survey))
        else: page.evaluate('v=>location.hash="walk="+v',view)
        page.wait_for_function("h=>{const v=JSON.parse(render_game_to_text());return window.probe&&v.mode==='walk'&&Math.abs(v.heading-h)<.1}",arg=float(view.split(',')[2]))
        page.evaluate('async()=>{for(let j=0;j<5;j++)await new Promise(requestAnimationFrame)}')
        print('Frame errors',errors[:3])
        info=page.evaluate(trial)
        samples=info.pop('samples')
        print('Frame context',info)
        for j,rows in enumerate(samples):
            print('Frame before' if j==0 else 'Frame after',list(map(statistics.median,zip(*rows))),[round(r[0],1) for r in rows])
    br.close()
    assert not errors, errors[:4]
