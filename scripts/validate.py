"""Stops a broken burger list from being published. Run: python3 scripts/validate.py"""
import csv, datetime, json, pathlib, sys

root = pathlib.Path(__file__).resolve().parent.parent
errors, ids = [], set()
with open(root / "data/burgers.csv", newline="", encoding="utf-8-sig") as f:
    reader = csv.DictReader(f)
    expected = "id,name,website,address,photo,score,price,burger,date".split(",")
    if reader.fieldnames not in (expected, expected + ["description"]):  # older files lack it
        sys.exit("burgers.csv header must be: " + ",".join(expected))
    for line, row in enumerate(reader, start=2):
        def bad(msg):
            errors.append(f"row {line}: {msg}")
        if not row["id"] or row["id"] in ids:
            bad("id is missing or repeated")
        ids.add(row["id"])
        if not row["name"]:
            bad("name is empty")
        try:
            if not 0 <= float(row["score"]) <= 10:
                bad("score must be 0 to 10")
            if not float(row["price"]) >= 0:
                bad("price must be 0 or more")
            datetime.date.fromisoformat(row["date"])
        except (ValueError, TypeError):
            bad("score, price or date (YYYY-MM-DD) is not valid")
        if row["photo"] and not (root / "photos" / row["photo"]).is_file():
            bad(f"photo {row['photo']} is not in photos/")
json.loads((root / "data/site.json").read_text())
if errors:
    sys.exit("\n".join(errors))
print(f"OK: {len(ids)} burgers")
