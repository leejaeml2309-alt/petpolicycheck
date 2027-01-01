#!/usr/bin/env python3
"""Update sitemap lastmod only when a listed page's content changes.

The committed data/sitemap-lastmod.json is the baseline, so this works without
git history. CSS, scripts, classes and formatting-only changes are ignored.
Use --check to verify without writing anything.
"""
import argparse
import hashlib
import html
import json
import re
import sys
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
KST = timezone(timedelta(hours=9))
URL_RE = re.compile(r"<url>.*?</url>", re.S)
LOC_RE = re.compile(r"<loc>(.*?)</loc>", re.S)
LASTMOD_RE = re.compile(r"<lastmod>.*?</lastmod>", re.S)
STORE = Path("data/sitemap-lastmod.json")


def today_kst():
    return datetime.now(KST).date().isoformat()


def fingerprint(data: bytes) -> str:
    s = data.decode("utf8", "replace")
    title = re.search(r"<title[^>]*>(.*?)</title>", s, re.S | re.I)
    desc = re.search(r'<meta\s+name=["\']description["\'][^>]*content=["\']([^"\']*)', s, re.I)
    body = re.search(r"<main\b[^>]*>(.*?)</main>", s, re.S | re.I)
    s = body.group(1) if body else s
    links = re.findall(r'<a\b[^>]*\bhref=["\']([^"\']*)', s, re.I)
    s = re.sub(r"<(script|style)\b.*?</\1>", " ", s, flags=re.S | re.I)
    text = " ".join(html.unescape(re.sub("<[^>]+>", " ", s)).split())
    payload = [title.group(1) if title else "", desc.group(1) if desc else "", text, links]
    return hashlib.sha256(json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode("utf8")).hexdigest()


def page_path(root: Path, loc: str) -> Path:
    rel = unquote(urlsplit(loc).path).lstrip("/")
    if not rel or rel.endswith("/"):
        rel += "index.html"
    site = (root / "site").resolve()
    p = (site / rel).resolve()
    if site != p and site not in p.parents:
        raise ValueError(f"Sitemap URL escapes site/: {loc}")
    return p


def dump_state(state) -> bytes:
    lines = [f"  {json.dumps(k, ensure_ascii=False)}: {json.dumps(state[k], ensure_ascii=False, sort_keys=True)}"
             for k in sorted(state)]
    return ("{\n" + ",\n".join(lines) + "\n}\n").encode("utf8")

def set_lastmod(block: str, value: str) -> str:
    old = LASTMOD_RE.search(block)
    if value:
        replacement = f"<lastmod>{value}</lastmod>"
        if old:
            return block[:old.start()] + replacement + block[old.end():]
        loc = LOC_RE.search(block)
        return block[:loc.end()] + replacement + block[loc.end():]
    if old:
        return block[:old.start()] + block[old.end():]
    return block


def update(root=ROOT, *, check=False, initialize=False, today=None):
    """Return the URLs whose content is new or changed. Preserve all other sitemap data."""
    root = Path(root)
    today = today or today_kst()
    site_sm = root / "site/sitemap.xml"
    static_sm = root / "static/sitemap.xml"
    store = root / STORE
    original = site_sm.read_bytes().decode("utf8")
    xml = ET.fromstring(original)
    blocks = URL_RE.findall(original)
    if len(blocks) != len(xml):
        raise ValueError("Unsupported sitemap structure; refusing to rewrite it")

    if initialize:
        if store.exists():
            raise ValueError(f"{store} already exists; refusing to reset the baseline")
        previous = {}
    else:
        if not store.is_file():
            raise ValueError(f"Missing {store}; refusing to reset sitemap dates")
        previous = json.loads(store.read_text(encoding="utf8"))

    state = {}
    changed = []

    def replace(match):
        block = match.group(0)
        loc_match = LOC_RE.search(block)
        if not loc_match:
            raise ValueError("Sitemap entry without <loc>")
        loc = html.unescape(loc_match.group(1))
        if loc in state:
            raise ValueError(f"Duplicate sitemap URL: {loc}")
        path = page_path(root, loc)
        if not path.is_file():
            raise ValueError(f"Sitemap page does not exist: {loc} ({path})")
        digest = fingerprint(path.read_bytes())
        lm = LASTMOD_RE.search(block)
        current = lm.group(0)[len("<lastmod>"):-len("</lastmod>")] if lm else ""
        old = previous.get(loc)
        if initialize:
            value = current
        elif old is None or old["sha256"] != digest:
            value = today
            changed.append(loc)
        else:
            # Also undo dates rewritten by builders or by a visual-only change.
            value = old["lastmod"]
        state[loc] = {"sha256": digest, "lastmod": value}
        return set_lastmod(block, value) if value != current else block

    updated = URL_RE.sub(replace, original).encode("utf8")
    ET.fromstring(updated)
    writes = {site_sm: updated, store: dump_state(state)}
    if static_sm.exists():
        writes[static_sm] = updated
    pending = [p for p, data in writes.items() if not p.exists() or p.read_bytes() != data]

    if check and pending:
        raise ValueError(
            "Sitemap lastmod is out of date: "
            + ", ".join(str(p.relative_to(root)) for p in pending)
            + f" ({len(changed)} new or changed page(s)). Run: python3 tools/sitemap_lastmod.py"
            + "".join("\n  " + u for u in changed[:20])
        )
    if not check:
        for p in pending:
            p.write_bytes(writes[p])
    print(f"Sitemap lastmod: {len(state)} URLs, {len(changed)} content date(s) updated"
          + (" (check OK)" if check else ""))
    return changed


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--root", type=Path, default=ROOT)
    mode = ap.add_mutually_exclusive_group()
    mode.add_argument("--check", action="store_true", help="fail if the committed sitemap or hashes are stale")
    mode.add_argument("--initialize", action="store_true", help="first-time baseline only; keep current dates")
    args = ap.parse_args(argv)
    try:
        update(args.root, check=args.check, initialize=args.initialize)
    except (ValueError, OSError, ET.ParseError, KeyError) as exc:
        print(f"sitemap_lastmod: {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
