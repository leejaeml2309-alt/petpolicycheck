"""Build /{es,fr,de,it,ja,ko}/pro/index.html from the EN structure (petdesk/make_pro_page.py, Enterprise · Agency only)
and the Translator files /workspace/pcc-texts-20261205/pro-i18n/<lang>/pro.md. Keeps each page's existing <head>
(canonical, hreflang, og:locale, header/footer), swaps title/meta/main/JSON-LD. Prices come from pricing.json in local formats
(FR 249 $ / 2 490 $; ES/DE/IT 249 $ / 2.490 $; JA/KO $249 / $2,490). Does NOT run build.py.   python3 petdesk/make_pro_i18n.py"""
import re, json, html, pathlib, shutil
ROOT = pathlib.Path(__file__).resolve().parents[1]
TXT = pathlib.Path("/workspace/pcc-texts-20261205/pro-i18n")
PRICING = json.loads((ROOT / "petdesk/supabase/functions/petdesk/pricing.json").read_text())["enterprise"]
MO, YR = PRICING["monthly"], PRICING["yearly"]
V = "20261205ko1"
OLD_REV = "fcd547ec5"   # commit that still has the old translated /pro/ pages
NB = "\u00a0"
def fmt(lang, n):
    if lang in ("ja", "ko"): return "${:,}".format(n)
    return "{:,}".format(n).replace(",", NB if lang == "fr" else ".") + NB + "$"
# UI labels with no Translator string yet (not new sentences): the « More details » toggle (the Translator header names it). Listed in the report.
MORE = {"es": "Más detalles", "fr": "Plus de détails", "de": "Mehr Details", "it": "Più dettagli", "ja": "詳細を見る", "ko": "자세히 보기"}
FALLBACK_EN = "Available on request by email."   # pro.ent.fallback: no Translator string yet → EN kept, listed
MAILTO = "mailto:contact@petpolicycheck.com?subject=Enterprise%20%C2%B7%20Agency%20onboarding"
en = (ROOT / "site/pro/index.html").read_text()

def build(lang):
    T = {}
    for line in (TXT / lang / "pro.md").read_text().splitlines():
        m = re.match(r"\s*-\s*(?:\[MORE\]\s*)?`(pro\.[a-z0-9.]+)`\s*—\s*(.+)$", line)
        if m:
            x = re.sub(r"\s*⟨[^⟩]*⟩", "", m.group(2)).strip()
            x = re.sub(r"(?:\$\s?2[,. \u00a0\u202f]?490(?!\d)|(?<![\d,.])2[,. \u00a0\u202f]?490\s?\$)", fmt(lang, YR), x)
            x = re.sub(r"(?:\$\s?249(?!\d)|(?<![\d,.])249\s?\$)", fmt(lang, MO), x)
            T[m.group(1)] = x
    for line in (TXT / lang / "pro-additions.md").read_text().splitlines():
        m = re.match(r"`(pro\.[a-z0-9.]+)`\s*—\s*(.+)$", line)
        if m: T[m.group(1)] = m.group(2).strip()
    assert not [k for k in T if k.startswith(("pro.start", "pro.cta.starter"))], "Starter key present"
    p = ROOT / f"site/{lang}/pro/index.html"
    # template = the page as committed before this build (old head/footer/operator line/nav); re-runnable from git HEAD~ of the old design
    import subprocess; old = subprocess.run(["git", "show", f"{OLD_REV}:site/{lang}/pro/index.html"], cwd=ROOT, capture_output=True, text=True, check=True).stdout
    L = "" if lang == "en" else f"/{lang}"
    t = lambda k: html.escape(T[k], quote=False); a = lambda k: html.escape(T[k], quote=True)
    def more(k): return f'<details class="pe-more"><summary data-i18n-key="pro.more">{MORE[lang]}</summary><p data-i18n-key="{k}">{t(k)}</p></details>'
    li = lambda k: f'<li data-i18n-key="{k}">{t(k)}</li>'
    def ticket(accent, title_k, body, stub="", cls="", tid="", stub_h=None):
        st = f' style="--ticket-accent:{accent}{(";--ticket-stub-h:" + stub_h) if stub_h else ""}"'
        s = (f'<section class="ppc-ticket pe-t {cls}" id="{tid}"{st} aria-labelledby="{tid}-h"><div class="ppc-ticket__main"><div class="ppc-ticket__head">'
             f'<h2 class="ppc-ticket__title" id="{tid}-h" data-i18n-key="{title_k}">{t(title_k)}</h2></div><div class="ppc-ticket__body">{body}</div></div>')
        if stub: s += f'<div class="ppc-ticket__stub">{stub}</div>'
        return s + "</section>"
    bill_label = re.search(r'pph-bill" role="group" aria-label="([^"]*)"', old).group(1)
    trip_href, trip_html = re.search(r'class="pph-trip"><a href="([^"]*)">(.*?)</a>', old).groups()
    trip_txt = T["pro.trippass.line"]
    # typographic space between the price and the name (JA: $14.99のA-to-Z → $14.99の A-to-Z; KO already has a space)
    trip_txt = re.sub(r"(\$\d+(?:\.\d+)?)(の)(?=\S)", r"\1\2 ", trip_txt)
    trip_txt = re.sub(r"(\$\d+(?:\.\d+)?)(?=[A-Za-z])", r"\1 ", trip_txt)
    hero = (f'<section class="pe-hero"><h1 data-i18n-key="pro.h1">{t("pro.h1")}</h1><p class="pe-lede" data-i18n-key="pro.lede">{t("pro.lede")}</p>'
            f'<p class="pe-qa" data-i18n-key="pro.hero.benefit">{t("pro.hero.benefit")}</p><p class="pe-sub" data-i18n-key="pro.hero.sub">{t("pro.hero.sub")}</p>'
            f'<div class="pe-ctas"><a class="pe-btn pri pe-ent-buy" href="{MAILTO}" data-i18n-key="pro.cta.enterprise">{t("pro.cta.enterprise")}</a>'
            f'<a class="pe-btn ghost" href="{L}/pro/desk/" data-i18n-key="pro.cta.desk">{t("pro.cta.desk")}</a></div></section>')
    demo = ticket("#7d9c74", "pro.demo.title",
        f'<figure class="pe-demo"><img src="/assets/img/pro/sample-client-file-us-fr.webp?v={V}" width="1100" height="894" loading="eager" decoding="async" alt="{a("pro.demo.caption")}">'
        f'<figcaption data-i18n-key="pro.demo.caption">{t("pro.demo.caption")}</figcaption></figure>', cls="pe-demo-t", tid="demo")
    bill = (f'<div class="pe-bill" role="group" aria-label="{html.escape(bill_label)}"><button type="button" data-bill="mo" aria-pressed="true" data-i18n-key="pro.ent.bill.toggle.month">{t("pro.ent.bill.toggle.month")}</button>'
            f'<button type="button" data-bill="yr" aria-pressed="false" data-i18n-key="pro.ent.bill.toggle.year">{t("pro.ent.bill.toggle.year")}</button></div>')
    ent_body = (f'<p class="pe-price"><span class="pe-amt" data-mo="{a("pro.ent.bill.month")}" data-yr="{a("pro.ent.bill.year")}">{t("pro.ent.bill.month")}</span>'
        f' <span class="pe-chip gold pe-save" hidden data-i18n-key="pro.ent.save">{t("pro.ent.save")}</span></p>'
        f'<ul class="pe-facts">{li("pro.ent.seats")}{li("pro.ent.files")}{li("pro.ent.pdf")}{li("pro.ent.route")}{li("pro.ent.check")}{li("pro.ent.fares")}{li("pro.ent.langs")}</ul>'
        + more("pro.ent.fares.more") + f'<p class="pe-access" data-i18n-key="pro.ent.access">{t("pro.ent.access")}</p>' + more("pro.ent.more"))
    ent_stub = (f'<div class="pe-stub"><a class="ppc-ticket__cta pe-ent-buy" href="{MAILTO}" data-i18n-key="pro.cta.enterprise">{t("pro.cta.enterprise")}</a>'
        f'<p class="pe-ent-mail" data-i18n-key="pro.ent.fallback">{FALLBACK_EN}</p></div>')
    trip = (f'<section class="ppc-ticket pe-t pe-trip" id="trip-pass" style="--ticket-accent:#f5ecd6" aria-label="A-to-Z Trip Pass"><div class="ppc-ticket__main"><div class="ppc-ticket__body">'
            f'<p class="pe-trip-line"><a href="{trip_href}" data-i18n-key="pro.trippass.line">{html.escape(trip_txt)}</a></p></div></div></section>')
    offers = (f'<section class="pe-offers" id="plans" aria-label="Enterprise · Agency">{bill}<div class="pe-grid pe-grid-one">'
        + ticket("#8b9ce2", "pro.ent.title", ent_body, ent_stub, cls="pe-offer pe-ent", tid="enterprise", stub_h="132px") + "</div>" + trip + "</section>")
    soon = ticket("#f5ecd6", "pro.soon.title", f'<p class="pe-lead" data-i18n-key="pro.soon.lead">{t("pro.soon.lead")}</p><ul class="pe-soon">'
        + "".join(f'<li><span data-i18n-key="{k}">{t(k)}</span> <em class="pe-chip sand" data-i18n-key="pro.soon.title">{html.escape(T["pro.soon.title"])}</em></li>' for k in ["pro.soon.link", "pro.soon.widget", "pro.soon.forms"]) + "</ul>", tid="soon")
    faq_items, ld = "", []
    for i in range(1, 6):
        q, an, m = f"pro.faq.{i}.q", f"pro.faq.{i}.a", f"pro.faq.{i}.more"
        faq_items += f'<details class="pe-q"><summary data-i18n-key="{q}">{t(q)}</summary><p data-i18n-key="{an}">{t(an)}</p>' + (more(m) if m in T else "") + "</details>"
        ld.append({"@type": "Question", "name": T[q], "acceptedAnswer": {"@type": "Answer", "text": T[an] + ((" " + T[m]) if m in T else "")}})
    faq = ticket("#d9b765", "pro.faq.title", faq_items, tid="faq")
    legal = f'<p class="pe-legal" data-i18n-key="pro.legal">{t("pro.legal")}</p>'
    i0 = old.index('<main class="wrap" id="main">'); old_main = old[i0:old.index("</main>") + 7]
    op = re.search(r'<p class="pph-op">.*?</p>', old_main).group(0); free = re.search(r'<nav class="pph-free".*?</nav>', old_main).group(0)
    main = f'<main class="wrap pe" id="main">\n{hero}\n{demo}\n{offers}\n{soon}\n{faq}\n{legal}\n{op}\n{free}\n<script src="/assets/js/pcc-pro.js?v={V}" defer></script>\n</main>'
    s = old.replace(old_main, main)
    title = T["pro.title"] + " | PetPolicyCheck"
    s = re.sub(r"<title>.*?</title>", lambda m: f"<title>{html.escape(title)}</title>", s)
    s = re.sub(r'(<meta (?:name="description"|name="twitter:description"|property="og:description") content=")[^"]*', lambda m: m.group(1) + a("pro.meta"), s)
    s = re.sub(r'<meta content="[^"]*" (name="description"|name="twitter:description"|property="og:description")', lambda m: f'<meta content="{a("pro.meta")}" {m.group(1)}', s)
    s = re.sub(r'<meta content="[^"]*" (property="og:title"|name="twitter:title")', lambda m: f'<meta content="{html.escape(title, quote=True)}" {m.group(1)}', s)
    s = re.sub(r'<script type="application/ld\+json">\{"@context": "https://schema.org", "@type": "FAQPage".*?</script>',
               lambda m: '<script type="application/ld+json">' + json.dumps({"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": ld}, ensure_ascii=False) + "</script>", s, flags=re.S)
    if "pcc-pro.css" not in s:
        s = s.replace('<link rel="stylesheet" href="/assets/css/pcc-top-answer.css', '<link rel="stylesheet" href="/assets/css/ppc-ticket.css?v=20261128tk8">\n<link rel="stylesheet" href="/assets/css/pcc-top-answer.css', 1)
        s = s.replace('<link rel="stylesheet" href="/assets/css/pcc-pro-hotels.css', f'<link rel="stylesheet" href="/assets/css/pcc-pro.css?v={V}">\n<link rel="stylesheet" href="/assets/css/pcc-pro-hotels.css', 1)
        s = re.sub(r'(<script src="/assets/js/ppc-metro\.js[^>]*></script>)', r'\1<script src="/assets/js/ppc-ticket-frames.js?v=20261202es1" defer></script>', s, count=1)
    p.write_text(s); (ROOT / f"static/{lang}/pro/index.html").write_text(s)
    return T
for lang in MORE: T = build(lang); print(lang, len(T), "keys")
