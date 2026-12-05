"""Generate ONE real sample client file for the /pro/ demo (Enterprise · Agency, local preview :8766, Gumroad mocked).
Route = the validated Starter live-test file: US -> France, dog, EN + ES. Test agency, demo logo, no personal data.
External requests blocked. Output: /workspace/pcc-pro-shots/sample/ (PDF + PNGs) and site/assets/img/pro/ (demo image)."""
import re, sys, pathlib
from playwright.sync_api import sync_playwright
B = "http://127.0.0.1:8766"; OUT = pathlib.Path("/workspace/pcc-pro-shots/sample"); OUT.mkdir(parents=True, exist_ok=True)
ROOT = pathlib.Path(__file__).resolve().parents[2]
LOGO = ROOT / "petdesk/tests/fixtures/test-agency-logo.png"
KEY = "PROYEAR0-AAAA1111-BBBB2222-DDDD0002"   # mocked Enterprise yearly license (pro_fixtures.ts)
ext = []
def route(r):
    u = r.request.url
    if u.startswith(B): return r.continue_()
    ext.append(u); return r.fulfill(status=204, body="")
with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(viewport={"width": 1280, "height": 900}, device_scale_factor=2); c.route(re.compile(".*"), route)
    c.add_init_script("try{localStorage.setItem('ppc-cookie-ok','1');localStorage.setItem('ppc_qa','1')}catch(e){}")
    pg = c.new_page(); pg.goto(B + "/pro/desk/"); pg.fill("#pd-key", KEY); pg.click("#pd-open"); pg.wait_for_selector("#pd-app:not([hidden])", timeout=15000)
    pg.fill("#pd-agency", "Test Agency"); pg.click("#pd-save-agency"); pg.wait_for_selector("#pd-profile-msg:not([hidden])")
    pg.set_input_files("#pd-logo-file", str(LOGO)); pg.wait_for_selector("#pd-logo-img:not([hidden])", timeout=10000)
    pg.wait_for_function("document.querySelector('#pd-airline').options.length>1", timeout=20000)
    pg.select_option("#pd-from", "US") if pg.locator("#pd-from option[value=US]").count() else None
    pg.wait_for_timeout(300)
    to = pg.locator("#pd-to option").evaluate_all("o=>o.map(x=>[x.value,x.textContent])")
    fr = next((v for v, t in to if v.upper() in ("FR", "FRANCE") or "France" in t), None); assert fr, to
    pg.select_option("#pd-to", fr); pg.wait_for_timeout(300)
    air = pg.locator("#pd-airline option").evaluate_all("o=>o.map(x=>[x.value,x.textContent])")
    dl = next((v for v, t in air if "delta" in (v + t).lower()), None)
    if dl: pg.select_option("#pd-airline", dl)
    pg.select_option("#pd-pet", "dog"); pg.fill("#pd-date", "2027-07-15") if pg.locator("#pd-date").get_attribute("type") == "date" else None
    pg.select_option("#pd-ret", "1")
    if pg.locator("#pd-retdate").get_attribute("type") == "date": pg.fill("#pd-retdate", "2027-08-12")
    pg.fill("#pd-petname", "Sample dog"); pg.fill("#pd-client", "")
    pg.select_option("#pd-l1", "en"); pg.select_option("#pd-l2", "es")
    pg.screenshot(path=str(OUT / "desk-enterprise-1280.png"))
    with c.expect_page() as np: pg.click("#pd-issue")
    pp = np.value; pp.wait_for_selector("body.pd-ready", timeout=40000); pp.wait_for_timeout(800)
    pp.screenshot(path=str(OUT / "client-file-1280.png"), full_page=False)
    pp.screenshot(path=str(OUT / "client-file-full-1280.png"), full_page=True)
    pp.emulate_media(media="print")
    pp.pdf(path=str(OUT / "sample-client-file-US-FR-EN-ES.pdf"), format="A4", print_background=True, margin={"top": "10mm", "bottom": "10mm", "left": "10mm", "right": "10mm"})
    pp.emulate_media(media="screen")
    txt = pp.inner_text("body")
    info = {"ref": re.search(r"P[DP]-\d{6}-[A-Z0-9]{4}-\d+", txt).group(0) if re.search(r"P[DP]-\d{6}-[A-Z0-9]{4}-\d+", txt) else None,
            "copies": pp.locator(".pd-copy").count(), "logo": pp.is_visible("#pd-hlogo"), "qr": pp.locator("#pd-qr svg").count(),
            "has_fee_usd": bool(re.search(r"\$\d", txt)), "source_links": pp.locator("#pd-sources a[href^='http']").count(), "sources_text": pp.inner_text("#pd-sources") if pp.locator("#pd-sources").count() else "",
            "dated_steps": len(re.findall(r"\b20\d\d-\d\d-\d\d\b|\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* \d{1,2},? 20\d\d\b", txt)),
            "es_copy": "es" in pp.locator(".pd-copy").evaluate_all("s=>s.map(x=>x.lang)"), "external_blocked": len(ext)}
    (OUT / "sample-info.txt").write_text("\n".join(f"{k}: {v}" for k, v in info.items()) + "\n" + "\n--- text ---\n" + txt)
    print(info)
    b.close()
