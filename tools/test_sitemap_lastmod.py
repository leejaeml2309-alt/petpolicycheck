#!/usr/bin/env python3
"""Isolated tests for content-based sitemap dates."""
import contextlib
import io
import json
import tempfile
import unittest
from pathlib import Path

import sitemap_lastmod as sm


class SitemapLastmodTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        for d in ("site", "static", "data"):
            (self.root / d).mkdir()
        self.page = self.root / "site/index.html"
        self.page.write_text(
            '<html><head><title>Home</title><meta name="description" content="Description"></head>'
            '<body><main><p>Hello</p><a href="/one/">One</a></main></body></html>'
        )
        self.xml = self.root / "site/sitemap.xml"
        self.xml.write_text(
            '<?xml version="1.0" encoding="UTF-8"?>\n'
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
            '<url><loc>https://petpolicycheck.com/</loc><lastmod>2026-12-01</lastmod>'
            '<priority>0.8</priority></url></urlset>\n'
        )
        self.mirror = self.root / "static/sitemap.xml"
        self.mirror.write_bytes(self.xml.read_bytes())
        self.run_update(initialize=True)

    def tearDown(self):
        self.tmp.cleanup()

    def run_update(self, **kw):
        kw.setdefault("today", "2027-01-01")
        with contextlib.redirect_stdout(io.StringIO()):
            return sm.update(self.root, **kw)

    def snapshot(self):
        return {str(p.relative_to(self.root)): p.read_bytes()
                for p in sorted(self.root.rglob("*")) if p.is_file()}

    def change(self, old, new):
        text = self.page.read_text()
        self.assertIn(old, text)
        self.page.write_text(text.replace(old, new))

    def test_unchanged_and_visual_only(self):
        before = self.snapshot()
        self.assertEqual(self.run_update(), [])
        self.assertEqual(before, self.snapshot())
        self.change("<p>Hello</p>", '<p class="new">Hello</p>  <style>p{color:red}</style><script>var x=1;</script>')
        self.assertEqual(self.run_update(), [])
        before.pop("site/index.html")
        after = self.snapshot()
        after.pop("site/index.html")
        self.assertEqual(before, after)
        self.run_update(check=True)

    def test_content_changes(self):
        cases = [
            ("<p>Hello</p>", "<p>Updated</p>"),
            ("<title>Home</title>", "<title>New home</title>"),
            ('content="Description"', 'content="New description"'),
            ('href="/one/"', 'href="/two/"'),
        ]
        initial = self.page.read_bytes()
        for old, new in cases:
            with self.subTest(old=old):
                self.page.write_bytes(initial)
                self.run_update()
                self.change(old, new)
                before = self.snapshot()
                with self.assertRaises(ValueError):
                    self.run_update(check=True, today="2027-01-03")
                self.assertEqual(before, self.snapshot())
                self.assertEqual(len(self.run_update(today="2027-01-03")), 1)
                self.assertIn("<lastmod>2027-01-03</lastmod><priority>0.8</priority>", self.xml.read_text())
                self.assertEqual(self.xml.read_bytes(), self.mirror.read_bytes())
                self.assertEqual(self.run_update(today="2027-01-04"), [])

    def test_builder_cannot_overwrite_unchanged_dates_and_mirror_resyncs(self):
        before = self.xml.read_bytes()
        self.xml.write_text(self.xml.read_text().replace("2026-12-01", "2027-01-01"))
        self.mirror.write_text("outdated")
        with self.assertRaises(ValueError):
            self.run_update(check=True)
        self.run_update()
        self.assertEqual(before, self.xml.read_bytes())
        self.assertEqual(before, self.mirror.read_bytes())

    def test_new_and_removed_urls(self):
        p = self.root / "site/new"
        p.mkdir()
        (p / "index.html").write_text("<main>New page</main>")
        entry = "<url><loc>https://petpolicycheck.com/new/</loc></url>"
        self.xml.write_text(self.xml.read_text().replace("</urlset>", entry + "</urlset>"))
        self.assertEqual(self.run_update(), ["https://petpolicycheck.com/new/"])
        self.assertIn("<loc>https://petpolicycheck.com/new/</loc><lastmod>2027-01-01</lastmod>", self.xml.read_text())
        text = self.xml.read_text()
        self.xml.write_text(text.replace(
            "<url><loc>https://petpolicycheck.com/new/</loc><lastmod>2027-01-01</lastmod></url>", ""))
        self.run_update()
        state = json.loads((self.root / sm.STORE).read_text())
        self.assertEqual(list(state), ["https://petpolicycheck.com/"])

    def test_missing_page_or_baseline_fails_without_writes(self):
        self.page.unlink()
        before = self.snapshot()
        with self.assertRaises(ValueError):
            self.run_update()
        self.assertEqual(before, self.snapshot())
        (self.root / sm.STORE).unlink()
        with self.assertRaises(ValueError):
            self.run_update()


if __name__ == "__main__":
    unittest.main()
