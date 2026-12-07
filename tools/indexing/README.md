# Indexing workflow

Indexing goes through the sitemap, not through manual "Request indexing" clicks. The command lives in the box precheck, with the same modes available from this folder.

```bash
# Before publication (link table, SEO, lastmod, sitemap validity, orphans):
python3 /workspace/tools/pcc-precheck/pcc_precheck.py pre \
  --repo /path/to/petpolicycheck \
  --diff origin/main..HEAD \
  --start-server \
  --out /tmp/pcc-pre

# After publication (print Search Console resubmit details, write tomorrow's inspect list,
# optional IndexNow dry-run — never POSTs unless you pass --indexnow-submit):
python3 /workspace/tools/pcc-precheck/pcc_precheck.py post \
  --repo /path/to/petpolicycheck \
  --diff origin/main..HEAD \
  --indexnow \
  --out /tmp/pcc-post

# The next day at the earliest, inspect the touched URLs in Search Console
# (connector: inspect_url, siteUrl=https://petpolicycheck.com/), save the JSON, then:
python3 /workspace/tools/pcc-precheck/pcc_precheck.py followup \
  --repo /path/to/petpolicycheck \
  --results /tmp/inspect.json \
  --out /tmp/pcc-followup

# Urgent-only manual "Request indexing" queue (emergencies: a fixed broken page, a 301, or Desk Pro):
python3 /workspace/tools/pcc-precheck/pcc_precheck.py urgent --repo /path/to/petpolicycheck
```

From this repository you can also run `python3 tools/indexing/workflow.py <mode> …` with the same flags.

## What `pre` does

- Sets an exact `<lastmod>` in `site/sitemap.xml` and `static/sitemap.xml` (they must stay identical) from the git commit date (`git log -1 --format=%cs`) of each touched page. Pass `--no-write` to only print the plan.
- Checks that sitemap URLs are valid: a local HTTP 200 (or a matching file), a self-referencing canonical, and no `noindex`. The IndexNow key file must not appear in the sitemap. Default scope is the whole sitemap (`--sitemap-scope all`). The check fails if any URL in scope is invalid; pre-existing problems are listed loudly.
- Fails if a new (or listed) page has no visible `<a href>` from a page already in the sitemap (a hub or index). Hreflang `<link>` tags, the sitemap itself, and links only between new pages do not count.
- Then runs the existing link-table and SEO checks when there are pages to click.

## What `post` does

The box script cannot call Google Search Console. It prints the exact values for the agent:

- `submit_sitemap` — `siteUrl=https://petpolicycheck.com/` — `feedpath=https://petpolicycheck.com/sitemap.xml`
- Writes `followup-urls.json` for the next-day `inspect_url` pass.
- `--indexnow` prints a dry-run payload for `https://api.indexnow.org/indexnow`. The key file at the site root is public by design. Do not POST unless the owner asked (`--indexnow-submit`).

Do not use the Google Indexing API. It is reserved for job postings and livestreams, and misuse risks sanctions. Do not send routine "Request indexing" batches.

## Urgent queue

`queue.json` is a tiny emergency list, not a daily batch. Manual "Request indexing" in the Search Console UI is only for a fixed broken page, a 301, or Desk Pro, within the daily quota.
