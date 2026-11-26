"""Generate the public Pet Desk Pro passport verification page /verify/ (EN) into site/ and static/.
Same header/footer as /pro/. Run: python3 petdesk/make_verify_page.py
GA: same property (G-K45B2WNXMC), but page_location is sent WITHOUT the ?v= code, so the passport id never reaches analytics."""
import re, sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import importlib.util
spec = importlib.util.spec_from_file_location("mdp", pathlib.Path(__file__).resolve().parent / "make_desk_pages.py")
src = (pathlib.Path(__file__).resolve().parent / "make_desk_pages.py").read_text()
# reuse helpers without running the desk generation loop
ns = {"__file__": str(pathlib.Path(__file__).resolve().parent / "make_desk_pages.py")}; exec(src.split("\nfor lang, pre in LANGS.items():")[0], ns)
R, parts, same_assets, HEAD, V = ns["R"], ns["parts"], ns["same_assets"], ns["HEAD"], ns["V"]

ga, hdr, ftr, skip = parts("en")
ga2 = ga.replace("gtag('config','G-K45B2WNXMC');", "gtag('config','G-K45B2WNXMC',{page_location:location.origin+location.pathname});")
assert ga2 != ga, "GA snippet changed shape"
hdr = hdr.replace(' aria-current="page"', "")
body = """<main class="wrap pd vf" id="main">
<section class="pro-sign theme-b2b pd-hero" aria-labelledby="vf-h1">
  <div class="pro-eye"><span>Paw Passport · Pet Desk Pro</span></div>
  <h1 id="vf-h1">Pet Travel Passport verification</h1>
</section>
<section class="pd-card vf-card" aria-live="polite">
  <p id="vf-wait" class="pd-lead">Checking this passport…</p>
  <div id="vf-ok" hidden>
    <p class="vf-head">This passport was issued with Pet Desk Pro <span id="vf-status" class="vf-status"></span></p>
    <dl class="vf-list">
      <div><dt>Pet name</dt><dd id="vf-pet"></dd></div>
      <div><dt>Species</dt><dd id="vf-species"></dd></div>
      <div><dt>Corridor</dt><dd id="vf-corridor"></dd></div>
      <div><dt>Date of issue</dt><dd id="vf-date"></dd></div>
      <div><dt>Issuing agency</dt><dd id="vf-agency"></dd></div>
    </dl>
  </div>
  <div id="vf-missing" hidden><p class="vf-head">We couldn't find this passport.</p><p class="pd-lead">Check that the whole QR code was scanned, or ask the agency that issued the passport.</p></div>
  <div id="vf-bad" hidden><p class="vf-head">This verification link is not valid.</p><p class="pd-lead">Scan the QR code printed on the passport again.</p></div>
  <div id="vf-error" hidden><p class="vf-head">We couldn't check this passport right now.</p><p class="pd-lead">Please try again in a minute.</p></div>
</section>
<section class="pd-card">
  <h2 class="pd-h2">What this page shows</h2>
  <p class="pd-lead">This page only confirms that an agency using Pet Desk Pro issued this Pet Travel Passport, and whether the agency still lists it as valid. It shows six items only: the pet's name, the species, the travel corridor, the date of issue, the issuing agency and the status. It does not show the owner's details, travel dates, flights or health records.</p>
  <p class="fine">A Pet Travel Passport is a travel-preparation document. It is not a health certificate, an airline booking, an import permit or an official entry document. Always confirm the requirements with the airline and the destination's official authority.</p>
  <p class="fine"><a href="/privacy.html">Privacy</a> · <a href="/pro/">About Pet Desk</a></p>
</section>
</main>"""
html = f"""<!doctype html>
<html lang="en" data-ppc-locale="en" data-section="b2b" class="theme-b2b pro-pal">
<head>
<meta charset="utf-8">
{ga2}
{HEAD.format(title='Pet Travel Passport verification | PetPolicyCheck', v=V)}
<meta name="referrer" content="no-referrer">
</head>
<body class="v-c pd-body"><a class="skip" href="#main">{skip}</a>
{hdr}
{body}
{ftr}
<script src="/assets/js/petdesk-verify.js?v={V}" defer></script>
<script src="/assets/site-search.js?v=20261124ja1" defer></script>
<script src="/assets/ppc-header.js?v=20261110footerk9" defer></script>
</body>
</html>
"""
html = same_assets(html, "en")
for root in ("site", "static"):
    d = R / root / "verify"; d.mkdir(parents=True, exist_ok=True); (d / "index.html").write_text(html)
print("ok")
