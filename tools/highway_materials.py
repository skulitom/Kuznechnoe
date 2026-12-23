"""Pack licensed DomoPhoto samples for westHomes.js and courts.js.

Use the 1500 x 1000 originals from the DomoPhoto pages linked in licenses.txt,
named by photograph number in .cache/domo. Requires Playwright and Chrome.
"""
from base64 import b64encode, b64decode
from pathlib import Path

from playwright.sync_api import sync_playwright

# These rectangles leave out most of the street, including foreground cars.
# Source coordinates are also the UV reference, relative to each atlas cell.
regions = {
    186278: [(110, 105, 1415, 628), (368, 628, 1415, 768)],
    186279: [(352, 57, 1450, 787)],
    186280: [(125, 79, 1408, 640), (335, 640, 1390, 779)],
    186300: [(113, 7, 1440, 899), (1440, 713, 1477, 840)],
    186277: [(100, 52, 1400, 655)],
    186281: [(60, 0, 1160, 893)],
}


courts = {
    186301: [(51, 135, 1164, 676), (425, 676, 1138, 740)],
    186273: [(218, 48, 1210, 783)],
    186274: [(48, 23, 1261, 495), (46, 495, 645, 623)],
    186272: [(123, 11, 1336, 730), (145, 730, 717, 815), (730, 730, 1305, 774)],
    186275: [(57, 19, 935, 860)],
    186276: [(102, 20, 1032, 794)],
    186317: [(117, 124, 1397, 915)],
    186259: [(99, 244, 1412, 623), (194, 623, 1110, 726)],
}


# The station and eastern blocks share a denser four-column atlas.
# Leave out the foreground vehicles, people, street and lower vegetation.
east = {
    # Follow the sill past the last downstairs window at Privokzalnaya 8.
    # Stay above the cabinet and the front of the parked car on the right.
    186286: [(84,155,1362,645),(83,645,1166,759),(1166,645,1221,699),
             (1221,645,1348,677),(315,759,918,840)],
    186285: [(210,162,1345,748)],
    186284: [(128,192,1322,739)],
    186283: [(66,135,1459,698),(69,698,963,821)],
    186282: [(139,184,1394,681)],
    186258: [(296,216,1440,617),(807,617,1440,717)],
    # Left empty, so the others keep their places. 4 Novostroyek is drawn by
    # tiledPaint.js. Do not put its photograph back: there is a swastika
    # scratched on the wall.
    None: [],
    186318: [(84,28,1344,711),(174,711,1163,875)],
    186319: [(183,8,1231,827)],
    186302: [(110,47,1076,726)],
    186303: [(355,11,1491,598),(844,598,1390,669)],
    186304: [(33,109,1462,653),(325,653,689,762),(889,653,1255,726)],
    186305: [(74,21,1430,918)],
    186306: [(102,65,1394,755),(104,755,747,837)],
    186307: [(19,57,1476,716),(154,716,452,786)],
    186308: [(41,118,1467,736),(261,736,1322,768)],
}


# Yubileynaya 10, 11, 12, 5, 7 and 1. Keep the parked vehicles,
# bystanders and occluding trees out of the source patches.
terraces = {
    186269: [(571, 8, 1350, 623), (1008, 623, 1283, 703)],
    186270: [(246, 154, 1445, 544), (576, 544, 950, 605), (1160, 544, 1354, 602)],
    186271: [(86, 56, 1114, 644), (337, 644, 548, 681)],
    186264: [(73, 41, 845, 662), (305, 662, 479, 800)],
    186266: [(211, 373, 1008, 812), (510, 811, 703, 848)],
    186260: [(894, 167, 1455, 580), (991, 580, 1440, 689)],
}


# Molodyozhnaya 3, 5, 7, 6, 8, 9 and Ladozhskaya 5. Exclude
# foreground traffic. Each source has its own projective correction.
school_street = {
    186310: [(97, 84, 1415, 602), (372, 602, 1415, 734)],
    186311: [(44, 105, 1445, 714), (820, 714, 1402, 758)],
    186312: [(94, 218, 1394, 715)],
    186313: [(178, 76, 1364, 651), (183, 651, 1182, 731)],
    186314: [(120, 51, 1418, 701)],
    186315: [(68, 285, 1409, 689), (839, 689, 1345, 737)],
    186309: [(225, 20, 1274, 751), (314, 751, 604, 808)],
}


# Tilework, windows, sill, grilles and spandrels from the east end.
yubileynaya = {186263: [(643, 62, 1198, 602), (646, 602, 997, 955),
                       (997, 732, 1100, 902), (745, 951, 814, 975)]}


def pack(regions, name, compact=False):
    entries = []
    for number, boxes in regions.items():
        if not boxes:
            entries.append([None, []])
            continue
        data = Path(f".cache/domo/{number}.jpg").read_bytes()
        entries.append(["data:image/jpeg;base64," + b64encode(data).decode(), boxes])
    with sync_playwright() as api:
        browser = api.chromium.launch(channel="chrome")
        page = browser.new_page()
        uri = page.evaluate(
            """async ([entries, compact]) => {
            const atlas = document.createElement('canvas')
            atlas.width = entries.length === 1 ? 1200 : compact ? 4096 : 3072
            atlas.height = entries.length === 1 ? 980 : compact ? 3072 : 960 * Math.ceil(entries.length/2)
            const ctx = atlas.getContext('2d')
            ctx.fillStyle = '#b5b3ae'
            ctx.fillRect(0,0,atlas.width,atlas.height)
            for (const [i,[uri,regions]] of entries.entries()) {
                if (!uri) continue
                const im = new Image()
                im.src = uri
                await im.decode()
                if (im.width !== 1500 || im.height !== 1000) throw Error(uri.slice(0,32))
                ctx.save()
                if (compact) {
                    ctx.translate(i%4*1024,Math.floor(i/4)*768)
                    ctx.scale(2/3,.75)
                } else {
                    ctx.translate(i%2*1536,Math.floor(i/2)*960)
                }
                for (const [x,y,r,b] of regions)
                    ctx.drawImage(im,x,y,r-x,b-y,x,y,r-x,b-y)
                ctx.restore()
            }
            return atlas.toDataURL('image/jpeg',.94)
        }""",
            [entries,compact],
        )
        browser.close()
    Path(f"public/textures/{name}.jpg").write_bytes(b64decode(uri.split(",")[1]))


if __name__ == "__main__":
    pack(regions, "brickwork")
    pack(courts, "courtwork")
    pack(east, "eastwork", True)
    pack(yubileynaya, "endwall")
    pack(terraces, "terraces")
    pack(school_street, "schoolwork")
