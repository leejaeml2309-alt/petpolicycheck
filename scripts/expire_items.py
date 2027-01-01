#!/usr/bin/env python3
"""Remove expired news items and events (Marc's standing rule of 29 November 2026).

Rule
  Every news item / event carries an ``expires`` date (YYYY-MM-DD): the LAST day it may
  be shown. It is expired when ``expires < today`` in Asia/Seoul (KST). ``null`` or a
  missing field means "never expires" (a rule that is still in force).

What this removes (idempotent, standard library only, no new dependency)
  1. Data sources: JSON list entries with an expired ``expires`` (PCC airline
     ``recent_changes`` and ``data/updates.json``; Pawpartout ``events-us-ca.json``, where
     ``expires`` falls back to ``end_date``), and PCC news posts whose front matter says
     ``expires: YYYY-MM-DD``.
  2. HTML, every language and every mirror tree: any element carrying
     ``data-expires="YYYY-MM-DD"`` that has passed is cut out of the page (with its
     closing tag). A whole page carrying ``<meta name="content-expires" content="...">``
     that has passed is deleted.
  3. Search indexes: the removed text is cut from the page's ``b`` snippet (and orphan
     keywords from ``k``); deleted pages are dropped.
  4. Sitemaps and RSS feeds: deleted pages are dropped.
  5. Pawpartout events: the filter counters and the JSON ``total_events``/``counts`` are
     recomputed.

Usage
  python3 scripts/expire_items.py                    # today in KST, writes files
  python3 scripts/expire_items.py --today 2026-11-30 --dry-run   # simulate, print diff
  EXPIRY_TODAY=2026-11-30 python3 scripts/expire_items.py        # same date override
Exit code 0 on success (whether or not something expired), 2 on a sanity error.
"""
from __future__ import annotations

import argparse
import difflib
import glob
import html as htmlmod
import json
import os
import re
import sys
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")

PROFILES = {
    "pcc": {
        "origin": "https://petpolicycheck.com",
        "html_roots": ["site", "static"],
        "json_sources": [
            {"glob": "data/airlines/*.json", "key": "recent_changes"},
            {"glob": "data/updates.json", "key": None},
        ],
        "md_posts": ["site/news/_posts", "static/news/_posts"],
        "search_index": "assets/search-index.*.json",
        "sitemaps": ["site/sitemap.xml", "static/sitemap.xml"],
        "feeds": ["site/news/feed.xml", "static/news/feed.xml"],
        "events_page": None,
    },
    "pawpartout": {
        "origin": "https://pawpartout.com",
        "html_roots": ["site"],
        "json_sources": [
            {"glob": "site/events/events-us-ca.json", "key": "events", "fallback": "end_date",
             "recount": True},
        ],
        "md_posts": [],
        "search_index": "assets/search-index.*.json",
        "sitemaps": ["site/sitemap.xml"],
        "feeds": ["site/news/feed.xml"],
        "events_page": "site/events/index.html",
    },
}


class ExpiryError(Exception):
    pass


def kst_today() -> date:
    try:
        from zoneinfo import ZoneInfo
        tz = ZoneInfo("Asia/Seoul")
    except Exception:  # pragma: no cover - no tzdata
        tz = timezone(timedelta(hours=9))
    return datetime.now(tz).date()


def is_expired(value, today: date) -> bool:
    if value is None:
        return False
    s = str(value).strip()
    if not s or s.lower() in {"null", "none", "never"}:
        return False
    if not DATE_RE.match(s):
        raise ExpiryError(f"bad expires value {value!r} (expected YYYY-MM-DD)")
    return date.fromisoformat(s) < today


# ---------------------------------------------------------------- JSON helpers
def dump_like(original: str, data) -> str:
    """Serialise ``data`` with the same layout as ``original`` (so diffs stay minimal)."""
    nl = "\n" if original.endswith("\n") else ""
    for indent, seps in ((2, None), (4, None), (1, None), (None, (",", ":")), (None, None)):
        for ascii_ in (False, True):
            try:
                same = json.dumps(json.loads(original), indent=indent, separators=seps,
                                  ensure_ascii=ascii_) + nl == original
            except Exception:
                same = False
            if same:
                return json.dumps(data, indent=indent, separators=seps, ensure_ascii=ascii_) + nl
    return json.dumps(data, indent=2, ensure_ascii=False) + "\n"


def recount_events(doc: dict) -> None:
    ev = doc.get("events") or []
    doc["total_events"] = len(ev)
    counts = doc.get("counts")
    if not isinstance(counts, dict):
        return
    for ckey, field in (("by_category", "category"), ("by_country", "country"),
                        ("by_species", "species"), ("by_audience", "audience")):
        if ckey not in counts:
            continue
        order = list(counts[ckey].keys())
        new = {}
        for e in ev:
            v = e.get(field)
            if v is not None:
                new[v] = new.get(v, 0) + 1
        counts[ckey] = {k: new[k] for k in order if k in new}
        for k, n in new.items():
            counts[ckey].setdefault(k, n)


# ---------------------------------------------------------------- HTML helpers
OPEN_EXP_RE = re.compile(r"<([a-zA-Z][a-zA-Z0-9]*)\b[^>]*?\bdata-expires=[\"']([^\"']*)[\"'][^>]*>")
META_EXP_RE = re.compile(r"<meta\b[^>]*\bname=[\"']content-expires[\"'][^>]*\bcontent=[\"']([^\"']*)[\"']", re.I)


def matching_close(text: str, tag: str, start: int) -> int:
    """Index just after the closing tag that balances the element opened before ``start``."""
    pat = re.compile(r"<(/?)%s\b[^>]*>" % re.escape(tag), re.I)
    depth = 1
    for m in pat.finditer(text, start):
        if m.group(0).endswith("/>"):
            continue
        depth += -1 if m.group(1) else 1
        if depth == 0:
            return m.end()
    raise ExpiryError(f"unbalanced <{tag}> after offset {start}")


def plain_text(fragment: str) -> str:
    t = re.sub(r"<script\b.*?</script>|<style\b.*?</style>", " ", fragment, flags=re.S | re.I)
    t = re.sub(r"<[^>]+>", " ", t)
    return re.sub(r"\s+", " ", htmlmod.unescape(t)).strip()


def cut_expired_elements(text: str, today: date):
    removed = []
    pos = 0
    while True:
        m = OPEN_EXP_RE.search(text, pos)
        if not m:
            break
        if not is_expired(m.group(2), today):
            pos = m.end()
            continue
        start, tag = m.start(), m.group(1)
        end = matching_close(text, tag, m.end())
        removed.append(plain_text(text[start:end]))
        # Drop the whole line when the element sat alone on it, to keep the HTML tidy.
        ls = text.rfind("\n", 0, start) + 1
        le = text.find("\n", end)
        le = len(text) if le < 0 else le
        if not text[ls:start].strip() and not text[end:le].strip():
            start, end = ls, min(le + 1, len(text))
        text = text[:start] + text[end:]
        pos = start
    return text, removed


def page_url(rel: str) -> str:
    url = "/" + rel.replace(os.sep, "/")
    return url[: -len("index.html")] if url.endswith("/index.html") else url


# ---------------------------------------------------------------- main pass
class Pass:
    def __init__(self, profile: dict, today: date):
        self.p = profile
        self.today = today
        self.new: dict[Path, str | None] = {}   # path -> new text (None = delete)
        self.log: list[str] = []

    def read(self, path: Path) -> str:
        if path in self.new:
            return self.new[path] or ""
        return path.read_text(encoding="utf-8")

    def write(self, path: Path, text: str | None):
        if text is None or text != path.read_text(encoding="utf-8"):
            self.new[path] = text

    # 1. data
    def data_sources(self):
        for src in self.p["json_sources"]:
            for f in sorted(glob.glob(str(ROOT / src["glob"]))):
                path = Path(f)
                orig = path.read_text(encoding="utf-8")
                doc = json.loads(orig)
                lst = doc if src["key"] is None else (doc.get(src["key"]) if isinstance(doc, dict) else None)
                if not isinstance(lst, list):
                    continue
                keep = []
                for item in lst:
                    exp = item.get("expires") if isinstance(item, dict) else None
                    if exp is None and isinstance(item, dict) and src.get("fallback") and "expires" not in item:
                        exp = item.get(src["fallback"])
                    if isinstance(item, dict) and is_expired(exp, self.today):
                        label = item.get("name") or item.get("title") or item.get("summary", "")[:70]
                        self.log.append(f"data  {path.relative_to(ROOT)}: removed «{label}» (expires {exp})")
                    else:
                        keep.append(item)
                if len(keep) == len(lst):
                    continue
                if src["key"] is None:
                    doc = keep
                else:
                    doc[src["key"]] = keep
                    if src.get("recount"):
                        recount_events(doc)
                self.write(path, dump_like(orig, doc))
        for d in self.p["md_posts"]:
            for f in sorted(glob.glob(str(ROOT / d / "*.md"))):
                path = Path(f)
                txt = path.read_text(encoding="utf-8")
                fm = txt.split("---", 2)[1] if txt.startswith("---") else ""
                m = re.search(r"^expires:\s*['\"]?([^'\"\n#]*)", fm, re.M)
                if m and is_expired(m.group(1).strip() or None, self.today):
                    self.log.append(f"data  {path.relative_to(ROOT)}: news post deleted (expires {m.group(1).strip()})")
                    self.write(path, None)

    # 2-4. HTML, search index, sitemap, feeds
    def html(self):
        gone_pages: dict[str, set[str]] = {}       # root -> {url}
        cut_text: dict[tuple[str, str], list[str]] = {}
        for root in self.p["html_roots"]:
            base = ROOT / root
            for f in sorted(glob.glob(str(base / "**" / "*.html"), recursive=True)):
                path = Path(f)
                rel = os.path.relpath(f, base)
                if "/_" in "/" + rel.replace(os.sep, "/"):
                    continue  # unpublished samples / drafts
                txt = self.read(path)
                if "content-expires" not in txt and "data-expires" not in txt:
                    continue
                mm = META_EXP_RE.search(txt)
                if mm and is_expired(mm.group(1), self.today):
                    gone_pages.setdefault(root, set()).add(page_url(rel))
                    self.log.append(f"page  {root}/{rel}: deleted (content-expires {mm.group(1)})")
                    self.write(path, None)
                    continue
                new, removed = cut_expired_elements(txt, self.today)
                if removed:
                    for r in removed:
                        self.log.append(f"html  {root}/{rel}: removed «{r[:90]}»")
                    cut_text[(root, page_url(rel))] = removed
                    self.write(path, new)
        self.search_indexes(gone_pages, cut_text)
        origin = self.p["origin"]
        all_gone = {origin + u for urls in gone_pages.values() for u in urls}
        if all_gone:
            for sm in self.p["sitemaps"]:
                path = ROOT / sm
                if not path.exists():
                    continue
                txt = self.read(path)
                new = re.sub(r"\s*<url>\s*<loc>([^<]*)</loc>.*?</url>",
                             lambda m: "" if m.group(1).strip() in all_gone else m.group(0), txt, flags=re.S)
                if "</urlset>" not in new:
                    raise ExpiryError(f"{sm}: lost </urlset>")
                self.write(path, new)
            for fd in self.p["feeds"]:
                path = ROOT / fd
                if not path.exists():
                    continue
                txt = self.read(path)
                new = re.sub(r"\s*<item>.*?<link>([^<]*)</link>.*?</item>",
                             lambda m: "" if m.group(1).strip() in all_gone else m.group(0), txt, flags=re.S)
                self.write(path, new)

    def search_indexes(self, gone_pages, cut_text):
        for root in self.p["html_roots"]:
            for f in sorted(glob.glob(str(ROOT / root / self.p["search_index"]))):
                path = Path(f)
                orig = self.read(path)
                doc = json.loads(orig)
                pages = doc.get("pages") if isinstance(doc, dict) else None
                if not isinstance(pages, list):
                    continue
                changed = False
                keep = []
                for pg in pages:
                    u = pg.get("u", "")
                    if u.split("#")[0] in gone_pages.get(root, set()):
                        changed = True
                        continue
                    for chunk in cut_text.get((root, u), []):
                        b = pg.get("b", "")
                        if chunk and chunk in b:
                            pg["b"] = re.sub(r"\s{2,}", " ", b.replace(chunk, "")).strip()
                            rest = " ".join([pg.get("t", ""), pg.get("h", ""), pg["b"]]).lower()
                            if isinstance(pg.get("k"), list):
                                pg["k"] = [k for k in pg["k"] if k.lower() not in chunk.lower() or k.lower() in rest]
                            changed = True
                            self.log.append(f"index {path.relative_to(ROOT)} {u}: snippet cut")
                    keep.append(pg)
                if changed:
                    doc["pages"] = keep
                    self.write(path, dump_like(orig, doc))

    # 5. Pawpartout events counters
    def events_counters(self):
        ep = self.p.get("events_page")
        if not ep or (ROOT / ep) not in self.new:
            return
        path = ROOT / ep
        txt = self.read(path)
        cats = re.findall(r'<article class="ev-card[^"]*"[^>]*\bdata-category="([^"]*)"', txt)
        n = len(cats)

        def pill(m):
            cnt = n if m.group(2) == "all" else cats.count(m.group(2))
            return f"{m.group(1)}{m.group(3)} ({cnt}){m.group(4)}"
        txt = re.sub(r'(<button type="button" class="ev-pill" data-group="category" data-value="([^"]*)"[^>]*>)([^<]*?) \(\d+\)(</button>)', pill, txt)
        txt = re.sub(r'(<span id="ev-shown">)\d+(</span>)', lambda m: f"{m.group(1)}{n}{m.group(2)}", txt)
        txt = re.sub(r'(<span id="ev-total">)\d+(</span>)', lambda m: f"{m.group(1)}{n}{m.group(2)}", txt)
        self.write(path, txt)
        self.log.append(f"count {ep}: {n} events left")

    def run(self):
        self.data_sources()
        self.html()
        self.events_counters()


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--today", default=os.environ.get("EXPIRY_TODAY") or None,
                    help="Override today's date (YYYY-MM-DD, KST) for a simulation")
    ap.add_argument("--dry-run", action="store_true", help="Print the diff, write nothing")
    ap.add_argument("--site", choices=sorted(PROFILES), default=None)
    a = ap.parse_args(argv)
    site = a.site or ("pcc" if (ROOT / "data" / "airlines").is_dir() else "pawpartout")
    today = date.fromisoformat(a.today) if a.today else kst_today()
    ps = Pass(PROFILES[site], today)
    try:
        ps.run()
    except ExpiryError as err:
        print(f"expire_items: {err}", file=sys.stderr)
        return 2
    print(f"expire_items: site={site} today={today.isoformat()} (KST) changes={len(ps.new)}")
    for line in ps.log:
        print("  " + line)
    for path, text in sorted(ps.new.items()):
        rel = str(path.relative_to(ROOT))
        if a.dry_run:
            old = path.read_text(encoding="utf-8").splitlines(keepends=True)
            new = [] if text is None else text.splitlines(keepends=True)
            sys.stdout.writelines(difflib.unified_diff(old, new, "a/" + rel, "b/" + rel if text is not None else "/dev/null", n=1))
        elif text is None:
            path.unlink()
            try:
                path.parent.rmdir()
            except OSError:
                pass
        else:
            path.write_text(text, encoding="utf-8")
    if not ps.new:
        print("  nothing expired")
    elif not a.dry_run and site == "pcc":
        import runpy
        runpy.run_path(str(ROOT / "tools" / "sitemap_lastmod.py"))["update"](ROOT, today=today.isoformat())
    return 0


if __name__ == "__main__":
    sys.exit(main())
