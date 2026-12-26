"""Render street references in Chrome. Open the linked panorama for visual review.

No external navigation, panorama downloads or private pictures are involved.
Camera-to-centreline distance can catch a large shift. It cannot locate a curb.
"""
import json
import math
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright
from shapely.geometry import LineString, Point
from game_start import loaded
from pointer import ignore_real_mouse

# Public camera positions, bearing clockwise from north, tilt down. The view
# id describes a subject, not necessarily the nearest road at a junction.
views = [
    ("hill-foot", 61.1236207, 29.8801373, 145.38, -7.45),
    ("hill-junction", 61.1235896, 29.8803118, 121.15, 9),
    ("hill-first-door", 61.1235171, 29.8806639, 121.15, 9),
    ("hill-steps", 61.1232848, 29.8818488, 186.98, -7.3),
    ("hill-parking", 61.1232848, 29.8818488, 303.41, -8.79),
    ("hill-turn", 61.1236571, 29.8799553, 214.66, 6.23),
    ("square", 61.1246015, 29.8800895, 205, 0),
    ("hall-stairs", 61.12458, 29.8802809, 187.86, 1.42),
    ("hall-approach", 61.1244165, 29.8811999, 245, 0),
    ("shop-2019", 61.1246015, 29.8800895, 292, -2.29),
    ("shop-2013", 61.1246051, 29.8800696, 292, -2.29),
    ("entrances-7", 61.1242617, 29.8820425, 203, 0),
    ("panel-10", 61.1241067, 29.8828699, 8, -1.15),
    ("school", 61.1265330, 29.8794167, 309, 0),
    ("avenue", 61.1244165, 29.8811999, 290, 0),
    ("level-crossing", 61.1155912, 29.8710099, 66, 0),
    ("west-approach", 61.1155912, 29.8710099, 242, 8),
    ("towards-station", 61.1155912, 29.8710099, 156, 0),
    ("north-approach", 61.1155912, 29.8710099, 337, 0),
    ("yard-crossing", 61.1156378, 29.8711946, 66, 0),
    ("yard-sheds", 61.1158378, 29.8719671, 159.1, 0),
    ("station-forecourt", 61.1136452, 29.8754868, 235, 0),
    ("station-grocer", 61.1136452, 29.8754868, 69.95, 0),
    ("station-road", 61.1136452, 29.8754868, 337.29, 0),
    ("station-shop", 61.1138092, 29.8752228, 331.59, 0),
    ("station-alley", 61.1138092, 29.8752228, 251, 0),
    ("station-south", 61.1139789, 29.8749792, 152.87, 0),
    ("station-north", 61.1139789, 29.8749792, 331.59, 0),
    ("station-turn", 61.1158842, 29.8721811, 154.85, 0),
    ("station-house", 61.1157090, 29.8725080, 247.58, 0),
    ("pionerskaya-east", 61.126533, 29.8794167, 126, 0),
    ("pionerskaya-twins", 61.1264587, 29.8797987, 197.36, 0),
    ("pionerskaya-8", 61.1263112, 29.8807422, 189.41, 0),
    ("ladozhskaya-bank", 61.1263112, 29.8807422, 291.75, 0),
    ("school-uphill", 61.1263459, 29.8805432, 291.75, 0),
    ("lake-2019", 61.1181329, 29.8766353, 352, 0),
    ("lake-2013", 61.1181189, 29.876632, 352, 0),
    ("lake-barriers", 61.1183066, 29.8765727, 352, 0),
    ("lake-curve", 61.1185663, 29.8764727, 352, 0),
    ("lake-fork", 61.119047, 29.8769193, 100.28, 0),
    ("lake-pole", 61.1190895, 29.877066, 100.28, 0),
    ("lake-rise", 61.1191813, 29.8778206, 63.67, 0),
    ("zelyonaya-bridge", 61.122916, 29.8668468, 279.63, 3.81),
    ("zelyonaya-bank", 61.122916, 29.8668468, 86.88, .07),
    ("zelyonaya-north", 61.1230163, 29.866794, 333.63, -1.3),
    ("zelyonaya-covers", 61.1230163, 29.866794, 225.5, -2.5),
    ("zelyonaya-south", 61.1226344, 29.8671085, 163.11, -4.12),
    ("zelyonaya-yard", 61.1226344, 29.8671085, 340.41, -6.92),
    ("terraces-12", 61.1248847, 29.8854401, 204.82, -.13),
    ("terraces-curve", 61.1248847, 29.8854401, 287.41, -.13),
    ("terraces-bank", 61.1250701, 29.8850663, 213.77, -.13),
    ("terraces-2013", 61.1240013, 29.8833557, 8, 0),
    ("terraces-kiosk", 61.1240149, 29.8833731, 8, 0),
    ("terraces-booth", 61.1239515, 29.8837117, 20, 0),
    ("terraces-shops-2013", 61.1239362, 29.8837091, 20, 0),
    ("terraces-down", 61.1241957, 29.8823884, 105, 0),
    ("lake-house", 61.1191813, 29.8778206, 100.28, 0),
    ("bathhouse-2013", 61.1249384, 29.8781768, 321.27, 2.7),
    ("market-2019",61.1228095,29.8846962,317,0),
    ("market-side",61.1226769,29.8844574,349,4),
    ("novostroyek-bays",61.1225713,29.8843019,306.61,-8.49),
    ("novostroyek-rise",61.1226769,29.8844574,248.01,-7.04),
    ("novostroyek-bank",61.1226769,29.8844574,281,-9),
    ("market-2013",61.1227825,29.8846510,317,0),
    ("mason-west",61.1237598,29.8869921,98,-4),
    ("mason-south",61.1236135,29.8872564,24,-4),
    ("gagarina-wing", 61.1238931, 29.8795258, 88.73, -5.99),
    ("gagarina-north", 61.1238931, 29.8795258, 24.58, 0),
    ("gagarina-south", 61.1238931, 29.8795258, 183.73, -.64),
    ("gagarina-passage", 61.1238931, 29.8795258, 243.37, 5.03),
    ("gagarina-birches", 61.1236961, 29.8797710, 50.81, -1.21),
    ("gagarina-fork", 61.1236961, 29.8797710, 193.89, 5.81),
]
root = Path(".cache/streets")
root.mkdir(exist_ok=True, parents=True)
base = sys.argv[1] if len(sys.argv)>1 else "http://127.0.0.1:5177/"
data = json.loads(Path("public/geo/town.json").read_text(encoding="utf8"))
# Match the drive itself at the hill, not the nearest main road or spur.
roads = [(LineString(line),width,name) for line,width,_,name,*_ in data["roads"] if width>=5 or name == "Зелёная улица"]
drive = [r for r in roads if tuple(r[0].coords[0]) == (1229.5, -14.3)]
assert len(drive) == 1
# At the split the first four views are closer to the 4 m approach
# to number 6 than to the main carriageway.
fork = [r for r in roads if r[2] == 'улица Гагарина'] + [
    (LineString(line), width, "Gagarina access") for line,width,*_ in data['roads']
    if line[0] == [1056.3,-108.4]]
errors = []
results = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome")
    p = browser.new_page(viewport={"width":1120,"height":700}, reduced_motion="reduce")
    p.on("pageerror", lambda e:errors.append(str(e)))
    p.on("console", lambda m:errors.append(m.text[:400]) if m.type=="error" else None)
    ignore_real_mouse(p)
    p.goto(base)
    loaded(p, timeout=30000)
    for label, lat, lon, heading, tilt in views:
        x, z = (lon - 29.86)*53890, (61.123 - lat)*111430
        dist, width, street = min((line.distance(Point(x,z)), w, name) for line,w,name in (drive if label.startswith("hill-") else fork if label.startswith("gagarina-") else roads))
        mark = f"walk={lat:.7f},{lon:.7f},{heading},{tilt}"
        if label.startswith("novostroyek-"):
            mark += ",69" if label.endswith("bays") else ",49"
            p.set_viewport_size({"width":1560,"height":695})
        if label.startswith(("market-","mason-")):
            mark+=","+str({"market-2019":68,"market-side":71,"market-2013":67,"mason-west":52,"mason-south":53}[label])
            p.set_viewport_size({"width":1560,"height":695})
        if label.startswith("gagarina-"):
            mark += ",73" if label in ("gagarina-birches","gagarina-fork") else ",60"
            p.set_viewport_size({"width":1560,"height":695})
        p.evaluate("mark=>location.hash=mark",mark)
        p.wait_for_function("""([x,z,h,t])=>{
            const s=JSON.parse(render_game_to_text())
            return s.mode==='walk' && Math.hypot(s.x-x,s.z-z)<.03
               && Math.abs(s.heading-h)<.1 && Math.abs(s.pitchDown-t)<.1
        }""",arg=[x,z,heading,tilt],timeout=6000)
        state = json.loads(p.evaluate("render_game_to_text()"))
        assert math.isfinite(state["elevation"])
        p.screenshot(path=root/(label+".jpg"), quality=94,
                     style="#app>:not(canvas){display:none!important}")
        size = p.viewport_size
        across = 2*math.degrees(math.atan(math.tan(math.radians(state["verticalFov"])/2)*size["width"]/size["height"]))
        results.append({
            "view":label, "street":street, "camera_offset_m":round(dist,2),
            "road_width_m":width, "elevation_m":state["elevation"],
            "walk":base+"#"+mark, "reference":
                "https://www.google.com/maps/@?api=1&map_action=pano"
                f"&viewpoint={lat},{lon}&heading={round(heading)}&pitch={-tilt:.1f}&fov={min(100, across):.1f}"
        })
        print(label, street, f"{dist:.2f} m from centreline, {width:.1f} m width")
        if dist>width/2:
            errors.append(f"{label} camera outside modelled road. Inspect manually.")
    browser.close()
(root/"checks.json").write_text(json.dumps(results,ensure_ascii=False,indent=2), encoding="utf8")
assert not errors, errors

