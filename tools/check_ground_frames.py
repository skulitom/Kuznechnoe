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
       ('src/stretches.js','    const { index, attributes: { position } } = geometry, room =','    if(window.baseGround && ground && geometry.userData.full && geometry.index !== geometry.userData.full)return null; const { index, attributes: { position } } = geometry, room ='),
       ('src/stretches.js','    if (!target && !reflected && round && density', '    if (!window.measuring && !target && !reflected && round && density'),
       ('src/stretches.js','if (list !== geometry.index || !room) room =', 'if (window.measuring || list !== geometry.index || !room) room =')]:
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
window.measuring=true
const {patches,tiles,season,mat,vergeVisibility}=window.roadProbe
const kept=patches.map(p=>p.visible)
const prior=patches.map(p=>p.geometry.boundingSphere.distanceToPoint(cam.position)<=142)
const cards=[],grass=[]
for(const mesh of scene.children){
 if(mesh.material?.userData?.streetObjects && mesh.geometry?.attributes?.treeLimit && mesh.renderOrder===1)cards.push(mesh)
 if(mesh.name==='field' && mesh.geometry?.boundingSphere)grass.push([mesh.geometry.boundingSphere,mesh.geometry.boundingSphere.center.clone()])
}
function draw(before,all,vegetation=before) {
  window.baseGround=before
  if(!!window.baseGrass!==vegetation){
    window.baseGrass=vegetation
    if(vegetation)mat.defines.BASE_GRASS=1
    else delete mat.defines.BASE_GRASS
    mat.needsUpdate=true
  }
  patches.forEach((p,i)=>p.visible=vegetation?prior[i]:kept[i])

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
const changed={season:season.value.toArray(),terrain:diff(before,ground),vegetation:diff(ground,after),grass:grass.length,cards:cards.length}
const samples=[[],[]]
for(let i=0;i<5;i++)for(const j of [0,1,1,0])samples[j].push(draw(!j,false))
draw(false,false)
window.measuring=false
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
        print('Final view',view)
        if i==0:
            page.goto(url+'?lang=en&season=summer&time=daytime&sky=clear#walk='+view)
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
