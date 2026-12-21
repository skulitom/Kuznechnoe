"""Check town footprints against each other, the playable roads and optionally aerial roof outlines.

Run at the project root. The geometry audit is offline. --compare uses the
pinned Microsoft tile from allotments.py and reports discrepancies for review.
"""
import argparse
import json
import subprocess

from shapely import LineString, Polygon, STRtree
from shapely.affinity import translate


def playable_town():
    # Include the same station, pond and fountain corrections as the game.
    code = """
        import { readFileSync } from 'node:fs'
        import { eastMap } from './src/eastRidge.js'
        const { roads, buildings } = eastMap(JSON.parse(readFileSync('public/geo/town.json')))
        process.stdout.write(JSON.stringify({roads, buildings}))
    """
    return json.loads(subprocess.check_output(["node", "--input-type=module", "-e", code]))


def audit(town):
    ids = [ref for ref, *_ in town["buildings"]]
    walls = [Polygon(ring) for _, ring, *_ in town["buildings"]]
    tree = STRtree(walls)
    issues = []
    for i, wall in enumerate(walls):
        if not wall.is_valid or wall.is_empty:
            issues.append(f"Invalid outline {ids[i]}")
            continue
        for j in tree.query(wall, predicate="intersects"):
            if j > i and wall.intersection(walls[j]).area > 1e-6:
                issues.append(f"Overlapping buildings {ids[i]} and {ids[j]}")

    count = 0
    for n, (line, width, *_) in enumerate(town["roads"]):
        if width < 2:
            continue
        count += 1
        # Driveways stop at the door. Round caps would test beyond it.
        road = LineString(line).buffer(width / 2, cap_style="flat", join_style="mitre")
        for i in tree.query(road, predicate="intersects"):
            area = road.intersection(walls[i]).area
            if area > 1e-6:
                issues.append(f"Road {n} overlaps building {ids[i]} by {area:.2f} m²")
    print(f"Checked {len(ids)} footprints and {count} roads at least 2 m wide")
    if issues:
        raise SystemExit("\n".join(issues))


def compare(town):
    from allotments import buildings

    roofs = STRtree(list(buildings((29.80, 61.098, 29.92, 61.147))))
    for ref, ring, *_ in town["buildings"]:
        if ref > 0 and not 621990888 <= ref <= 621990901:
            continue
        dx, dz = (1.7, -1.5) if ref == -106 else (1.1, -5.2)
        p = translate(Polygon(ring), -dx, -dz)
        # A long row can be split into several detections or grouped with
        # its neighbour. Report the best overlap, never auto-snap to it.
        candidates = roofs.query(p, predicate="intersects")
        scores = []
        for j in candidates:
            q = roofs.geometries[j]
            scores.append(p.intersection(q).area / p.union(q).area)
        best = max(scores, default=0)
        note = "  check split/merged roof" if best < 0.4 else ""
        print(f"{ref:10d}  roof intersection / union {best:.0%}{note}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--compare", action="store_true", help="also compare the corrected roofs to Microsoft outlines")
    args = parser.parse_args()
    town = playable_town()
    audit(town)
    if args.compare:
        compare(town)
