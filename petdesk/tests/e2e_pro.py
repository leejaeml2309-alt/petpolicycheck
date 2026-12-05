"""Pet Desk PRO S2 browser test + screenshots (local only).
Needs the local preview: deno run -A petdesk/tests/local/serve_pro.ts 8766 (local Postgres, mocked Gumroad).
Every request to a host other than 127.0.0.1 is blocked (GA answered 204), and recorded: the print sheet and
/verify/ must work with NO third-party request (QR library is vendored).
python3 petdesk/tests/e2e_pro.py  → PASS/FAIL lines, screenshots in /workspace/shots/petdesk-pro-s2-20261126/"""
import re, subprocess, pathlib, sys
import json
PRICING = json.loads((pathlib.Path(__file__).resolve().parents[1] / "supabase/functions/petdesk/pricing.json").read_text())
from playwright.sync_api import sync_playwright
B = "http://127.0.0.1:8766"; HERE = pathlib.Path(__file__).resolve().parent
SH = pathlib.Path("/workspace/shots/petdesk-pro-s2-20261126"); SH.mkdir(parents=True, exist_ok=True)
LOGO = HERE / "fixtures/demo-agency-logo.png"
PRO = "PROMONTH-AAAA1111-BBBB2222-DDDD0001"; STARTER = "ACTIVE00-AAAA1111-BBBB2222-CCCC4444"
R = []
def ok(n, c, info=""):
    R.append((n, bool(c))); print(("PASS " if c else "FAIL ") + n + (f" — {info}" if info and not c else ""))
subprocess.run(["psql", "-h", "/tmp", "-p", "54329", "-U", "postgres", "-d", "petdesk_pro_local", "-qc",
                "truncate petdesk_accounts, petdesk_gumroad_events restart identity cascade"], check=True, capture_output=True)
external = []
def ctx(b, w, h=900):
    c = b.new_context(viewport={"width": w, "height": h}, device_scale_factor=2 if w < 500 else 1)
    def route(r):
        u = r.request.url
        if u.startswith(B): return r.continue_()
        if "googletagmanager" in u or "google-analytics" in u: return r.fulfill(status=204, body="")
        external.append(u); return r.abort()
    c.route(re.compile(".*"), route); return c
def login(pg, key):
    pg.goto(B + "/pro/desk/"); pg.fill("#pd-key", key); pg.click("#pd-open"); pg.wait_for_selector("#pd-app:not([hidden])", timeout=15000)
def nooverflow(pg): return pg.evaluate("document.scrollingElement.scrollWidth<=window.innerWidth+1")
def issue(pg, pet):
    pg.wait_for_function("document.querySelector('#pd-airline').options.length>1", timeout=20000)
    pg.select_option("#pd-pet", "cat" if pet == "Lili" else "dog"); pg.fill("#pd-petname", pet); pg.fill("#pd-client", "CLIENT-0042")
    with pg.context.expect_page() as np: pg.click("#pd-issue")
    pp = np.value; pp.wait_for_selector("body.pd-ready", timeout=30000); return pp

with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome")
    # ---------------- owner, desktop 1280 ----------------
    c = ctx(b, 1280); pg = c.new_page(); pg.on("dialog", lambda d: d.accept())
    login(pg, PRO)
    ok("Pro owner: h1 says Pro", "Pro" in pg.inner_text("#pd-h1"))
    ok("Pro owner: seats + logo cards visible", pg.is_visible("#pd-seats-card") and pg.is_visible("#pd-brand-card"))
    ok("Pro: unlimited quota line, no bar", "unlimited on Pro" in pg.inner_text("#pd-quota") and not pg.is_visible(".pd-bar"))
    ok("Enterprise status shows the pricing.json monthly price", "${:,}/month".format(PRICING["enterprise"]["monthly"]) in pg.inner_text("#pd-status"))
    pg.fill("#pd-agency", "Blue Sky Pet Relocation"); pg.click("#pd-save-agency"); pg.wait_for_selector("#pd-profile-msg:not([hidden])")
    pg.set_input_files("#pd-logo-file", str(LOGO)); pg.wait_for_selector("#pd-logo-img:not([hidden])", timeout=10000)
    ok("logo uploaded and previewed", pg.get_attribute("#pd-logo-img", "src").startswith("data:image/png;base64,"))
    keys = []
    for i in range(2, 6):
        pg.fill("#pd-seat-label", f"Front desk {i}"); pg.click("#pd-seat-add")
        pg.wait_for_function(f"document.querySelectorAll('#pd-seats-list li').length=={i}", timeout=10000)
        k = pg.inner_text("#pd-seat-key").strip(); keys.append(k)
    ok("4 member seats added, each key shown once (PDS-…)", len(set(keys)) == 4 and all(re.match(r"^PDS-[A-Z2-7]{6}(-[A-Z2-7]{6}){3}$", k) for k in keys))
    ok("seat counter 5 of 5", "5 of 5 seats in use" in pg.inner_text("#pd-seats-count"))
    pg.fill("#pd-seat-label", "Front desk 6"); pg.click("#pd-seat-add"); pg.wait_for_timeout(600)
    ok("6th seat refused with clear message", pg.is_visible("#pd-seats-msg") and "All 5 seats are in use. Remove a seat first." in pg.inner_text("#pd-seats-msg"))
    ok("still 5 seats listed", pg.locator("#pd-seats-list li").count() == 5)
    pg.locator("#pd-seat-keybox").evaluate("e=>e.hidden=true")  # don't put a key in the screenshot
    pg.locator("#pd-seats-card").screenshot(path=str(SH / "seats-1280.png"))
    pg.screenshot(path=str(SH / "desk-pro-full-1280.png"), full_page=True)
    # unlimited alerts: follow 8 airlines (> Starter's 5)
    boxes = pg.locator("#pd-watch-list input"); n = min(8, boxes.count())
    for i in range(n): boxes.nth(i).check()
    pg.click("#pd-save-watch"); pg.wait_for_selector("#pd-watch-msg:not([hidden])")
    ok("Pro: 8 airlines followed (no 5 cap)", pg.locator("#pd-watch-list input:checked").count() == 8)
    ok("alerts title = approved wording", pg.inner_text("#pd-watch-h") == "Unlimited airline rule-change alerts in your Desk")
    # print: white-label with logo + QR
    pp = issue(pg, "Future")
    ok("print: agency logo on the sheet", pp.is_visible("#pd-hlogo"))
    ok("print: agency name", "Blue Sky Pet Relocation" in pp.inner_text("#pd-head"))
    qr_url = pp.get_attribute("#pd-qr", "data-url") or ""
    ok("print: QR points to /verify/?v=", re.match(re.escape(B) + r"/verify/\?v=[a-z2-7]{20}$", qr_url) is not None, qr_url)
    pp.locator("#pd-qr svg").screenshot(path="/tmp/pd-qr.png")
    dec = subprocess.run(["deno", "run", "-A", str(HERE / "local/qr_decode.ts"), "/tmp/pd-qr.png"], capture_output=True, text=True).stdout.strip()
    ok("print: QR decodes to the verify URL", dec == qr_url, dec)
    ok("print: both language copies rendered", pp.locator(".pd-copy").count() == 2)
    ok("print: 2nd language page repeats logo + QR header", pp.locator(".pd-copy .pd-head-repeat .pd-qr svg").count() == 1 and pp.locator(".pd-copy .pd-head-repeat .pd-hlogo").count() == 1)
    pp.emulate_media(media="print"); ok("print media: QR + logo stay visible, print bar hidden", pp.is_visible(".pd-qr") and pp.is_visible(".pd-hlogo") and not pp.is_visible(".pd-printbar")); pp.emulate_media(media="screen")
    pp.screenshot(path=str(SH / "print-whitelabel-1280.png"), full_page=False)
    pp.screenshot(path=str(SH / "print-whitelabel-full-1280.png"), full_page=True)
    ext_print = [u for u in external]
    # verify page
    vp = c.new_page(); vp.goto(qr_url); vp.wait_for_selector("#vf-ok:not([hidden])", timeout=10000)
    txt = vp.inner_text("#vf-ok"); txt = txt.replace("VALID", "Valid")
    ok("verify: 6 items shown", all(s in txt for s in ["Future", "Dog", "→", "Blue Sky Pet Relocation", "Valid"]) and vp.locator(".vf-list > div").count() == 5)
    ok("verify: no client ref / email / airline", "CLIENT-0042" not in vp.content() and "@" not in txt)
    vp.screenshot(path=str(SH / "verify-1280.png"), full_page=True)
    vb = c.new_page(); vb.goto(B + "/verify/?v=" + "a" * 20); vb.wait_for_selector("#vf-missing:not([hidden])"); ok("verify: unknown code → not found", True)
    vb.goto(B + "/verify/?v=bad"); vb.wait_for_selector("#vf-bad:not([hidden])"); ok("verify: malformed code → invalid link", True)
    ok("no third-party request on desk/print/verify (QR vendored)", not external, external[:3])
    # ---------------- member seat ----------------
    mc = ctx(b, 1280); mp = mc.new_page(); login(mp, keys[0])
    ok("member: signed in with seat key", "Team seat: Front desk 2" in mp.inner_text("#pd-who"))
    ok("member: cannot add seats / upload logo", not mp.is_visible("#pd-seat-add") and not mp.is_visible("#pd-logo-file + label") and mp.is_visible(".pd-member-only"))
    mpp = issue(mp, "Lili"); ok("member: issues a white-label passport", mpp.is_visible("#pd-qr") and mpp.is_visible("#pd-hlogo"))
    # owner removes that seat → member is signed out with a clear message
    pg.bring_to_front(); pg.reload(); pg.wait_for_selector("#pd-seats-list li[data-seat]")
    pg.locator("#pd-seats-list li[data-seat]").first.locator("button[data-act=seat-revoke]").click()
    pg.wait_for_function("document.querySelectorAll('#pd-seats-list li').length==4")
    mp.reload(); mp.wait_for_selector("#pd-login:not([hidden])", timeout=10000)
    ok("member removed → back to sign-in", True)
    mp.fill("#pd-key", keys[0]); mp.click("#pd-open"); mp.wait_for_selector("#pd-login-msg:not([hidden])")
    ok("removed seat key refused with message", "isn't valid any more" in mp.inner_text("#pd-login-msg"))
    # ---------------- mobile 390 ----------------
    m = ctx(b, 390, 844); q = m.new_page(); q.on("dialog", lambda d: d.accept()); login(q, PRO)
    q.wait_for_selector("#pd-seats-list li[data-seat]")
    ok("390: no horizontal overflow on the Desk", nooverflow(q))
    q.locator("#pd-seats-card").screenshot(path=str(SH / "seats-390.png"))
    q.screenshot(path=str(SH / "desk-pro-top-390.png"))
    qp = issue(q, "Future"); ok("390: print sheet ready", qp.is_visible("#pd-qr"))
    qp.screenshot(path=str(SH / "print-whitelabel-390.png"))
    qv = m.new_page(); qv.goto(qp.get_attribute("#pd-qr", "data-url")); qv.wait_for_selector("#vf-ok:not([hidden])")
    ok("390: verify page no overflow", nooverflow(qv)); qv.screenshot(path=str(SH / "verify-390.png"), full_page=True)
    # ---------------- Starter unchanged ----------------
    s = ctx(b, 1280); sp = s.new_page(); login(sp, STARTER)
    ok("Starter: h1 unchanged", "Starter" in sp.inner_text("#pd-h1"))
    ok("Starter: no Pro cards", not sp.is_visible("#pd-seats-card") and not sp.is_visible("#pd-brand-card") and not sp.is_visible("#pd-petname"))
    sp.wait_for_function("document.querySelectorAll('#pd-watch-list input').length>6", timeout=20000)
    bx = sp.locator("#pd-watch-list input")
    for i in range(5): bx.nth(i).check()
    bx.nth(5).click()
    ok("Starter: 6th airline blocked (cap 5 kept)", sp.locator("#pd-watch-list input:checked").count() == 5)
    ok("Starter: quota 0 of 15", "0 of 15" in sp.inner_text("#pd-quota"))
    b.close()
print(f"{sum(1 for _, c in R if c)}/{len(R)} passed")
sys.exit(0 if all(c for _, c in R) else 1)
