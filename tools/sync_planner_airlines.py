#!/usr/bin/env python3
"""Add to site/assets/data/planner/airlines.json every airline that has a published PCC airline page
(site/assets/data/pcc-airlines.json, has_page=true) but no planner entry.

Source of each new entry: site/airlines/data/compare-airlines.json (the verified comparator rows built from the
airline pages). Only stated values are copied; nothing is invented. Fields the comparator does not carry stay null.
Existing entries are never modified. Writes site/ and static/ identically.

    python3 tools/sync_planner_airlines.py --check   # list missing entries, exit 1 if any, write nothing
    python3 tools/sync_planner_airlines.py           # append the missing entries
"""
from __future__ import annotations
import argparse, json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def load(rel):
    with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
        return json.load(f)

def tri(v):
    if v == "yes":
        return True
    if v == "no":
        return False
    return None

def entry(slug, page, c):
    kg, lb = c.get("weight_kg"), c.get("weight_lb")
    src = c.get("source_url")
    e = {
        "id": slug,
        "name": c.get("name") or slug,
        "iata": c.get("iata"),
        "iata_source": "site/airlines/data/compare-airlines.json",
        "page_url": "https://petpolicycheck.com" + page,
        "cabin": tri(c.get("cabin")),
        "hold": tri(c.get("hold")),
        "cargo": tri(c.get("cargo")),
        "cabin_as_stated": c.get("cabin_text"),
        "hold_or_cargo_as_stated": c.get("hold_text"),
        "species_allowed": None,
        "species_as_stated": None,
        "cabin_max_weight": {
            "kg": kg, "lb": lb, "as_stated": c.get("weight_text"), "scope": None, "notes": None,
            "conditions": [], "weight_includes": None,
        },
        "carrier_dimensions_as_stated": c.get("size_text"),
        "hold_limits_as_stated": None,
        "fees_as_stated": c.get("fee_text"),
        "official_source_urls": [src] if src else [],
        "verified_date": c.get("verified_iso"),
        "verification_status": "verified" if c.get("verified_iso") else "checked",
        "weight_as_stated": c.get("weight_text"),
        "fees": [],
        "restrictions": {
            "brachycephalic_as_stated": c.get("snub_text"),
            "breeds_as_stated": None,
            "routes_as_stated": None,
            "cargo_only_as_stated": None,
        },
        "service_animals_as_stated": None,
        "verification_as_stated": c.get("verified_text"),
        "planner_entry_source": "tools/sync_planner_airlines.py from site/airlines/data/compare-airlines.json (airline page data)",
    }
    if c.get("cabin") == "no" and "suspend" in json.dumps(c).lower():
        e["pet_service_status"] = "suspended"
    return e

# Airlines that ceased operations keep their reference pages but are intentionally absent from the planner.
# Spirit Airlines ceased operations on 2 May 2026 (Marc, 01/01/2027).
CEASED = {"spirit"}

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args()
    idx = load("site/assets/data/pcc-airlines.json")["airlines"]
    pages = {x["slug"]: x["page"] for x in idx if x.get("has_page") and x.get("page")}
    cmp_ = {x["slug"]: x for x in load("site/airlines/data/compare-airlines.json")["airlines"]}
    pl = load("site/assets/data/planner/airlines.json")
    have = {x["id"] for x in pl}
    ceased = sorted(s for s in pages if s not in have and s in CEASED)
    for s in ceased:
        print(f"  excluded: {s} (ceased operations; intentionally absent from planner)")
    missing = sorted(s for s in pages if s not in have and s not in CEASED)
    print(f"published airline pages: {len(pages)} | planner entries: {len(pl)} | missing: {len(missing)}")
    for s in missing:
        print("  missing:", s, "" if s in cmp_ else "(NOT in compare-airlines.json: cannot source)")
    if a.check:
        return 1 if missing else 0
    add = [entry(s, pages[s], cmp_[s]) for s in missing if s in cmp_]
    if not add:
        return 0
    out = json.dumps(pl + add, indent=2, ensure_ascii=False) + "\n"
    for base in ("site", "static"):
        with open(os.path.join(ROOT, base, "assets/data/planner/airlines.json"), "w", encoding="utf-8") as f:
            f.write(out)
    print(f"added {len(add)} entries: {[e['id'] for e in add]}")
    return 0

if __name__ == "__main__":
    sys.exit(main())
