"""Find where visitors photographed the plants that grow in the woods of the game.

iNaturalist gives away its records of plants whose photographs have an open licence: the
species, the day and the place (https://registry.opendata.aws/inaturalist-open-data/). This
script keeps the records inside the walk and writes src/floraRecords.js, where
src/woodPlants.js reads them. No name of a visitor and no photograph is kept.

The third number of a record is the height of the plant in centimetres. It was read by eye
from the photograph in December 2026, 0 where it does not show. A second run keeps it.

Run from the project root. The list of all records has 14 GB. It is read as it comes, which
takes some five minutes, and only the rows around Kuznechnoe stay in .cache/flora.tsv:

    python tools/flora.py .cache
"""
import csv
import gzip
import json
import re
import sys
import urllib.request
from pathlib import Path

source = "https://inaturalist-open-data.s3.amazonaws.com/"
target = Path("src/floraRecords.js")
# The walk ends 1840 m from the middle of the map. A place given to 150 m or worse is no use.
edge, rough = 1840, 150
plants = {
    "bracken": ["Pteridium"],
    "cowwheat": ["Melampyrum pratense"],
    "reed": ["Calamagrostis arundinacea"],
    "lily": ["Convallaria majalis"],
    "bramble": ["Rubus saxatilis"],
    "strawberry": ["Fragaria vesca"],
    "maylily": ["Maianthemum bifolium"],
    "sorrel": ["Oxalis acetosella"],
    "fern": ["Dryopteris", "Athyrium"],
    "seal": ["Polygonatum odoratum"],
    "meadowsweet": ["Filipendula ulmaria"],
    "rowan": ["Sorbus aucuparia"],
    "juniper": ["Juniperus communis"],
}
# Two that stand in gardens.
planted = {("seal", 218, 822), ("seal", 1173, -50)}


def rows(name):
    with urllib.request.urlopen(source + name) as page, gzip.open(page, "rt", encoding="utf8") as text:
        yield from csv.DictReader(text, delimiter="\t")


def nearby(cache):
    """Every record within some 5 km, from the cache or from the whole list."""
    kept = cache / "flora.tsv"
    if not kept.exists():
        found = [r for r in rows("observations.csv.gz") if r["latitude"][:4] in ("61.0", "61.1") and r["longitude"][:4] in ("29.8", "29.9")]
        names = {r["taxon_id"]: r["name"] for r in rows("taxa.csv.gz")}
        with kept.open("w", encoding="utf8", newline="") as out:
            table = csv.writer(out, delimiter="\t")
            table.writerow(["name", "latitude", "longitude", "accuracy"])
            table.writerows([names.get(r["taxon_id"], ""), r["latitude"], r["longitude"], r["positional_accuracy"]] for r in found)
    with kept.open(encoding="utf8") as text:
        return list(csv.DictReader(text, delimiter="\t"))


def main(cache):
    before = json.loads(re.search(r"= (\{.*\})", target.read_text(encoding="utf8"), re.S)[1].replace(",\n}", "\n}").replace("  ", "")) if target.exists() else {}
    tall = {(k, x, z): h for k, places in before.items() for x, z, h in places}
    found = {k: set() for k in plants}
    for r in nearby(cache):
        x, z = round((float(r["longitude"]) - 29.86) * 53890), round((61.123 - float(r["latitude"])) * 111430)
        if max(abs(x), abs(z)) > edge or float(r["accuracy"] or 0) > rough:
            continue
        for kind, names in plants.items():
            if r["name"].startswith(tuple(names)) and (kind, x, z) not in planted:
                found[kind].add((x, z, tall.get((kind, x, z), 0)))
    lines = [f'  "{k}": {json.dumps(sorted(places))},\n' for k, places in found.items()]
    head = target.read_text(encoding="utf8").split("export")[0] if target.exists() else ""
    target.write_text(head + "export const floraRecords = {\n" + "".join(lines) + "}\n", encoding="utf8")
    print({k: len(places) for k, places in found.items()})


if __name__ == "__main__":
    main(Path(sys.argv[1]))
