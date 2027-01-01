# PETPOLICYCHECK SITE RULES

## Scope

Rules take effect on 2026-12-07 and are not retroactive for untouched pages. Any page you create or modify must comply in full: if you change one section of an existing page, harmonize the entire page to these rules in the same PR. Never restyle pages you are not otherwise changing unless the owner asks. Micro-fixes do not trigger page harmonization: a typo fix, a broken-link fix, or a product replacement changes only that item and leaves the rest of the page as is.

Mandatory for every change. Read this before editing the site.

## Colors and frames

1. Use the same midnight-navy page background everywhere. Navy is only the background, and it shows only between cards. Never put navy cards on navy.
2. Each page uses its metro-line color, and that color stays clearly visible: section title bars, borders, chips, badges, and icons.
3. Each rubric gets its own vivid, saturated fill, different from the one next to it, plus 2–3 harmonious complementary accents that alternate for rhythm. Do not create a rainbow effect.
4. When the line color is close to navy (for example pale L2), the complementary accents must contrast clearly with it.
5. Every rubric and sub-rubric is a ticket-shaped card in the PetPolicyCheck house style. Ticket frames are for PetPolicyCheck only. Pawpartout keeps its own style and is never restyled.
6. On the homepage, the Military boarding gate is military khaki and the Civil gate is dark red. Each homepage quick question uses the color of the line that answers it.

## Text and structure

7. Center the text and keep it short: about two visible lines per paragraph at most. Put details in collapsible sections. Do not leave long text blocks on the page.
8. Structure content in sub-rubrics, and lead with the short answer.
9. State only facts from official sources. Never invent a rule, fee, or limit. If a fact is unverified, say to check with the airline or the authority. Adapt translations for each country.

## Header and navigation

10. Keep the metro header on one line: the current rubric’s stations, plus a Home station that returns to the metro map.
11. The header includes the Pawpartout rosace icon, linking to https://pawpartout.com/.
12. Keep a sticky translation button that stays visible while scrolling and links to the real translated pages.
13. Do not duplicate links. The footer never repeats the header.
14. On the airline index map, space gates evenly, one after another along each pier, as on the F · More USA pier. No label may overlap another label, a pier label, or a neighbouring pier.

## Before and after publishing

15. Work only on a branch and a pull request. Never push or merge to `main` without the owner’s explicit OK after he has seen desktop and mobile (390px) screenshots.
16. Before asking for that OK, provide a link table: every link and button on the touched pages, in every language, with its actual destination.
17. Run an SEO precheck: no duplicate pages or URLs, correct canonicals, 301 redirects from replaced pages, a sitemap that lists only valid URLs, and previews and tests set to noindex.
18. After publishing, update the sitemap and resubmit it in Google Search Console. Translate any new information into all site languages (ES, FR, KO, DE, IT, JA) at the same time.
19. Do not use paid tools or services.

## Indexing after publication

20. Indexing goes through the sitemap, not through clicks. Before each publication, run `pcc_precheck.py pre` (link table, SEO, an exact `<lastmod>` taken from the git commit date of each touched page, sitemap validity, and internal-link orphans). After publication, run `pcc_precheck.py post`, then resubmit the sitemap in Google Search Console.
21. The sitemap must list only valid final URLs: HTTP 200, a self-referencing canonical, and no `noindex`. Fail the check if any sitemap URL breaks those rules. Do not list key files, previews, or test pages. The box script prints the exact Search Console property and sitemap URL; it cannot submit. The agent resubmits with the connector: `submit_sitemap` on `siteUrl=https://petpolicycheck.com/` and `feedpath=https://petpolicycheck.com/sitemap.xml`. The next day at the earliest, run `pcc_precheck.py followup` and inspect the touched URLs with `inspect_url`.
22. Do not use the Google Indexing API. It is reserved for job postings and livestreams, and misusing it risks sanctions. Do not send routine “Request indexing” batches. A manual “Request indexing” in the Search Console UI is an emergency only: a fixed broken page, a 301, or Desk Pro, and only within the daily quota. Track those rare URLs in `tools/indexing/queue.json`.
23. Every new page must have at least one visible internal link from a page that is already in the sitemap (a hub or index). The `pre` check fails on orphans.
24. IndexNow (Bing and others) is optional and dry-run by default (`post --indexnow`). Do not POST the payload unless the owner asked.

## Repeated remarks

25. When one of the owner’s remarks comes up twice, add it to this file in the same delivery and flag it in the report.
26. Visible leads and short intros must stay within about two lines at a 390 px viewport. Put the rest in a `<details>` block. Do not leave a long first paragraph on the page. (Owner remark, twice, on `/pro/desk/`.)
27. A sticky language switcher or a form `<select>` must not cover, clip, or truncate fields or labels at 390 px. Both must stay fully readable and usable. (Owner remark, twice, on `/pro/desk/`: language-bar overlap and a cut-off client-file select.)

## Global figures

28. Global figures (number of airlines, countries, and the like) are never typed by hand in copy. They come from the source data through `tools/sync_figures.py`, which rewrites only the number in the HTML and JS strings in every language (a correct static number stays in the page for SEO and no-JS) and mirrors it to `static/`. Each tool states its own count (airline pages published, comparator rows, under-seat fit rows, Desk alert rows); never write one tool's total for another. When an airline, country, or comparator row is added or removed, run `python3 tools/sync_figures.py`, then `python3 scripts/build_search_index.py`. Before every publication run `python3 tools/sync_figures.py --check`: it exits 1 on any drift, and the PR is not ready until it exits 0.

## Forms

29. No form field may show dark text on a dark fill. Every form is checked for a contrast of at least 4.5:1 (WCAG AA): typed text, placeholder, `<select>` options, radio and checkbox labels, and the browser autofill state. Fields on navy use white or cream text; the focus ring must stay visible against the card around the field. (Client remark, Timothy/Transcon, 08/12/2026, on the Pet Desk client file generator.)
30. A form field on a navy fill takes white (or cream) text, placeholder included, at 4.5:1 or more. Never rely on a text colour inherited from the card around the field: set the field text colour explicitly. (Client remark, Timothy/Transcon, 08/12/2026.)

## Auto-index rule (owner, 15/12/2026)

31. Every new airport page (`site/airport/XXX/`) must appear automatically in every generator that lists airports (the `/planner/` trip generator and any other tool), through one source of truth generated from the pages actually published in `site/` by the standalone script `python3 tools/gen_indexes.py` (never `build.py`, never a hand-typed list). The same applies to countries (`site/countries/<slug>.html`, map pages excluded) and airlines (`site/airlines/<slug>.html`). The script writes `site/assets/data/pcc-airports.json`, `pcc-countries.json` and `pcc-airlines.json` and mirrors them to `static/`. For airports, the script reads `site/airport/XXX/meta.json` (`iata`, `city`, `name`, `country` ISO) first when it is present, and falls back to the `/airport/` hub cards otherwise, so a new airport is indexed even before its hub card exists. Each entry carries `page` (English URL) and `pages` (per language): the URL only when the HTML page exists in `site/` and is not `noindex`, otherwise `null`. A tool shows a link to an airline, country or airport page only when that field is non-null, and still shows the entry data (verified or "not verified") without a link otherwise. When a page is published, rerunning the script re-enables the link.
32. The same script adds every `/airport/XXX/` page (every language that exists, and not `noindex`) to `sitemap.xml` when it is missing, with `<lastmod>` = the day it is added, without changing any other sitemap entry. Run `python3 tools/gen_indexes.py` after adding or removing an airport, country or airline page.
33. QA before publication: `python3 tools/gen_indexes.py --check` must exit 0. It fails if an index is stale, if a published airport, country or airline page is missing from its index, if an index or the planner points to a page that does not exist or is `noindex`, if an airport page is missing from `sitemap.xml` (site/ or static/), if the sitemap lists a `noindex` URL or a duplicate, or if the planner does not read the generated airport and country indexes. QA checks that each `/airport/` page is present in each generator.

## Planner departures and airline lists (owner, 15/12/2026 10:43, replaces the departure part of rules 31 and 33)

34. The `/planner/` trip generator and the other generators are never tied to the `/airport/` pages. Planner departures come from the airport list of our country maps (`site/assets/js/usa-airports.js` and `site/assets/js/*-map-geo.js`: IATA, city, country), written to `pcc-airports.json` by `python3 tools/gen_indexes.py`. The planner never links to an `/airport/` page. New `/airport/` pages are only added to the sitemap automatically (rule 32). The `page` field is used only for airline and country links, and only when the page exists. QA replaces "each `/airport/` page is present in each generator" with "each airport of the country maps is present in the planner departure list" (`gen_indexes.py --check`).
35. Planner airline list = departure × destination. Group 1 "direct" only for airlines confirmed for that exact pair in the PCC Manager lot 5 files (`python3 tools/gen_direct_routes.py` merges every `direct-routes*.json`). Group 2, separate, labelled "Liaison depuis votre aéroport non confirmée : vol direct ou correspondance, à vérifier" (6 languages): the other airlines serving the country. They never carry "direct".
36. Shared filters `site/assets/js/pcc-airline-filter.js` (planner now, Pet Desk later): only airlines that accept pets in the cabin and/or hold or cargo; cabin mode hides airlines refusing the cabin on that route (country ban, American cabin only in the Americas); hold mode hides airlines refusing hold and cargo; overweight pets stay visible with the reason and a tip; unverified acceptance goes to one collapsed "to check" row. Business / First: top = verified + accepted only; verified refusals excluded; not_published / non vérifié in the collapsed row. Never "accepted" by default.
37. The ticket estimate follows `?class=` (Economy, Business, First). If no fare or estimate exists for that class, show "tarif non disponible pour cette classe" (6 languages), never the Economy price. The pet fee follows the zone or route, not the class.

38. Pre-merge & Monday planner price probe (owner, 01/01/2027): before merging any planner change and in the Monday check, run `python3 tools/planner_price_probe.py --quick --base <url> --out /tmp/pcc-probe-quick` (20 routes × 1 date, fixed seed). Targets: ≥95% of eligible searches with at least 1 real price, first price <5 s for ≥90%.

39. Planner coherence check (Marc, 01/01/2027 16:36): the planner is round-trip everywhere (round-trip ticket + pet fee for both ways + real formalities once + vet estimate only when really required); never mix one-way and round-trip. Before merging any planner change and in the Monday check, `python3 tools/planner_price_probe.py --quick --base <url> --out <dir>` also runs the reference-route coherence check (`--coherence` runs it alone; desktop, tablet, mobile). Reference routes: AUS–ORD, JFK–LAX (US domestic), PUS–GMP (KR domestic), ATL–HNL (Hawaii), HAM–CDG, FCO–CDG (intra-EU), SFO–MNL, ICN–CDG (intercontinental). It fails (exit 2) if: a card is « Unconfirmed route » without a real price; a one-way fare feeds a card; an international vet/export estimate appears on domestic/intra-EU; official formalities appear on a zero-formality pair; a global pet-fee range is used on short-haul; a 1-stop card ranks above a priced direct; text overflows its frame in the Cabin / hold column (scrollWidth > clientWidth). It also fails if every fee component is known (a vet estimate that is not required counts as known) but the total still says « + unverified fees ». The Cabin / hold column uses simple rectangular frames (radius 4px), never round pills.
