#!/usr/bin/env python3
"""Turns data/catalogue.json (the app's own catalogue) into what the website loads.

  python3 -I art/catalogue/split.py

lib/shelf.json            every work's name, shelf and state; part of the page
public/data/texts-*.json  the longer notes in one language, fetched when needed
"""
import json, pathlib
root = pathlib.Path(__file__).resolve().parents[2]
d = json.load(open(root / "data/catalogue.json"))

# How far each finished text has been checked, from the text pipeline's own log
# (akshara-ios/Config/TextPipeline/STATUS.md, 23 December 2026). Move a text up
# when a comparison is really done, never before.
PRINT = "ganapati-atharvashirsha ganga-lahari mukundamala pratyabhijna-hridaya rama-raksha shiva-mahimna spanda-karika vedanga-jyotisha ramcharitmanas ramayana mahabharata devi-mahatmya".split()
COPY = ("gita isha kena katha prashna mundaka taittiriya aitareya shvetashvatara yogasutra samkhya vishnu-sahasranama lalita-sahasranama "
        "shiva-tandava aditya-hridayam kanakadhara dakshinamurti-stotra soundarya-lahari mandukya shivasutra bhaja-govindam "
        "mahishasuramardini annapurna-stotra purusha-sukta devi-sukta").split()
# The app lists the Yoga Sūtra twice, once as a text and once as a school.
DROP = {"yoga"}
MOVE = {"yogasutra": "darshana"}
NAME = {"samkhya": "Sāṃkhya Kārikā"}

works = [w for w in d["works"] if w["id"] not in DROP]
ids = {w["id"] for w in works}
assert not (set(PRINT) | set(COPY)) - ids, (set(PRINT) | set(COPY)) - ids
shelf_of = lambda w: MOVE.get(w["id"], w["shelf"])
out = []
for s in d["shelves"]:
    ws = [w for w in works if shelf_of(w) == s["id"]]
    if not ws: continue
    ws.sort(key=lambda w: {"complete": 0, "inProgress": 1, "planned": 2}[w["status"]])
    items = []
    for w in ws:
        i = {"id": w["id"], "n": [NAME.get(w["id"], w["iast"]), w["title"]["hi"], w["title"]["ta"]], "s": {"complete": 2, "inProgress": 1, "planned": 0}[w["status"]]}
        if w["status"] != "planned": i["c"] = 2 if w["id"] in PRINT else 1 if w["id"] in COPY else 0
        if w.get("verses"): i["v"] = w["verses"]
        if w.get("englishOnly"): i["e"] = 1
        items.append(i)
    out.append({"id": s["id"], "sa": s["sa"], "iast": s["iast"], "title": s["title"], "works": items})
json.dump(out, open(root / "lib/shelf.json", "w"), ensure_ascii=False, separators=(",", ":"))
for l in ("en", "hi", "ta"):
    notes = {w["id"]: {k: v for k, v in {"m": w["meaning"][l], "x": w["extent"][l], "d": w["dating"][l], "p": (w.get("source") or {}).get(l)}.items() if v} for w in works}
    json.dump({"gloss": {s["id"]: s["gloss"][l] for s in d["shelves"]}, "notes": notes}, open(root / f"public/data/texts-{l}.json", "w"), ensure_ascii=False, separators=(",", ":"))
done = [w for w in works if w["status"] == "complete"]
print(len(works), "works;", len(done), "complete;", sum(w["verses"] for w in done), "verses; checked against print/copy/none:",
      sum(w["id"] in PRINT for w in done), sum(w["id"] in COPY for w in done), sum(w["id"] not in PRINT + COPY for w in done))
