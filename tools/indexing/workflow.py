#!/usr/bin/env python3
"""Indexing workflow helpers for PetPolicyCheck.

Used by /workspace/tools/pcc-precheck/pcc_precheck.py (modes pre, post,
followup, urgent) and also runnable on its own:

    python3 tools/indexing/workflow.py pre --repo . --diff origin/main..HEAD --out /tmp/pre --start-server

Indexing goes through the sitemap. This script never calls the Google
Indexing API and never submits a sitemap to Search Console (a box script
cannot). It prints the exact property and feed path for the agent to pass
to the Search Console connector (submit_sitemap / inspect_url).

IndexNow is dry-run by default and only POSTs with --indexnow-submit.
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from collections import defaultdict
from pathlib import Path
from typing import Any

# Allow running as a sibling of pcc_precheck.py or as tools/indexing/workflow.py.
_HERE = Path(__file__).resolve().parent
_PRECHECK_CANDIDATES = [
    _HERE.parent / "pcc-precheck",  # repo/tools/pcc-precheck (if vendored)
    Path("/workspace/tools/pcc-precheck"),
    _HERE,  # same folder as a copied indexing_workflow.py
]
for _p in _PRECHECK_CANDIDATES:
    if _p.is_dir() and str(_p) not in sys.path:
        sys.path.append(str(_p))

try:
    import pcc_precheck as pc
except ImportError:  # pragma: no cover - standalone helpers below still work
    pc = None  # type: ignore

SITE_ORIGIN = "https://petpolicycheck.com"
GSC_SITE_URL = "https://petpolicycheck.com/"
GSC_SITEMAP_URL = "https://petpolicycheck.com/sitemap.xml"
INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow"
KEY_STEM_RE = re.compile(r"^[0-9a-f]{32}$")
HREF_RE = re.compile(r"""href\s*=\s*["']([^"']+)["']""", re.I)
URL_BLOCK_RE = re.compile(r"<url>\s*(.*?)\s*</url>", re.S | re.I)
LOC_RE = re.compile(r"<loc>\s*([^<\s]+)\s*</loc>", re.I)
LASTMOD_RE = re.compile(r"<lastmod>\s*([^<\s]+)\s*</lastmod>", re.I)
TODAY = dt.date.today().isoformat()


def die(msg: str, code: int = 2) -> None:
    print(msg, file=sys.stderr)
    raise SystemExit(code)


def load_json(path: Path) -> Any:
    return json.loads(path.read_text(encoding="utf-8"))


def dump_json(path: Path, data: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def md_table(rows: list[dict], fields: list[str], headers: list[str] | None = None) -> str:
    if pc is not None:
        return pc.md_table(rows, fields, headers)
    headers = headers or fields
    lines = [
        "| " + " | ".join(headers) + " |",
        "| " + " | ".join("---" for _ in headers) + " |",
    ]
    for r in rows:
        vals = [str(r.get(k, "")).replace("|", "\\|").replace("\n", " ") for k in fields]
        lines.append("| " + " | ".join(vals) + " |")
    if not rows:
        lines.append("| " + " | ".join("—" for _ in fields) + " |")
    return "\n".join(lines) + "\n"


def url_to_file(site: Path, url_path: str) -> Path | None:
    if pc is not None:
        return pc.url_to_file(site, url_path)
    p = url_path.split("#")[0].split("?")[0]
    if not p.startswith("/"):
        p = "/" + p
    rel = p[1:]
    candidates: list[Path] = []
    if p.endswith("/"):
        candidates += [site / rel / "index.html", site / (rel.rstrip("/") + ".html")]
    elif p.endswith(".html"):
        candidates += [site / rel, site / rel[: -len(".html")] / "index.html"]
    else:
        candidates += [site / (rel + ".html"), site / rel / "index.html"]
    for c in candidates:
        if c.is_file():
            return c
    return None


def file_to_url(rel: str) -> str | None:
    if pc is not None:
        return pc.file_to_url(rel)
    rel = rel.replace("\\", "/")
    for prefix in ("site/", "static/"):
        if rel.startswith(prefix):
            rel = rel[len(prefix) :]
            break
    else:
        return None
    if not rel.endswith(".html"):
        return None
    if rel.endswith("/index.html"):
        return "/" + rel[: -len("index.html")]
    return "/" + rel


def path_to_relfile(site: Path, url_path: str) -> str | None:
    f = url_to_file(site, url_path)
    if not f:
        return None
    try:
        return f.relative_to(site).as_posix()
    except ValueError:
        return f.name


def extract_head(html: str) -> dict:
    if pc is not None:
        return pc.extract_head(html)
    can = re.search(r'<link[^>]+rel=["\']canonical["\'][^>]*>', html, re.I)
    can_href = ""
    if can:
        m = re.search(r'href=["\']([^"\']+)["\']', can.group(0), re.I)
        can_href = m.group(1) if m else ""
    robots = re.search(
        r'<meta[^>]+name=["\']robots["\'][^>]*content=["\']([^"\']+)["\']', html, re.I
    )
    return {
        "canonical": can_href,
        "robots": robots.group(1).lower() if robots else "",
    }


def expected_canonical(url_path: str) -> str:
    if pc is not None:
        return pc.expected_canonical(url_path)
    return SITE_ORIGIN + url_path.split("#")[0].split("?")[0]


def parse_sitemap_xml(text: str) -> list[dict]:
    rows = []
    for block in URL_BLOCK_RE.findall(text or ""):
        loc_m = LOC_RE.search(block)
        if not loc_m:
            continue
        loc = loc_m.group(1).strip()
        lm_m = LASTMOD_RE.search(block)
        path = urllib.parse.urlparse(loc).path or "/"
        rows.append(
            {
                "loc": loc,
                "path": path,
                "lastmod": lm_m.group(1).strip() if lm_m else "",
                "block": block,
            }
        )
    return rows


def read_sitemap(site: Path) -> list[dict]:
    p = site / "sitemap.xml"
    if not p.is_file():
        return []
    return parse_sitemap_xml(p.read_text(encoding="utf-8"))


def loc_for_path(url_path: str) -> str:
    if url_path.startswith("http"):
        return url_path
    if not url_path.startswith("/"):
        url_path = "/" + url_path
    return SITE_ORIGIN + url_path


def normalize_path(url_path: str) -> str:
    if url_path.startswith("http"):
        url_path = urllib.parse.urlparse(url_path).path or "/"
    path = url_path.split("#")[0].split("?")[0]
    if not path.startswith("/"):
        path = "/" + path
    if path.endswith("/index.html"):
        path = path[: -len("index.html")]
    if path in ("", "/index.html"):
        path = "/"
    return path


def sitemap_paths(entries: list[dict]) -> set[str]:
    return {normalize_path(e["path"]) for e in entries}


# ---------- lastmod from git ----------
def git_run(repo: Path, args: list[str]):
    if pc is not None:
        return pc.git_run(repo, args)
    import subprocess

    return subprocess.run(
        ["git", "-C", str(repo), *args], check=False, capture_output=True, text=True
    )


def git_lastmod_for_file(repo: Path, relpath: str) -> str:
    """YYYY-MM-DD of the last commit that touched relpath (box-local date).

    Untracked or dirty files use today when it is later than the last commit.
    """
    log = git_run(repo, ["log", "-1", "--format=%cs", "--", relpath])
    committed = (log.stdout or "").strip() if log.returncode == 0 else ""
    st = git_run(repo, ["status", "--porcelain", "--", relpath])
    dirty = bool((st.stdout or "").strip())
    if dirty or not committed:
        return max(committed, TODAY) if committed else TODAY
    return committed


def lastmod_plan(repo: Path, site: Path, pages: list[str]) -> list[dict]:
    entries = read_sitemap(site)
    by_path = {normalize_path(e["path"]): e for e in entries}
    plan = []
    for raw in pages:
        path = normalize_path(raw)
        rel = path_to_relfile(site, path)
        git_path = f"site/{rel}" if rel else ""
        date = git_lastmod_for_file(repo, git_path) if git_path else TODAY
        current = by_path.get(path)
        in_sitemap = current is not None
        current_lm = current["lastmod"] if current else ""
        html = url_to_file(site, path)
        noindex = False
        if html:
            robots = extract_head(html.read_text(encoding="utf-8", errors="replace")).get(
                "robots", ""
            )
            noindex = "noindex" in robots
        action = "ok"
        if noindex:
            action = "skip-noindex" if not in_sitemap else "remove-noindex"
        elif not in_sitemap:
            action = "add"
        elif current_lm != date:
            action = "update"
        plan.append(
            {
                "page": path,
                "loc": loc_for_path(path),
                "lastmod": date,
                "current_lastmod": current_lm,
                "in_sitemap": "yes" if in_sitemap else "no",
                "action": action,
                "file": git_path,
            }
        )
    return plan


def apply_lastmod(site: Path, plan: list[dict], also: Path | None = None) -> list[Path]:
    """Write lastmod (and add missing indexable locs) to sitemap.xml. Returns written paths."""
    written: list[Path] = []
    targets = [site / "sitemap.xml"]
    if also is not None:
        targets.append(also / "sitemap.xml")
    changes = [p for p in plan if p["action"] in ("update", "add")]
    removals = [p for p in plan if p["action"] == "remove-noindex"]
    if not changes and not removals:
        return written
    for target in targets:
        if not target.is_file() and not changes:
            continue
        text = target.read_text(encoding="utf-8") if target.is_file() else (
            '<?xml version="1.0" encoding="UTF-8"?>\n'
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>\n'
        )
        for item in changes:
            loc = item["loc"]
            date = item["lastmod"]
            if item["action"] == "update":
                text = _replace_lastmod(text, loc, date)
            elif item["action"] == "add":
                if loc not in text:
                    text = _append_url(text, loc, date)
        for item in removals:
            text = _remove_url(text, item["loc"])
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(text, encoding="utf-8")
        written.append(target)
    return written


def _replace_lastmod(text: str, loc: str, date: str) -> str:
    loc_esc = re.escape(loc)

    def repl(m: re.Match) -> str:
        block = m.group(0)
        if not re.search(rf"<loc>\s*{loc_esc}\s*</loc>", block, re.I):
            return block
        if LASTMOD_RE.search(block):
            block = LASTMOD_RE.sub(f"<lastmod>{date}</lastmod>", block, count=1)
        else:
            block = re.sub(
                r"</url>", f"<lastmod>{date}</lastmod></url>", block, count=1, flags=re.I
            )
        return block

    new, n = re.subn(r"<url>.*?</url>", repl, text, flags=re.S | re.I)
    return new if n else text


def _append_url(text: str, loc: str, date: str) -> str:
    entry = f"<url><loc>{loc}</loc><lastmod>{date}</lastmod></url>"
    if "</urlset>" in text:
        return text.replace("</urlset>", entry + "</urlset>", 1)
    return text.rstrip() + "\n" + entry + "\n"


def _remove_url(text: str, loc: str) -> str:
    loc_esc = re.escape(loc)
    return re.sub(
        rf"<url>\s*<loc>\s*{loc_esc}\s*</loc>\s*(?:<lastmod>\s*[^<]*\s*</lastmod>\s*)?</url>",
        "",
        text,
        count=1,
        flags=re.I,
    )


# ---------- sitemap validity ----------
def canonical_matches(can: str, expected: str) -> bool:
    if not can:
        return False
    a = can.rstrip("/") or "/"
    b = expected.rstrip("/") or "/"
    return a == b or can == expected


def is_indexnow_key_loc(loc: str, path: str) -> bool:
    name = Path(urllib.parse.urlparse(loc).path).name
    stem = Path(name).stem
    return bool(KEY_STEM_RE.match(stem) or KEY_STEM_RE.match(Path(path).name))


def validate_sitemap(
    site: Path,
    base_url: str | None = None,
    scope_paths: set[str] | None = None,
) -> list[dict]:
    """Check sitemap locs: file exists (HTTP 200 if a server is up), self-canonical, not noindex.

    If scope_paths is set, rows for other locs are still returned but marked scope=other.
    """
    entries = read_sitemap(site)
    rows = []
    http_ok = False
    host = port = None
    if base_url and pc is not None:
        try:
            host, port, _ = pc.parse_base(base_url)
            http_ok = pc.http_status(host, port, "/") in (200, 301, 302, 304)
        except Exception:
            http_ok = False
    for e in entries:
        path = normalize_path(e["path"])
        loc = e["loc"]
        in_scope = scope_paths is None or path in scope_paths or normalize_path(e["path"]) in (
            scope_paths or set()
        )
        flags: list[str] = []
        notes: list[str] = []
        result = "OK"
        f = url_to_file(site, path)
        http_code: int | str = ""
        if is_indexnow_key_loc(loc, path):
            flags.append("key-file")
            notes.append("IndexNow key file must not appear in the sitemap")
            result = "KO"
        if not f:
            flags.append("missing")
            notes.append("URL has no matching file under site/")
            result = "KO"
            http_code = 404
        else:
            html = f.read_text(encoding="utf-8", errors="replace")
            head = extract_head(html)
            robots = head.get("robots") or ""
            can = head.get("canonical") or ""
            expected = expected_canonical(path)
            if "noindex" in robots:
                flags.append("noindex")
                notes.append("noindex page is listed in the sitemap")
                result = "KO"
            if not can:
                flags.append("canonical")
                notes.append("missing canonical")
                result = "KO"
            elif not canonical_matches(can, expected):
                flags.append("canonical")
                notes.append(f"canonical {can} != {expected}")
                result = "KO"
            if http_ok and host is not None and port is not None:
                http_code = pc.http_status(host, port, path)
                if http_code != 200:
                    flags.append("http")
                    notes.append(f"HTTP {http_code}")
                    result = "KO"
            else:
                http_code = 200  # file exists; GitHub Pages will serve it
        if not e["lastmod"]:
            notes.append("missing lastmod")
            # lastmod is set by pre for touched pages; missing lastmod is a warning, not a KO
        if scope_paths is None:
            scope = "all"
        else:
            scope = "touched" if in_scope else "other"
        rows.append(
            {
                "page": path,
                "loc": loc,
                "http_code": http_code,
                "lastmod": e["lastmod"],
                "scope": scope,
                "flags": " ".join(flags),
                "result": result,
                "note": "; ".join(notes),
            }
        )
    return rows


# ---------- orphans ----------
def iter_html(site: Path):
    for f in site.rglob("*.html"):
        if f.is_file():
            yield f


def file_url(site: Path, path: Path) -> str | None:
    try:
        rel = path.relative_to(site).as_posix()
    except ValueError:
        return None
    return file_to_url("site/" + rel)


def resolve_href(src_url: str, href: str) -> str | None:
    href = (href or "").strip()
    if not href or href.startswith(("#", "mailto:", "tel:", "javascript:", "data:")):
        return None
    if href.startswith("//"):
        href = "https:" + href
    if href.startswith("http"):
        p = urllib.parse.urlparse(href)
        if p.netloc not in ("petpolicycheck.com", "www.petpolicycheck.com"):
            return None
        path = p.path or "/"
    else:
        path = urllib.parse.urlparse(urllib.parse.urljoin(SITE_ORIGIN + src_url, href)).path or "/"
    return normalize_path(path)


def build_inbound_map(site: Path) -> dict[str, list[str]]:
    inbound: dict[str, list[str]] = defaultdict(list)
    for f in iter_html(site):
        src = file_url(site, f)
        if not src:
            continue
        try:
            html = f.read_text(encoding="utf-8", errors="replace")
        except OSError:
            continue
        # Visible links only: <a href>. Not canonical, not hreflang <link>.
        # Cheap cut: search only in <a ...> tags.
        for m in re.finditer(r"<a\b[^>]*?>", html, re.I):
            hrefs = HREF_RE.findall(m.group(0))
            for href in hrefs:
                dest = resolve_href(src, href)
                if dest and dest != src and src not in inbound[dest]:
                    inbound[dest].append(src)
    return inbound


def check_orphans(
    site: Path,
    pages: list[str],
    new_pages: list[str] | None = None,
) -> list[dict]:
    """Each page must have a visible <a> from another already-sitemapped page."""
    entries = read_sitemap(site)
    in_sitemap = sitemap_paths(entries)
    noindex_pages = set()
    for e in entries:
        f = url_to_file(site, e["path"])
        if not f:
            continue
        if "noindex" in (
            extract_head(f.read_text(encoding="utf-8", errors="replace")).get("robots") or ""
        ):
            noindex_pages.add(normalize_path(e["path"]))
    inbound = build_inbound_map(site)
    new_set = {normalize_path(p) for p in (new_pages or [])}
    check_set = [normalize_path(p) for p in (new_pages or pages)]
    # unique, stable
    seen = set()
    ordered = []
    for p in check_set:
        if p not in seen:
            seen.add(p)
            ordered.append(p)
    rows = []
    for path in ordered:
        sources = inbound.get(path, [])
        valid = []
        for src in sources:
            nsrc = normalize_path(src)
            if nsrc == path:
                continue
            if nsrc not in in_sitemap:
                continue
            if nsrc in noindex_pages:
                continue
            if nsrc in new_set:
                continue  # two new pages linking only to each other is not enough
            valid.append(nsrc)
        is_hub = any(
            src.endswith("/") or src.endswith("/index.html") or "/index" in src or src.count("/") <= 2
            for src in valid
        )
        ok = bool(valid)
        note = ""
        if ok:
            hubs = [s for s in valid if s.endswith("/") or s.rstrip("/").endswith("index")]
            shown = (hubs or valid)[:5]
            note = "linked from " + ", ".join(shown)
            if not hubs and not is_hub:
                note += " (no hub/index among sources; a hub link is preferred)"
        else:
            others = sources[:5]
            note = "no visible <a href> from an already-sitemapped page"
            if others:
                note += " (ignored: " + ", ".join(others) + ")"
        rows.append(
            {
                "page": path,
                "inbound": ", ".join(valid[:8]),
                "inbound_count": len(valid),
                "result": "OK" if ok else "KO",
                "note": note,
            }
        )
    return rows


# ---------- IndexNow ----------
def find_indexnow_key(site: Path, repo: Path | None = None) -> tuple[str, Path] | None:
    roots = [site]
    if repo is not None:
        roots.append(repo / "static")
        roots.append(repo / "site")
    seen = set()
    for root in roots:
        if not root.is_dir():
            continue
        for p in root.glob("*.txt"):
            if p in seen:
                continue
            seen.add(p)
            if KEY_STEM_RE.match(p.stem) and p.read_text(encoding="utf-8").strip() == p.stem:
                return p.stem, p
    return None


def indexnow_payload(key: str, urls: list[str]) -> dict:
    return {
        "host": "petpolicycheck.com",
        "key": key,
        "keyLocation": f"{SITE_ORIGIN}/{key}.txt",
        "urlList": urls,
    }


def post_indexnow(payload: dict) -> tuple[int, str]:
    body = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(
        INDEXNOW_ENDPOINT,
        data=body,
        headers={"Content-Type": "application/json; charset=utf-8"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            return resp.status, resp.read().decode("utf-8", "replace")[:500]
    except urllib.error.HTTPError as exc:
        return exc.code, exc.read().decode("utf-8", "replace")[:500]
    except urllib.error.URLError as exc:
        return 0, str(exc)


# ---------- urgent queue ----------
def queue_path(repo: Path) -> Path:
    return repo / "tools" / "indexing" / "queue.json"


def load_queue(repo: Path) -> dict:
    p = queue_path(repo)
    if not p.is_file():
        return {
            "version": 1,
            "note": "Urgent-only list for a manual Search Console 'Request indexing'.",
            "entries": [],
        }
    return load_json(p)


def save_queue(repo: Path, data: dict) -> None:
    dump_json(queue_path(repo), data)


def normalize_queue_url(url: str) -> str:
    url = url.strip()
    if url.startswith("/"):
        return loc_for_path(url)
    return url


def mark_queue_done(repo: Path, url: str, when: str | None = None) -> dict | None:
    data = load_queue(repo)
    target = normalize_queue_url(url)
    when = when or dt.datetime.now().astimezone().isoformat(timespec="seconds")
    found = None
    for e in data.get("entries") or []:
        if e.get("url") == target or normalize_path(e.get("url") or "") == normalize_path(target):
            e["status"] = "done"
            e["requested_at"] = when
            found = e
            break
    if found is None:
        return None
    save_queue(repo, data)
    return found


# ---------- followup ----------
def write_followup_list(out: Path, pages: list[str], title: str = "") -> Path:
    urls = [loc_for_path(normalize_path(p)) for p in pages]
    # unique
    seen = set()
    uniq = []
    for u in urls:
        if u not in seen:
            seen.add(u)
            uniq.append(u)
    payload = {
        "siteUrl": GSC_SITE_URL,
        "sitemap": GSC_SITEMAP_URL,
        "note": (
            "Run at the earliest the next day. The agent should call the Search "
            "Console connector inspect_url for each URL (inspectionUrl below, "
            f"siteUrl={GSC_SITE_URL}), save the raw JSON, then rerun followup "
            "with --results <file>."
        ),
        "urls": uniq,
    }
    path = out / "followup-urls.json"
    dump_json(path, payload)
    lines = [
        "# Follow-up URL inspection\n",
        f"- Search Console property (`siteUrl`): `{GSC_SITE_URL}`",
        f"- Sitemap (`feedpath`): `{GSC_SITEMAP_URL}`",
        "- Earliest: the day after publication.",
        "- For each URL, call `inspect_url` on the Google Search Console connector, "
        "save the responses as JSON, then rerun `pcc_precheck.py followup --results <file>`.",
        "",
        "## URLs to inspect\n",
    ]
    for u in uniq:
        lines.append(f"- {u}")
    if not uniq:
        lines.append("- (none)")
    (out / "followup-urls.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    return path


def _pick(d: dict, *keys, default=""):
    for k in keys:
        if not k:
            continue
        cur: Any = d
        ok = True
        for part in k.split("."):
            if isinstance(cur, dict) and part in cur:
                cur = cur[part]
            else:
                ok = False
                break
        if ok and cur not in (None, ""):
            if isinstance(cur, (dict, list)):
                return json.dumps(cur, ensure_ascii=False)
            return str(cur)
    return default


def flatten_inspect_result(item: Any) -> dict:
    """Accept a raw inspect_url connector body, or a pre-flattened row."""
    if not isinstance(item, dict):
        return {
            "url": str(item),
            "verdict": "",
            "coverage": "",
            "canonical": "",
            "last_crawl": "",
            "note": "unrecognized result shape",
        }
    # already flattened
    if "url" in item and ("verdict" in item or "coverage" in item or "state" in item):
        return {
            "url": item.get("url") or item.get("inspectionUrl") or "",
            "verdict": item.get("verdict") or item.get("state") or item.get("indexStatus") or "",
            "coverage": item.get("coverage") or item.get("coverageState") or "",
            "canonical": item.get("canonical") or item.get("googleCanonical") or "",
            "last_crawl": item.get("last_crawl") or item.get("lastCrawlTime") or "",
            "note": item.get("note") or item.get("reason") or "",
        }
    insp = item.get("inspectionResult") or item.get("result") or item
    ir = insp.get("indexStatusResult") if isinstance(insp, dict) else {}
    if not isinstance(ir, dict):
        ir = {}
    url = (
        item.get("inspectionUrl")
        or item.get("inspection_url")
        or _pick(insp, "inspectionResultLink")
        or _pick(item, "url")
    )
    def _clean(val: str) -> str:
        if not val or val.endswith("_UNSPECIFIED") or val == "VERDICT_UNSPECIFIED":
            return ""
        return val

    verdict = _clean(_pick(ir, "verdict", "indexingState", "indexStatus"))
    coverage = _clean(_pick(ir, "coverageState"))
    canonical = _clean(_pick(ir, "googleCanonical", "userCanonical", "canonical"))
    last_crawl = _clean(_pick(ir, "lastCrawlTime"))
    note_parts = []
    fetch = _clean(_pick(ir, "pageFetchState"))
    if fetch:
        note_parts.append(fetch)
    robots = _clean(_pick(ir, "robotsTxtState"))
    if robots:
        note_parts.append(robots)
    reason = _clean(_pick(ir, "verdictReason"))
    if reason:
        note_parts.append(reason)
    sm = ir.get("sitemap")
    if isinstance(sm, list) and sm:
        note_parts.append("sitemap: " + ", ".join(str(x) for x in sm))
    elif isinstance(sm, str) and sm:
        note_parts.append("sitemap: " + sm)
    note = "; ".join(note_parts)
    return {
        "url": url,
        "verdict": verdict,
        "coverage": coverage,
        "canonical": canonical,
        "last_crawl": last_crawl,
        "note": note,
    }


def load_inspect_results(path: Path) -> list[dict]:
    raw = load_json(path)
    items: list[Any]
    if isinstance(raw, list):
        items = raw
    elif isinstance(raw, dict):
        for key in ("results", "inspections", "urls", "items", "data"):
            if isinstance(raw.get(key), list):
                items = raw[key]
                break
        else:
            items = [raw]
    else:
        items = []
    return [flatten_inspect_result(it) for it in items]


def render_followup(results: list[dict], out: Path) -> Path:
    fields = ["url", "verdict", "coverage", "canonical", "last_crawl", "note"]
    headers = ["URL", "Verdict / state", "Coverage", "Canonical", "Last crawl", "Note"]
    md = [
        "# Search Console URL inspection\n",
        f"- Rows: **{len(results)}**",
        "",
        md_table(results, fields, headers),
    ]
    dest = out / "followup-status.md"
    dest.write_text("\n".join(md) + "\n", encoding="utf-8")
    dump_json(out / "followup-status.json", results)
    return dest


# ---------- GSC block ----------
def gsc_submit_block() -> str:
    return (
        "Google Search Console resubmit (the box script cannot call Search Console).\n"
        "The agent must use the Google Search Console connector:\n"
        "\n"
        f"  tool:       submit_sitemap\n"
        f"  siteUrl:    {GSC_SITE_URL}\n"
        f"  feedpath:   {GSC_SITEMAP_URL}\n"
        "\n"
        "Do not use the Google Indexing API (it is reserved for job postings and "
        "livestreams; misuse risks sanctions). Do not send a routine "
        "'Request indexing' batch.\n"
    )


def key_file_notes(repo: Path, site: Path, base_url: str | None) -> list[str]:
    found = find_indexnow_key(site, repo)
    notes = []
    if not found:
        notes.append("No IndexNow key file (32-hex .txt whose body equals its stem) at the site root.")
        return notes
    key, path = found
    notes.append(f"IndexNow key file: /{key}.txt (public by design) at {path}")
    sm = (site / "sitemap.xml").read_text(encoding="utf-8") if (site / "sitemap.xml").is_file() else ""
    if key in sm:
        notes.append("KO: IndexNow key file is listed in sitemap.xml (it must not be).")
    else:
        notes.append("IndexNow key file is not listed in sitemap.xml.")
    # content-type via local server when possible
    if base_url and pc is not None:
        try:
            host, port, origin = pc.parse_base(base_url)
            conn = __import__("http.client").client.HTTPConnection(host, port, timeout=5)
            conn.request("HEAD", f"/{key}.txt")
            resp = conn.getresponse()
            ctype = resp.getheader("Content-Type") or ""
            resp.read()
            conn.close()
            notes.append(f"Key file HTTP {resp.status}, Content-Type: {ctype or '(none)'}")
        except Exception as exc:
            notes.append(f"Key file Content-Type not checked ({exc}).")
    static = repo / "static" / f"{key}.txt"
    site_key = site / f"{key}.txt"
    if static.is_file() and site_key.is_file():
        same = static.read_bytes() == site_key.read_bytes()
        notes.append("site/ and static/ key files are identical." if same else "KO: site/ and static/ key files differ.")
    return notes


# ---------- mode runners ----------
def run_pre(
    repo: Path,
    site: Path,
    pages: list[str],
    new_pages: list[str],
    out: Path,
    base_url: str | None,
    write_lastmod: bool,
    sitemap_scope: str,
    orphan_pages: list[str] | None = None,
) -> dict:
    out.mkdir(parents=True, exist_ok=True)
    plan = lastmod_plan(repo, site, pages)
    written: list[str] = []
    if write_lastmod:
        static = repo / "static"
        also = static if static.is_dir() else None
        written_paths = apply_lastmod(site, plan, also=also)
        written = [str(p) for p in written_paths]
        if also and written_paths:
            import subprocess

            a = site / "sitemap.xml"
            b = also / "sitemap.xml"
            if a.is_file() and b.is_file():
                cmp = subprocess.run(["cmp", "-s", str(a), str(b)])
                if cmp.returncode != 0:
                    die("site/sitemap.xml and static/sitemap.xml differ after lastmod write")
    dump_json(out / "lastmod-plan.json", plan)
    lastmod_fields = ["page", "current_lastmod", "lastmod", "in_sitemap", "action", "file"]
    (out / "lastmod-plan.md").write_text(
        "# lastmod plan\n\n"
        + ("Written to sitemap.xml.\n\n" if written else "Dry-run: sitemap.xml was not modified.\n\n")
        + md_table(plan, lastmod_fields)
        + (f"\nWrote: {', '.join(written)}\n" if written else ""),
        encoding="utf-8",
    )

    scope_paths = {normalize_path(p) for p in pages} if sitemap_scope == "touched" else None
    validity = validate_sitemap(site, base_url=base_url, scope_paths=scope_paths)
    dump_json(out / "sitemap-validity.json", validity)
    v_fields = ["page", "http_code", "lastmod", "scope", "flags", "result", "note"]
    ko_rows = [r for r in validity if r["result"] == "KO"]
    sm_md = [
        "# Sitemap validity (HTTP 200, self-canonical, not noindex)\n",
        f"- URLs: **{len(validity)}**, KO: **{len(ko_rows)}**\n",
        "## KO\n",
        md_table(ko_rows, v_fields),
        "\n## All URLs\n",
        md_table(validity, v_fields),
    ]
    (out / "sitemap-validity.md").write_text("\n".join(sm_md), encoding="utf-8")

    # orphan_pages: which URLs to check. new_pages: sources to exclude (other brand-new
    # pages in the same change). A listed hub such as /airlines/ must still count.
    if orphan_pages is not None:
        check_orphans_for = orphan_pages
        exclude_sources = new_pages or []
    elif new_pages:
        check_orphans_for = new_pages
        exclude_sources = new_pages
    else:
        check_orphans_for = []
        exclude_sources = []
    orphan_rows = check_orphans(site, check_orphans_for, new_pages=exclude_sources)
    dump_json(out / "orphans.json", orphan_rows)
    (out / "orphans.md").write_text(
        "# Internal links (orphan check)\n\n"
        "Every new or listed page must have at least one visible `<a href>` from a "
        "page that is already in the sitemap (a hub or index). Links only between "
        "new pages, hreflang `<link>` tags, and the sitemap itself do not count.\n\n"
        + md_table(orphan_rows, ["page", "inbound_count", "inbound", "result", "note"]),
        encoding="utf-8",
    )

    v_ko = [r for r in validity if r["result"] == "KO"]
    if sitemap_scope == "touched":
        fail_v = [r for r in v_ko if r["scope"] == "touched"]
        other_v = [r for r in v_ko if r["scope"] != "touched"]
    else:
        fail_v = v_ko
        other_v = []
    o_ko = [r for r in orphan_rows if r["result"] == "KO"]
    key_notes = key_file_notes(repo, site, base_url)
    key_ko = any(n.startswith("KO:") for n in key_notes)

    summary = {
        "mode": "pre",
        "pages": len(pages),
        "lastmod_updates": sum(1 for p in plan if p["action"] in ("update", "add", "remove-noindex")),
        "lastmod_written": bool(written),
        "sitemap_urls": len(validity),
        "sitemap_ko": len(fail_v),
        "sitemap_ko_other": len(other_v) if sitemap_scope == "touched" else 0,
        "orphan_ko": len(o_ko),
        "key_notes": key_notes,
        "ok": not (fail_v or o_ko or key_ko),
    }
    lines = [
        "# Indexing pre check\n",
        f"- Pages planned: **{summary['pages']}**",
        f"- lastmod actions (update/add/remove): **{summary['lastmod_updates']}**"
        + (" (written)" if written else " (not written)"),
        f"- Sitemap URLs checked: **{summary['sitemap_urls']}**, **{summary['sitemap_ko']}** KO",
    ]
    if summary["sitemap_ko_other"]:
        lines.append(
            f"- Other pre-existing sitemap KOs (not in this change): **{summary['sitemap_ko_other']}**"
        )
    lines.append(f"- Orphan KOs: **{summary['orphan_ko']}**")
    for n in key_notes:
        lines.append(f"- {n}")
    lines.append("")
    lines.append("## lastmod\n")
    lines.append((out / "lastmod-plan.md").read_text(encoding="utf-8"))
    lines.append("\n## Sitemap validity\n")
    lines.append((out / "sitemap-validity.md").read_text(encoding="utf-8"))
    lines.append("\n## Orphans\n")
    lines.append((out / "orphans.md").read_text(encoding="utf-8"))
    (out / "indexing-pre.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    dump_json(out / "indexing-pre-summary.json", summary)
    return summary


def run_post(
    repo: Path,
    site: Path,
    pages: list[str],
    out: Path,
    base_url: str | None,
    do_indexnow: bool,
    indexnow_submit: bool,
    sitemap_scope: str,
) -> dict:
    out.mkdir(parents=True, exist_ok=True)
    scope_paths = {normalize_path(p) for p in pages} if sitemap_scope == "touched" else None
    validity = validate_sitemap(site, base_url=base_url, scope_paths=scope_paths)
    v_ko = [r for r in validity if r["result"] == "KO"]
    if sitemap_scope == "touched":
        fail_v = [r for r in v_ko if r["scope"] == "touched"]
    else:
        fail_v = v_ko
    dump_json(out / "sitemap-validity.json", validity)
    (out / "sitemap-validity.md").write_text(
        "# Sitemap validity\n\n" + md_table(
            validity, ["page", "http_code", "lastmod", "scope", "flags", "result", "note"]
        ),
        encoding="utf-8",
    )
    write_followup_list(out, pages)
    (out / "gsc-submit.txt").write_text(gsc_submit_block(), encoding="utf-8")
    key_notes = key_file_notes(repo, site, base_url)
    payload = None
    indexnow_note = "IndexNow skipped (pass --indexnow for a dry-run payload)."
    if do_indexnow or indexnow_submit:
        found = find_indexnow_key(site, repo)
        if not found:
            indexnow_note = "IndexNow: no key file found."
        else:
            key, _ = found
            urls = [loc_for_path(normalize_path(p)) for p in pages]
            # unique
            seen = set()
            uniq = []
            for u in urls:
                if u not in seen:
                    seen.add(u)
                    uniq.append(u)
            payload = indexnow_payload(key, uniq)
            dump_json(out / "indexnow-payload.json", payload)
            if indexnow_submit:
                status, body = post_indexnow(payload)
                indexnow_note = f"IndexNow POST to {INDEXNOW_ENDPOINT}: HTTP {status} {body}"
            else:
                indexnow_note = (
                    f"IndexNow dry-run only (no POST). Payload written to indexnow-payload.json. "
                    f"Endpoint: {INDEXNOW_ENDPOINT}. {len(uniq)} URL(s)."
                )
    lines = [
        "# Indexing post check\n",
        gsc_submit_block(),
        f"- Sitemap KOs: **{len(fail_v)}** / {len(validity)}",
        f"- Follow-up list: `{out / 'followup-urls.json'}` ({len(pages)} touched path(s))",
        f"- {indexnow_note}",
    ]
    for n in key_notes:
        lines.append(f"- {n}")
    lines.append("")
    (out / "indexing-post.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    summary = {
        "mode": "post",
        "sitemap_ko": len(fail_v),
        "gsc_siteUrl": GSC_SITE_URL,
        "gsc_feedpath": GSC_SITEMAP_URL,
        "indexnow": indexnow_note,
        "ok": not fail_v,
    }
    dump_json(out / "indexing-post-summary.json", summary)
    print(gsc_submit_block())
    if payload and not indexnow_submit:
        print("IndexNow dry-run payload:")
        print(json.dumps(payload, indent=2, ensure_ascii=False))
    return summary


def run_followup(
    out: Path,
    pages: list[str] | None,
    results_path: Path | None,
) -> dict:
    out.mkdir(parents=True, exist_ok=True)
    if results_path:
        results = load_inspect_results(results_path)
        dest = render_followup(results, out)
        print(dest.read_text(encoding="utf-8"))
        return {"mode": "followup", "rows": len(results), "out": str(dest), "ok": True}
    if not pages:
        die("followup: pass --diff/--pages, or --results <inspect JSON>.")
    write_followup_list(out, pages)
    text = (out / "followup-urls.md").read_text(encoding="utf-8")
    print(text)
    return {"mode": "followup", "urls": len(pages), "out": str(out / "followup-urls.md"), "ok": True}


def run_urgent(repo: Path, mark_done: str | None, out: Path | None) -> dict:
    data = load_queue(repo)
    if mark_done:
        found = mark_queue_done(repo, mark_done)
        if not found:
            die(f"URL not in the urgent queue: {mark_done}")
        print(f"Marked done: {found['url']}")
        data = load_queue(repo)
    entries = data.get("entries") or []
    fields = ["url", "priority", "reason", "added", "scheduled_for", "requested_at", "status"]
    print("# Urgent Search Console queue\n")
    print(
        "Manual 'Request indexing' only: a fixed broken page, a 301, or Desk Pro, "
        "within the daily quota. Not a routine batch.\n"
    )
    print(md_table(entries, fields))
    if out:
        out.mkdir(parents=True, exist_ok=True)
        (out / "urgent-queue.md").write_text(
            "# Urgent Search Console queue\n\n" + md_table(entries, fields),
            encoding="utf-8",
        )
        dump_json(out / "urgent-queue.json", data)
    open_n = sum(1 for e in entries if e.get("status") not in ("done", "cancelled"))
    return {"mode": "urgent", "open": open_n, "total": len(entries), "ok": True}


def collect_new_pages(repo: Path, rev: str, site: Path) -> list[str]:
    """HTML pages added in the diff (including untracked)."""
    if ".." in rev:
        left = rev.split("..", 1)[0] or "HEAD"
    else:
        left = rev
    names = git_run(repo, ["diff", "--name-status", left, "--"])
    out_text = names.stdout if names.returncode == 0 else ""
    untracked = git_run(repo, ["ls-files", "--others", "--exclude-standard"])
    if untracked.returncode == 0:
        for up in untracked.stdout.splitlines():
            if up.strip():
                out_text += f"A\t{up.strip()}\n"
    pages = []
    for line in out_text.splitlines():
        if not line.strip():
            continue
        parts = line.split("\t")
        status, path = parts[0], parts[-1]
        if not status.startswith("A"):
            continue
        if path.startswith("static/") and (repo / "site" / path[len("static/") :]).exists():
            continue
        u = file_to_url(path)
        if u:
            pages.append(u)
    # unique
    seen = set()
    uniq = []
    for p in pages:
        if p not in seen:
            seen.add(p)
            uniq.append(p)
    return uniq


# ---------- CLI (standalone) ----------
def _standalone_argv(argv: list[str]) -> argparse.Namespace:
    ap = argparse.ArgumentParser(description="PetPolicyCheck indexing workflow (sitemap, not clicks).")
    ap.add_argument("mode", choices=("pre", "post", "followup", "urgent"))
    ap.add_argument("--repo", required=True)
    ap.add_argument("--site-dir", default="site")
    ap.add_argument("--base-url", default="http://127.0.0.1:8766")
    ap.add_argument("--start-server", action="store_true")
    ap.add_argument("--diff")
    ap.add_argument("--pages")
    ap.add_argument("--pages-file")
    ap.add_argument("--also")
    ap.add_argument("--out")
    ap.add_argument("--no-write", action="store_true", help="Do not modify sitemap.xml (pre).")
    ap.add_argument(
        "--sitemap-scope",
        choices=("all", "touched"),
        default="all",
        help="Validate the whole sitemap (default) or only touched URLs. KOs always print.",
    )
    ap.add_argument("--indexnow", action="store_true", help="Include an IndexNow dry-run payload (post).")
    ap.add_argument(
        "--indexnow-submit",
        action="store_true",
        help="Actually POST to IndexNow. Off by default; do not use unless asked.",
    )
    ap.add_argument("--results", help="followup: JSON from inspect_url (JSON in, markdown out).")
    ap.add_argument("--mark-done", help="urgent: mark this URL done.")
    return ap.parse_args(argv)


def standalone_main(argv: list[str] | None = None) -> int:
    args = _standalone_argv(argv or sys.argv[1:])
    repo = Path(args.repo).resolve()
    site = (repo / args.site_dir).resolve()
    if not site.is_dir():
        die(f"site directory not found: {site}")
    out = Path(args.out).resolve() if args.out else Path.cwd() / "indexing-out"
    pages: list[str] = []
    new_pages: list[str] = []
    if args.diff:
        if pc is not None:
            page_urls, _, _ = pc.collect_from_diff(repo, args.diff, site)
            pages.extend(page_urls)
        new_pages = collect_new_pages(repo, args.diff, site)
    if args.pages:
        pages.extend(p.strip() for p in args.pages.split(",") if p.strip())
    if args.pages_file:
        pages.extend(
            ln.strip()
            for ln in Path(args.pages_file).read_text(encoding="utf-8").splitlines()
            if ln.strip() and not ln.startswith("#")
        )
    if args.also:
        pages.extend(p.strip() for p in args.also.split(",") if p.strip())
    # unique
    seen = set()
    uniq = []
    for p in pages:
        if p.startswith("http"):
            p = urllib.parse.urlparse(p).path or "/"
        if not p.startswith("/"):
            p = "/" + p
        p = normalize_path(p)
        if p not in seen:
            seen.add(p)
            uniq.append(p)
    pages = uniq

    proc = None
    if args.start_server and args.mode in ("pre", "post") and pc is not None:
        proc = pc.start_server_if_needed(site, args.base_url)
    try:
        if args.mode == "pre":
            if new_pages:
                orphan_of, exclude = new_pages, new_pages
            elif args.diff:
                orphan_of, exclude = [], []
            else:
                orphan_of, exclude = pages, []
            summary = run_pre(
                repo,
                site,
                pages,
                exclude,
                out,
                args.base_url,
                write_lastmod=not args.no_write,
                sitemap_scope=args.sitemap_scope,
                orphan_pages=orphan_of,
            )
            print((out / "indexing-pre.md").read_text(encoding="utf-8"))
            return 0 if summary["ok"] else 1
        if args.mode == "post":
            summary = run_post(
                repo,
                site,
                pages,
                out,
                args.base_url,
                do_indexnow=args.indexnow,
                indexnow_submit=args.indexnow_submit,
                sitemap_scope=args.sitemap_scope,
            )
            print((out / "indexing-post.md").read_text(encoding="utf-8"))
            return 0 if summary["ok"] else 1
        if args.mode == "followup":
            results = Path(args.results).resolve() if args.results else None
            run_followup(out, pages or None, results)
            return 0
        if args.mode == "urgent":
            run_urgent(repo, args.mark_done, out if args.out else None)
            return 0
    finally:
        if proc:
            proc.terminate()
    return 2


if __name__ == "__main__":
    raise SystemExit(standalone_main())
