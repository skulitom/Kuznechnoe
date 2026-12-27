import sys,shutil,statistics
from pathlib import Path
from pointer import ignore_real_mouse
from game_start import loaded
from profile_walk import serve
from playwright.sync_api import sync_playwright

if sys.argv[1]=='instrument':
    for path,old,new in [
       ('src/world.js','const profile = window.walkProfiler','window.probe ??= {renderer,scene,camera}; const profile = window.walkProfiler'),
       ('src/saplings.js','season.value?.z > .5 ? bare.get(index)', '!window.fullLeaves && season.value?.z > .5 ? bare.get(index)')]:
        f=Path(path); s=f.read_text()
        assert s.count(old)==1
        f.write_text(s.replace(old,new))
    sys.exit(0)

url=serve('dist')
trial="""() => {
const {renderer:r,scene,camera:cam}=window.probe
const g=r.getContext(), one=new Uint8Array(4)
function draw(before,all) {
  window.fullLeaves=before
  const pixels=all?new Uint8Array(4*g.drawingBufferWidth*g.drawingBufferHeight):one
  const start=performance.now()
  r.render(scene,cam)
  g.readPixels(0,0,all?g.drawingBufferWidth:1,all?g.drawingBufferHeight:1,g.RGBA,g.UNSIGNED_BYTE,pixels)
  const ms=performance.now()-start
  return all?pixels:[ms,r.info.render.triangles,r.info.render.calls]
}
for(let i=0;i<6;i++)draw(i%2===0,false)
const before=draw(true,true), after=draw(false,true)
const changed=before.reduce((s,x,i)=>s+(x!==after[i]),0)
const samples=[[],[]]
for(let i=0;i<5;i++)for(const j of [0,1,1,0])samples[j].push(draw(!j,false))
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
    for i,view in enumerate(['61.12165386,29.88690643,90,4,72','61.12220847,29.88232697,111.8,4,72','61.12165386,29.88690643,52,4,72']):
        print('Winter view',view)
        if i==0:
            page.goto(url+'?lang=en&season=winter&time=daytime&sky=clear#walk='+view)
            loaded(page,timeout=420000)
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
