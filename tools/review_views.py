"""Create a local visual index of the renders from check_streets.py and check_route.py."""
from pathlib import Path
import json

root = Path(".cache")
streets = json.loads((root / "streets/checks.json").read_text(encoding="utf-8"))
route = json.loads((root / "route/profile.json").read_text(encoding="utf-8"))
base = streets[0]["walk"].split("#")[0]
labels = {
    "gagarina-wing": "Gagarina · House of Culture service entrance",
    "gagarina-north": "North along the balcony block",
    "gagarina-south": "The fork at Gagarina 7",
    "gagarina-passage": "Between numbers 5 and 6",
    "gagarina-birches": "Behind the House of Culture",
    "market-2019": "Pyaterochka from Novostroyek · May 2019",
    "novostroyek-bays": "Novostroyek 4 · low brick wing",
    "novostroyek-rise": "Uphill drive from the shop · May 2019",
    "novostroyek-bank": "Pines, terrace and apartments · May 2019",
    "market-2013": "August 2013 camera · 2019 fascia retained",
    "market-side": "Shop entrance and bend · May 2019",
    "mason-west": "The Yubileynaya junction · custom flags",
    "mason-south": "Monument from the south · custom flags",
    "gagarina-fork": "The slope above Gagarina",
    "lake-2019": "Novostroyek approaching the bend in 2019",
    "bathhouse-2013": "Bathhouse steps from Molodyozhnaya in 2013",
    "lake-2013": "The same bend in 2013",
    "lake-barriers": "Looking beyond the barriers",
    "lake-curve": "Pavement and road cutting",
    "lake-fork": "The fork by the lake",
    "lake-pole": "The lakeside shoulder",
    "lake-rise": "Climb towards the church",
    "lake-house": "Green house and the garden",
    "hill-foot": "Foot of the granite hill",
    "hill-junction": "Side road at Gagarina",
    "hill-first-door": "West end of 4 Yubileynaya",
    "hill-steps": "Raised path and steps",
    "hill-parking": "Looking back along the drive",
    "hill-turn": "Gagarina junction",
    "entrances-7": "7 Yubileynaya",
    "panel-10": "10 Yubileynaya",
    "terraces-12": "Entrance side of No. 12",
    "terraces-curve": "Upper drive behind No. 12",
    "terraces-bank": "From the upper bank",
    "terraces-2013": "Corner kiosk in 2013",
    "terraces-kiosk": "Corner kiosk in 2019",
    "terraces-booth": "Booth near No. 1 in 2019",
    "terraces-shops-2013": "Shops near No. 1 in 2013",
    "terraces-down": "Lower Yubileynaya",
    "shop-2013": "Shop in 2013",
    "shop-2019": "Shop in 2019",
    "yard-crossing": "Yard crossing",
    "zelyonaya-bridge": "Zelyonaya · path down to the bridge",
    "zelyonaya-bank": "Zelyonaya · service track",
    "zelyonaya-north": "Zelyonaya · northbound",
    "zelyonaya-covers": "Zelyonaya · gravel turnout",
    "zelyonaya-south": "Zelyonaya · southbound",
    "zelyonaya-yard": "Zelyonaya · looking back at the power yard",
    "pionerskaya-8": "8 Pionerskaya",
    "pionerskaya-twins": "Paired houses on Pionerskaya",
    "pionerskaya-east": "Pionerskaya looking east",
    "ladozhskaya-bank": "The bank at Ladozhskaya",
}
items = []
for row in streets:
    name = row["view"]
    title = labels.get(name, name.replace("-", " ").capitalize())
    street = row["street"] or ("Yubileynaya 12" if name.startswith("terraces-") else "4 Yubileynaya")
    detail = (f'{street} · {row["elevation_m"]:.1f} m elevation · '
              f'{row["camera_offset_m"]:.2f} m from the centre of a {row["road_width_m"]:.1f} m road')
    items.append([title, detail, "streets/" + name + ".jpg", row["walk"], row["reference"]])
for row in route:
    d = round(row["routeMetres"])
    part = ("Town" if d < 540 else "Substation approach" if d < 875 else
            "Railway" if d < 1080 else "Road to Okunovka" if d < 2900 else "Okunovka shore")
    detail = (f'{row["elevation"]:.1f} m elevation · {row["heading"]:.0f}° bearing · '
              f'{61.123-row["z"]/111430:.6f}° N, {29.86+row["x"]/53890:.6f}° E')
    items.append([f"{d} m · {part}", detail, f"route/{d:04}.jpg", f"{base}#route={d}", ""])
for _, _, img, url, ref in items:
    assert (root / img).is_file() and url.startswith(("http://", "https://"))
    assert not ref or ref.startswith("https://www.google.com/maps/")

html = """<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Kuznechnoe · Street and route review</title>
<style>
*{box-sizing:border-box}
body{background:#0e1b1e;color:#ebf0ec;font:15px system-ui;margin:0}
main{max-width:1140px;margin:auto;padding:clamp(12px,3vw,32px)}
header,nav,section{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
header,nav{justify-content:space-between}
b{color:#ffd271;font-size:18px}
button,a,select{border-radius:9px;border:1px solid #3d5155;background:#1d3034;color:inherit;font:inherit;cursor:pointer;padding:10px 14px;text-decoration:none}
button:hover,a:hover,select:hover{border-color:#b1c3c7}
[aria-pressed=true],#open{background:#ffce68;color:#132528;font-weight:600}
img{display:block;border-radius:13px;max-height:max(340px,calc(100dvh - 308px));width:100%;object-fit:contain;background:#071215;aspect-ratio:1.6}
h1{font-size:clamp(20px,3.6vw,30px);font-weight:550;letter-spacing:-.03em;margin:1em 0 .18em}
p,small,output{color:#afc0c1;line-height:1.45}
p{margin:0 0 16px}
input{display:block;width:100%;accent-color:#ffce68;margin:14px 0;cursor:pointer}
small{display:block;margin-top:14px}
select{max-width:100%}
@media(max-width:630px){button,a,select{font-size:14px;padding:10px}nav section:first-child{width:100%;flex-wrap:nowrap}select{min-width:0;flex:1}main{padding-bottom:30px}}
</style><main>
<header><b>Kuznechnoe</b><section><button id="street">Street views</button><button id="road">Beach route</button></section><output id="counter"></output></header>
<h1></h1><p></p>
<img alt=""><input type="range" aria-label="Viewpoint" min="0" step="1">
<nav><section><button id="prev" aria-label="Previous view">←</button><select aria-label="Go to view"></select><button id="next" aria-label="Next view">→</button></section>
<section><a id="map" target="_blank" rel="noopener noreferrer">Street View ↗</a><a id="open" target="_blank" rel="noopener noreferrer"></a></section></nav>
<small></small></main><script>
const rows=DATA, find=q=>document.querySelector(q), range=find('input'), select=find('select')
const routes=rows.filter(r=>!r[4]), streets=rows.filter(r=>r[4])
function choose(route,index=0){
 const list=route?routes:streets
 find('#street').setAttribute('aria-pressed',String(!route))
 find('#road').setAttribute('aria-pressed',String(route))
 find('#map').hidden=route
 find('#open').textContent=route?'Open route here ↗':'Walk here ↗'
 find('small').textContent=route?'Open the paused route at this distance. Choose Walk to take control. Elevations are model estimates.':
 'The camera offset measures where the Google camera falls on the model road. It does not measure survey accuracy. Street View may show a different year.'
 select.replaceChildren(...list.map(([title],i)=>new Option(title,i)))
 range.max=list.length-1
 function show(i){
  const n=(i+list.length)%list.length
  const [title,desc,src,link,ref]=list[n]
  find('h1').textContent=title
  find('p').textContent=desc
  find('img').src=src
  find('img').alt='3D reconstruction · '+title
  find('#map').href=ref
  find('#open').href=link
  find('#counter').textContent=(n+1)+' / '+list.length
  range.value=select.value=n
 }
 range.oninput=()=>show(+range.value)
 select.onchange=()=>show(+select.value)
 find('#prev').onclick=()=>show(+range.value-1)
 find('#next').onclick=()=>show(+range.value+1)
 document.onkeydown=e=>{
   if(e.target===range || e.target===select)return
   if(e.key==='ArrowLeft'||e.key==='ArrowRight')show(+range.value+(e.key==='ArrowLeft'?-1:1))
 }
 show(index)
}
find('#road').onclick=()=>choose(true)
find('#street').onclick=()=>choose(false)
choose(false,3)
</script></html>"""
out = root / "Review.html"
out.write_text(html.replace("DATA", json.dumps(items, ensure_ascii=False).replace("<", r"\u003c")), encoding="utf8")
print(out, len(streets), "street views and", len(route), "route views")

