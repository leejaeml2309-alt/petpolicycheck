"""Build the EN /pro/ page (PetPolicyCheck Pro: Enterprise · Agency only — no Starter since 5/12 11:10) from the Éditeur copy
/workspace/pcc-texts-20261205/pro.md. Rewrites only <main>, <title>, meta/og/twitter and the FAQ JSON-LD of
site/pro/index.html, then copies it to static/pro/index.html. Does NOT run build.py.
   python3 petdesk/make_pro_page.py"""
import re, json, html, pathlib, shutil
ROOT = pathlib.Path(__file__).resolve().parents[1]
SRC = pathlib.Path("/workspace/pcc-texts-20261205/pro.md")
V = "20261205one1"
PRICING = json.loads((ROOT / "petdesk/supabase/functions/petdesk/pricing.json").read_text())
def usd(n): return "${:,}".format(n)
# The Éditeur copy is written with these figures; they are swapped for pricing.json (single source).
COPY_PRICES = {"enterprise": (249, 2490)}   # single plan (Marc 5/12 11:10: no Starter)
def reprice(txt):
    for plan, (mo, yr) in COPY_PRICES.items():
        txt = re.sub(r"(?<![\d,])" + re.escape(usd(yr)) + r"(?![\d,])", "\x00" + plan + "yr\x00", txt)
        txt = re.sub(r"(?<![\d,])" + re.escape(usd(mo)) + r"(?![\d,])", "\x00" + plan + "mo\x00", txt)
    for plan in COPY_PRICES:
        txt = txt.replace("\x00" + plan + "mo\x00", usd(PRICING[plan]["monthly"])).replace("\x00" + plan + "yr\x00", usd(PRICING[plan]["yearly"]))
    return txt
T = {}
for line in SRC.read_text().splitlines():
    m = re.match(r"\s*-\s*(?:\[MORE\]\s*)?`(pro\.[a-z0-9.]+)`\s*—\s*(.+)$", line)
    if m: T[m.group(1)] = reprice(re.sub(r"\s*⟨[^⟩]*⟩", "", m.group(2)).strip())
def t(k): return html.escape(T[k], quote=False)
def a(k): return html.escape(T[k], quote=True)
MAILTO = "mailto:contact@petpolicycheck.com?subject=Enterprise%20%C2%B7%20Agency%20onboarding"
MORE = "More details"          # new label → i18n-todo (pro.more)
SOON_CHIP = T["pro.soon.title"]

def more(k):
    return f'<details class="pe-more"><summary data-i18n-key="pro.more">{MORE}</summary><p data-i18n-key="{k}">{t(k)}</p></details>'
def li(k, cls=""):
    return f'<li{(" class=" + chr(34) + cls + chr(34)) if cls else ""} data-i18n-key="{k}">{t(k)}</li>'
def ticket(accent, title_k, body, stub="", cls="", tid="", stub_h=None, h="h2"):
    st = f' style="--ticket-accent:{accent}{(";--ticket-stub-h:" + stub_h) if stub_h else ""}"'
    idattr = f' id="{tid}"' if tid else ""
    s = (f'<section class="ppc-ticket pe-t {cls}"{idattr}{st} aria-labelledby="{tid or title_k}-h">'
         f'<div class="ppc-ticket__main"><div class="ppc-ticket__head"><{h} class="ppc-ticket__title" id="{tid or title_k}-h" data-i18n-key="{title_k}">{t(title_k)}</{h}></div>'
         f'<div class="ppc-ticket__body">{body}</div></div>')
    if stub: s += f'<div class="ppc-ticket__stub">{stub}</div>'
    return s + "</section>"

hero = (f'<section class="pe-hero">'
        f'<h1 data-i18n-key="pro.h1">{t("pro.h1")}</h1>'
        f'<p class="pe-lede" data-i18n-key="pro.lede">{t("pro.lede")}</p>'
        f'<p class="pe-qa" data-i18n-key="pro.hero.benefit">{t("pro.hero.benefit")}</p>'
        f'<p class="pe-sub" data-i18n-key="pro.hero.sub">{t("pro.hero.sub")}</p>'
        f'<div class="pe-ctas">'
        f'<a class="pe-btn pri pe-ent-buy" href="{MAILTO}" data-i18n-key="pro.cta.enterprise">{t("pro.cta.enterprise")}</a>'
        f'<a class="pe-btn ghost" href="/pro/desk/" data-i18n-key="pro.cta.desk">{t("pro.cta.desk")}</a>'
        f'</div></section>')

demo = ticket("#7d9c74", "pro.demo.title",
    f'<figure class="pe-demo"><img src="/assets/img/pro/sample-client-file-us-fr.webp?v={V}" width="1100" height="894" loading="eager" decoding="async" '
    f'alt="Sample client file generated in Pet Desk: US to France with a dog, dated checklist, airline fee and official sources, English and Spanish">'
    f'<figcaption data-i18n-key="pro.demo.caption">{t("pro.demo.caption")}</figcaption></figure>', cls="pe-demo-t", tid="demo")

bill = (f'<div class="pe-bill" role="group" aria-label="Billing period">'
        f'<button type="button" data-bill="mo" aria-pressed="true" data-i18n-key="pro.ent.bill.toggle.month">{t("pro.ent.bill.toggle.month")}</button>'
        f'<button type="button" data-bill="yr" aria-pressed="false" data-i18n-key="pro.ent.bill.toggle.year">{t("pro.ent.bill.toggle.year")}</button></div>')

ent_body = (f'<p class="pe-price"><span class="pe-amt" data-mo="{a("pro.ent.bill.month")}" data-yr="{a("pro.ent.bill.year")}">{t("pro.ent.bill.month")}</span>'
    f' <span class="pe-chip gold pe-save" hidden data-i18n-key="pro.ent.save">{t("pro.ent.save")}</span></p>'
    f'<ul class="pe-facts">{li("pro.ent.seats")}{li("pro.ent.files")}{li("pro.ent.pdf")}{li("pro.ent.route")}{li("pro.ent.check")}{li("pro.ent.fares")}{li("pro.ent.langs")}</ul>'
    + more("pro.ent.fares.more")
    + f'<p class="pe-access" data-i18n-key="pro.ent.access">{t("pro.ent.access")}</p>'
    + more("pro.ent.more"))
ent_stub = (f'<div class="pe-stub"><a class="ppc-ticket__cta pe-ent-buy" href="{MAILTO}" data-i18n-key="pro.cta.enterprise">{t("pro.cta.enterprise")}</a>'
    f'<p class="pe-ent-mail" data-i18n-key="pro.ent.fallback">Available on request by email.</p></div>')
# A-to-Z Trip Pass (existing product page /trip-passes/); price read from that page, not hard-coded.
_tp = (ROOT / "site/trip-passes/index.html").read_text()
TP_PRICE = re.search(r'"price":\s*"?([\d.]+)', _tp) or re.search(r"\(\$([\d.]+)\)", _tp)
TP_PRICE = TP_PRICE.group(1)
T.setdefault("pro.trippass.line", f"Just one trip? Get a ${TP_PRICE} A-to-Z Trip Pass")   # new EN string → Translator
trippass = (f'<section class="ppc-ticket pe-t pe-trip" id="trip-pass" style="--ticket-accent:#f5ecd6" aria-label="A-to-Z Trip Pass">'
    f'<div class="ppc-ticket__main"><div class="ppc-ticket__body"><p class="pe-trip-line"><a href="/trip-passes/" data-i18n-key="pro.trippass.line">{t("pro.trippass.line")}</a></p></div></div></section>')
offers = (f'<section class="pe-offers" id="plans" aria-label="Enterprise · Agency">{bill}<div class="pe-grid pe-grid-one">'
    + ticket("#8b9ce2", "pro.ent.title", ent_body, ent_stub, cls="pe-offer pe-ent", tid="enterprise", stub_h="132px", h="h2")
    + "</div>" + trippass + "</section>")

soon = ticket("#f5ecd6", "pro.soon.title",
    f'<p class="pe-lead" data-i18n-key="pro.soon.lead">{t("pro.soon.lead")}</p><ul class="pe-soon">'
    + "".join(f'<li><span data-i18n-key="{k}">{t(k)}</span> <em class="pe-chip sand" data-i18n-key="pro.soon.title">{html.escape(SOON_CHIP)}</em></li>' for k in ["pro.soon.link", "pro.soon.widget", "pro.soon.forms"])
    + "</ul>", tid="soon")

faq_items = ""
ld = []
for i in range(1, 6):
    q, an = f"pro.faq.{i}.q", f"pro.faq.{i}.a"
    m = f"pro.faq.{i}.more"
    body = f'<p data-i18n-key="{an}">{t(an)}</p>' + (more(m) if m in T else "")
    faq_items += f'<details class="pe-q"><summary data-i18n-key="{q}">{t(q)}</summary>{body}</details>'
    ld.append({"@type": "Question", "name": T[q], "acceptedAnswer": {"@type": "Answer", "text": T[an] + ((" " + T[m]) if m in T else "")}})
faq = ticket("#d9b765", "pro.faq.title", faq_items, tid="faq")
legal = f'<p class="pe-legal" data-i18n-key="pro.legal">{t("pro.legal")}</p>'

p = ROOT / "site/pro/index.html"; s = p.read_text()
i0 = s.index('<main class="wrap pe" id="main">') if '<main class="wrap pe" id="main">' in s else s.index('<main class="wrap" id="main">')
old_main = s[i0:s.index("</main>") + len("</main>")]
op = re.search(r'<p class="pph-op">.*?</p>', old_main).group(0)
free = re.search(r'<nav class="pph-free".*?</nav>', old_main).group(0)
script = f'<script src="/assets/js/pcc-pro.js?v={V}" defer></script>'
main = (f'<main class="wrap pe" id="main">\n{hero}\n{demo}\n{offers}\n{soon}\n{faq}\n{legal}\n{op}\n{free}\n{script}\n</main>')
s = s.replace(old_main, main)
title = T["pro.title"] + " | PetPolicyCheck"
s = re.sub(r"<title>.*?</title>", f"<title>{html.escape(title)}</title>", s)
for pat in [r'(<meta name="description" content=")[^"]*', r'(<meta property="og:description" content=")[^"]*', r'(<meta name="twitter:description" content=")[^"]*']:
    s = re.sub(pat, lambda m: m.group(1) + a("pro.meta"), s)
for pat in [r'(<meta property="og:title" content=")[^"]*', r'(<meta name="twitter:title" content=")[^"]*']:
    s = re.sub(pat, lambda m: m.group(1) + html.escape(title, quote=True), s)
s = re.sub(r'<script type="application/ld\+json">\{"@context": "https://schema.org", "@type": "FAQPage".*?</script>',
           lambda m: '<script type="application/ld+json">' + json.dumps({"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": ld}, ensure_ascii=False) + "</script>", s, flags=re.S)
if "pcc-pro.css" not in s:
    s = s.replace('<link rel="stylesheet" href="/assets/css/pcc-pro-hotels.css', f'<link rel="stylesheet" href="/assets/css/pcc-pro.css?v={V}">\n<link rel="stylesheet" href="/assets/css/pcc-pro-hotels.css')
p.write_text(s); shutil.copyfile(p, ROOT / "static/pro/index.html")
# pcc-pro.js constants from pricing.json
js = ROOT / "site/assets/js/pcc-pro.js"; j = js.read_text()
j = re.sub(r"var ENTERPRISE_GUMROAD_URL='[^']*';", "var ENTERPRISE_GUMROAD_URL='" + PRICING["enterprise"]["gumroad_url"] + "';", j)
js.write_text(j); shutil.copyfile(js, ROOT / "static/assets/js/pcc-pro.js")
# Desk status line (EN; other Desk languages fall back to EN for Pro strings) from pricing.json
for d in ("site", "static"):
    f = ROOT / d / "assets/js/petdesk-i18n.js"; x = f.read_text()
    x = re.sub(r'st_pro_mo:"[^"]*"', 'st_pro_mo:"Enterprise · Agency, ' + usd(PRICING["enterprise"]["monthly"]) + '/month, billed through Gumroad."', x)
    x = re.sub(r'st_pro_yr:"[^"]*"', 'st_pro_yr:"Enterprise · Agency, ' + usd(PRICING["enterprise"]["yearly"]) + '/year, billed through Gumroad."', x)
    f.write_text(x)
# refund-policy (EN) price table from pricing.json
rp = ROOT / "site/refund-policy.html"; r = rp.read_text()
for name, plan in (("Enterprise · Agency", "enterprise"),):
    r = re.sub(r"(<tr><td>" + re.escape(name) + r"</td><td>)\$[\d,]+( per month</td><td>)\$[\d,]+( per year)",
               lambda m: m.group(1) + usd(PRICING[plan]["monthly"]) + m.group(2) + usd(PRICING[plan]["yearly"]) + m.group(3), r)
rp.write_text(r); shutil.copyfile(rp, ROOT / "static/refund-policy.html")
print("ok", len(T), "strings")
