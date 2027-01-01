#!/usr/bin/env python3
"""Check that every airline with a published PCC airline page is present in every tool that lists airlines.

Source of truth: site/assets/data/pcc-airlines.json (has_page = true).
Blocking (exit 1 when an airline is missing):
  - site/assets/data/planner/airlines.json            (Pet Trip & itinerary planner, crate calculator)
  - site/airlines/data/compare-airlines.json          (planner airline data, comparator rows)
  - site/assets/js/airlines-comparator-data.js        (/airlines/compare/)
  - site/assets/js/fit-airlines-data.js               (/fit/, crate calculator "have carrier")
  - petdesk seen_fares.ts SLUG_IATA                   (fare -> airline mapping; read-only check, nothing deployed)
Informational only (listed, never blocking):
  - petdesk pet_airlines.ts (Pet Desk curated list)
  - site/assets/data/pcc-country-airlines.json (airlines documented as serving a country; not every airline is listed)

    python3 tools/check_airline_sync.py
"""
from __future__ import annotations
import json, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ALIAS = {"qatar": "qatar-airways", "tap": "tap-air-portugal"}
# Virgin Atlantic is deliberately not mapped to fares (pet transport suspended): not a gap.
ALLOWED_MISSING = {"petdesk seen_fares.ts SLUG_IATA": {"virgin-atlantic"}}
# Spirit Airlines ceased operations on 2 May 2026: removed from every tool (Marc, 01/01/2027 09:21 KST);
# its /airlines/spirit.html page stays online with the ceased-operations banner, so it is not a gap.
CEASED = {"spirit"}

def J(rel):
    with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
        return json.load(f)

def W(rel, var):
    code = "global.window=global;require(require('path').resolve(process.argv[1]));process.stdout.write(JSON.stringify(window[process.argv[2]]||null))"
    return json.loads(subprocess.check_output(["node", "-e", code, os.path.join(ROOT, rel), var]))

def norm(s):
    return {ALIAS.get(x, x) for x in s if x}

def main() -> int:
    pub = {x["slug"] for x in J("site/assets/data/pcc-airlines.json")["airlines"] if x.get("has_page")}
    sf = open(os.path.join(ROOT, "petdesk/supabase/functions/petdesk/seen_fares.ts"), encoding="utf-8").read()
    blk = sf[sf.index("SLUG_IATA"):sf.index("};", sf.index("SLUG_IATA"))]
    pa = open(os.path.join(ROOT, "petdesk/supabase/functions/petdesk/pet_airlines.ts"), encoding="utf-8").read()
    country = set()
    for rows in J("site/assets/data/pcc-country-airlines.json")["countries"].values():
        for x in rows if isinstance(rows, list) else []:
            country.add((x.get("airline") or x.get("slug")) if isinstance(x, dict) else x)
    blocking = {
        "planner/airlines.json": {x["id"] for x in J("site/assets/data/planner/airlines.json")},
        "airlines/data/compare-airlines.json": {x["slug"] for x in J("site/airlines/data/compare-airlines.json")["airlines"]},
        "/airlines/compare/ (airlines-comparator-data.js)": {x.get("slug") for x in W("site/assets/js/airlines-comparator-data.js", "PPC_COMPARE")["airlines"]},
        "/fit/ + crate calculator (fit-airlines-data.js)": {x.get("slug") or x.get("id") for x in W("site/assets/js/fit-airlines-data.js", "PPC_COMPARATOR")["airlines"]},
        "petdesk seen_fares.ts SLUG_IATA": set(re.findall(r'"([a-z0-9-]+)":\s*"[A-Z0-9]{2}"', blk)),
    }
    info = {
        "petdesk pet_airlines.ts": set(re.findall(r'"id":\s*"([a-z0-9-]+)"', pa)),
        "pcc-country-airlines.json (any country)": country,
    }
    bad = 0
    print(f"Published PCC airline pages: {len(pub)}")
    for name, s in blocking.items():
        miss = sorted(pub - norm(s) - ALLOWED_MISSING.get(name, set()) - CEASED)
        print(f"[{'MISSING' if miss else 'OK'}] {name}: {len(miss)} missing" + (f" -> {', '.join(miss)}" if miss else ""))
        bad += len(miss)
    for name, s in info.items():
        miss = sorted(pub - norm(s))
        print(f"[INFO] {name}: {len(miss)} not listed" + (f" -> {', '.join(miss)}" if miss else ""))
    if bad:
        print(f"Airline sync check FAILED: {bad} missing entries.")
        return 1
    print("Airline sync check OK.")
    return 0

if __name__ == "__main__":
    sys.exit(main())
