# i18n todo — PetPolicyCheck Pro (branch pro-enterprise-20261205)
EN /pro/ is built from /workspace/pcc-texts-20261205/pro.md (59 pro.* ids, data-i18n-key on each element) by petdesk/make_pro_page.py.
Translations received: /workspace/pcc-texts-20261205/pro-i18n/<lang>/pro.md (es fr de it ja ko) — NOT integrated yet (follow-up).
New labels NOT in pro.md (need Éditeur + Traducteur):
- pro.more — "More details" (summary of every [MORE] block)
- pro.ent.fallback — "Available on request by email." (only shown when the Enterprise Gumroad URL is empty; old /pro/ translations exist)
- alt of the demo image; aria-label "Billing period", "Plans"
Pro Desk / print strings (petdesk-i18n.js, EN only, fall back to EN in FR/ES/DE/IT/JA Desks):
- pr_src_h, pr_src_airline, pr_src_entry, pr_src_checked, pr_src_note (fees + official sources block)
- pr_fares_* (8 keys, flight fares block)
- st_pro_mo / st_pro_yr now "Enterprise · Agency, $X/month|year, billed through Gumroad." (generated from pricing.json)
- ~60 S2 Pro Desk strings still EN-only (see S2-RESULTS.md)
Local price formats when integrating: FR « 2 490 $ », ES/DE/IT « 2.490 $ », JA/KO « $2,490 » (Starter 468 likewise).
