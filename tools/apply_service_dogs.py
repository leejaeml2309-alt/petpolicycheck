#!/usr/bin/env python3
"""Inject the official Assistance & Service Dogs section (#service-dogs) into all airline guide pages
across all 7 languages (EN, FR, ES, DE, IT, JA, KO) from site/assets/data/pcc-service-dogs.json.
Mirrors every modified file byte-identically to static/.
"""
from __future__ import annotations
import html, json, os, re, shutil, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_PATH = os.path.join(ROOT, "site", "assets", "data", "pcc-service-dogs.json")

START_MARK = "<!-- pcc-service-dogs-start -->"
END_MARK = "<!-- pcc-service-dogs-end -->"

I18N = {
    "en": {
        "title": "Assistance & service dogs",
        "eyebrow": "Official policy · Checked {date}",
        "unverified_banner": "To be confirmed with the airline — official assistance-dog policy could not be fully verified from the airline's website.",
        "ceased_banner": "Operations ceased (2 May 2026) — kept for historical reference only.",
        "th_rule": "Requirement",
        "th_detail": "Official rule",
        "r_sd": "Trained service dogs",
        "r_psd": "Psychiatric service dogs",
        "r_esa": "Emotional support animals (ESA)",
        "r_forms": "Required forms",
        "r_notice": "Advance notice",
        "r_docs": "Required documents",
        "r_limits": "Limits & cabin rules",
        "r_fees": "Fees",
        "r_trainee": "Service dogs in training",
        "r_countries": "Route & country restrictions",
        "r_source": "Official source",
        "yes_cabin": "Accepted in cabin (free of charge)",
        "yes": "Accepted",
        "yes_us_only": "Accepted on US flights (US DOT 14 CFR Part 382); confirm for non-US routes",
        "no": "Not accepted",
        "no_esa": "Not accepted as service animals (standard pet policy & fees apply where pets are allowed)",
        "limited_esa": "Not accepted on US flights; limited acceptance on select non-US routes with medical documentation",
        "not_pub": "Not explicitly published — confirm with the airline",
        "to_verify": "To be confirmed with the airline",
        "trainee_no": "Not accepted as service animals",
        "trainee_lim": "Limited acceptance (e.g. accompanied by an accredited trainer; verify route eligibility)",
        "max_dogs": "Max {n} dog(s) per passenger",
        "free": "Free ($0) in cabin",
        "na": "Not applicable",
        "view_src": "Official airline page",
        "checked": "Verified {date}",
        "dot_badge": "US DOT 14 CFR Part 382 applies on US flights",
    },
    "fr": {
        "title": "Chiens d’assistance et guides",
        "eyebrow": "Règles officielles · Vérifié le {date}",
        "unverified_banner": "À vérifier auprès de la compagnie — la politique officielle chiens d’assistance n’a pas pu être confirmée intégralement sur le site officiel.",
        "ceased_banner": "Activité cessée (2 mai 2026) — fiche conservée à titre de référence uniquement.",
        "th_rule": "Obligation",
        "th_detail": "Règle officielle",
        "r_sd": "Chiens d’assistance dressés",
        "r_psd": "Chiens d’assistance psychiatrique",
        "r_esa": "Animaux de soutien émotionnel (ESA)",
        "r_forms": "Formulaires requis",
        "r_notice": "Délai de déclaration",
        "r_docs": "Documents exigés",
        "r_limits": "Limites et placement en cabine",
        "r_fees": "Frais",
        "r_trainee": "Chiens en cours de formation",
        "r_countries": "Restrictions par pays / itinéraire",
        "r_source": "Source officielle",
        "yes_cabin": "Acceptés en cabine (gratuit)",
        "yes": "Acceptés",
        "yes_us_only": "Acceptés sur les vols vers/depuis les États-Unis (US DOT 14 CFR Part 382) ; à confirmer hors vols US",
        "no": "Non acceptés",
        "no_esa": "Non acceptés comme chiens d’assistance (règles et frais animaux de compagnie standards)",
        "limited_esa": "Non acceptés sur les vols US ; acceptation limitée sur certaines liaisons hors US avec certificat médical",
        "not_pub": "Non précisé sur la page officielle — à confirmer auprès de la compagnie",
        "to_verify": "À vérifier auprès de la compagnie",
        "trainee_no": "Non acceptés comme chiens d’assistance",
        "trainee_lim": "Acceptation sous conditions (ex. avec un éducateur certifié ; vérifier la liaison)",
        "max_dogs": "Max {n} chien(s) par passager",
        "free": "Gratuit (0 $) en cabine",
        "na": "Sans objet",
        "view_src": "Page officielle de la compagnie",
        "checked": "Vérifié le {date}",
        "dot_badge": "US DOT 14 CFR Part 382 applicable sur les vols US",
    },
    "es": {
        "title": "Perros de asistencia y servicio",
        "eyebrow": "Política oficial · Verificado {date}",
        "unverified_banner": "Confirmar con la aerolínea — la política oficial de perros de asistencia no pudo verificarse por completo en el sitio oficial.",
        "ceased_banner": "Operaciones cesadas (2 mayo 2026) — solo referencia histórica.",
        "th_rule": "Requisito",
        "th_detail": "Regla oficial",
        "r_sd": "Perros de asistencia entrenados",
        "r_psd": "Perros de servicio psiquiátrico",
        "r_esa": "Animales de apoyo emocional (ESA)",
        "r_forms": "Formularios requeridos",
        "r_notice": "Aviso previo",
        "r_docs": "Documentos exigidos",
        "r_limits": "Límites y reglas en cabina",
        "r_fees": "Tarifas",
        "r_trainee": "Perros en entrenamiento",
        "r_countries": "Restricciones por país / ruta",
        "r_source": "Fuente oficial",
        "yes_cabin": "Aceptados en cabina (sin costo)",
        "yes": "Aceptados",
        "yes_us_only": "Aceptados en vuelos hacia/desde EE. UU. (US DOT 14 CFR Part 382); confirmar fuera de EE. UU.",
        "no": "No aceptados",
        "no_esa": "No aceptados como animales de servicio (aplican reglas y tarifas estándar de mascotas)",
        "limited_esa": "No aceptados en vuelos a EE. UU.; aceptación limitada en rutas seleccionadas con certificado médico",
        "not_pub": "No publicado explícitamente — confirmar con la aerolínea",
        "to_verify": "Confirmar con la aerolínea",
        "trainee_no": "No aceptados como animales de servicio",
        "trainee_lim": "Aceptación condicionada (p. ej. con entrenador acreditado; verificar ruta)",
        "max_dogs": "Máx. {n} perro(s) por pasajero",
        "free": "Gratis ($0) en cabina",
        "na": "No aplica",
        "view_src": "Página oficial de la aerolínea",
        "checked": "Verificado {date}",
        "dot_badge": "Aplica US DOT 14 CFR Part 382 en vuelos a/desde EE. UU.",
    },
    "de": {
        "title": "Assistenz- und Begleithunde",
        "eyebrow": "Offizielle Richtlinie · Geprüft {date}",
        "unverified_banner": "Bei der Airline prüfen — die offizielle Assistenzhund-Richtlinie konnte nicht vollständig bestätigt werden.",
        "ceased_banner": "Flugbetrieb eingestellt (2. Mai 2026) — nur zur Referenz.",
        "th_rule": "Anforderung",
        "th_detail": "Offizielle Regel",
        "r_sd": "Ausgebildete Assistenzhunde",
        "r_psd": "Psychiatrische Assistenzhunde",
        "r_esa": "Emotionale Begleittiere (ESA)",
        "r_forms": "Erforderliche Formulare",
        "r_notice": "Anmeldefrist",
        "r_docs": "Erforderliche Dokumente",
        "r_limits": "Grenzwerte & Kabinenregeln",
        "r_fees": "Gebühren",
        "r_trainee": "Assistenzhunde in Ausbildung",
        "r_countries": "Länder- & Streckenbeschränkungen",
        "r_source": "Offizielle Quelle",
        "yes_cabin": "In der Kabine akzeptiert (kostenlos)",
        "yes": "Akzeptiert",
        "yes_us_only": "Auf US-Flügen akzeptiert (US DOT 14 CFR Part 382); auf Nicht-US-Strecken prüfen",
        "no": "Nicht akzeptiert",
        "no_esa": "Nicht als Assistenztiere anerkannt (reguläre Haustierregeln und -gebühren)",
        "limited_esa": "Auf US-Flügen nicht akzeptiert; eingeschränkte Akzeptanz auf ausgewählten Strecken mit Attest",
        "not_pub": "Nicht ausdrücklich veröffentlicht — bei der Airline prüfen",
        "to_verify": "Bei der Airline prüfen",
        "trainee_no": "Nicht als Assistenzhunde akzeptiert",
        "trainee_lim": "Eingeschränkt akzeptiert (z. B. mit zertifiziertem Trainer; Strecke prüfen)",
        "max_dogs": "Max. {n} Hund(e) pro Passagier",
        "free": "Kostenlos (0 $) in der Kabine",
        "na": "Nicht zutreffend",
        "view_src": "Offizielle Airline-Seite",
        "checked": "Geprüft {date}",
        "dot_badge": "US DOT 14 CFR Part 382 gilt auf US-Flügen",
    },
    "it": {
        "title": "Cani da assistenza e guida",
        "eyebrow": "Politica ufficiale · Verificato {date}",
        "unverified_banner": "Da verificare con la compagnia — la politica ufficiale per cani da assistenza non è stata confermata integralmente.",
        "ceased_banner": "Operazioni cessate (2 maggio 2026) — solo riferimento storico.",
        "th_rule": "Requisito",
        "th_detail": "Regola ufficiale",
        "r_sd": "Cani da assistenza addestrati",
        "r_psd": "Cani da assistenza psichiatrica",
        "r_esa": "Animali di supporto emotivo (ESA)",
        "r_forms": "Moduli richiesti",
        "r_notice": "Preavviso richiesto",
        "r_docs": "Documenti richiesti",
        "r_limits": "Limiti e regole in cabina",
        "r_fees": "Tariffe",
        "r_trainee": "Cani in addestramento",
        "r_countries": "Restrizioni per paese / rotta",
        "r_source": "Fonte ufficiale",
        "yes_cabin": "Accettati in cabina (gratuito)",
        "yes": "Accettati",
        "yes_us_only": "Accettati sui voli da/per gli USA (US DOT 14 CFR Part 382); verificare su rotte extra-USA",
        "no": "Non accettati",
        "no_esa": "Non accettati come cani da assistenza (si applicano regole e tariffe standard per animali)",
        "limited_esa": "Non accettati sui voli USA; accettazione limitata su rotte selezionate con certificato medico",
        "not_pub": "Non pubblicato esplicitamente — verificare con la compagnia",
        "to_verify": "Da verificare con la compagnia",
        "trainee_no": "Non accettati come cani da assistenza",
        "trainee_lim": "Accettazione limitata (es. con istruttore accreditato; verificare la rotta)",
        "max_dogs": "Max {n} cane/i per passeggero",
        "free": "Gratuito (0 $) in cabina",
        "na": "Non applicabile",
        "view_src": "Pagina ufficiale della compagnia",
        "checked": "Verificato {date}",
        "dot_badge": "US DOT 14 CFR Part 382 applicabile sui voli USA",
    },
    "ja": {
        "title": "身体障害者補助犬・介助犬",
        "eyebrow": "公式規定 · 確認日 {date}",
        "unverified_banner": "航空会社へ直接ご確認ください — 公式サイト上で補助犬規定の詳細を確認できませんでした。",
        "ceased_banner": "運航停止（2026年5月2日）— 参考情報のみ。",
        "th_rule": "項目",
        "th_detail": "公式規定",
        "r_sd": "訓練済み補助犬（盲導犬・聴導犬・介助犬）",
        "r_psd": "精神科介助犬（PSD）",
        "r_esa": "感情支援動物（ESA）",
        "r_forms": "必要書類・フォーム",
        "r_notice": "事前申請期限",
        "r_docs": "証明書・必要書類",
        "r_limits": "頭数・機内ルール",
        "r_fees": "料金",
        "r_trainee": "訓練中の補助犬",
        "r_countries": "国・路線別の制限",
        "r_source": "公式情報源",
        "yes_cabin": "客室同伴可（無料）",
        "yes": "受入可",
        "yes_us_only": "米国発着便で受入可（US DOT 14 CFR Part 382）。米国以外は要確認",
        "no": "受入不可",
        "no_esa": "補助犬としての受入不可（通常のペット規定・料金が適用）",
        "limited_esa": "米国便は不可。一部対象路線のみ診断書提示で条件付き受入",
        "not_pub": "公式サイトに明記なし — 航空会社へ要確認",
        "to_verify": "航空会社へ要確認",
        "trainee_no": "補助犬としての受入不可",
        "trainee_lim": "条件付きで受入可（認定訓練士同伴など。対象路線を要確認）",
        "max_dogs": "1名につき最大{n}頭",
        "free": "無料（$0）",
        "na": "該当なし",
        "view_src": "航空会社公式ページ",
        "checked": "確認日 {date}",
        "dot_badge": "米国発着便は US DOT 14 CFR Part 382 適用",
    },
    "ko": {
        "title": "장애인 보조견 · 안내견",
        "eyebrow": "공식 규정 · 확인일 {date}",
        "unverified_banner": "항공사에 직접 확인 필요 — 공식 웹사이트에서 보조견 규정을 완전히 확인하지 못했습니다.",
        "ceased_banner": "운항 중단 (2026년 5월 2일) — 참고용 기록입니다.",
        "th_rule": "항목",
        "th_detail": "공식 규정",
        "r_sd": "훈련된 보조견",
        "r_psd": "정신과 보조견 (PSD)",
        "r_esa": "정서적 지원 동물 (ESA)",
        "r_forms": "필수 양식",
        "r_notice": "사전 신청 기한",
        "r_docs": "필수 서류",
        "r_limits": "마릿수 및 기내 규정",
        "r_fees": "요금",
        "r_trainee": "훈련 중인 보조견",
        "r_countries": "국가·노선별 제한",
        "r_source": "공식 출처",
        "yes_cabin": "기내 동반 가능 (무료)",
        "yes": "허용",
        "yes_us_only": "미국 출도착 노선 허용 (US DOT 14 CFR Part 382), 기타 노선은 확인 필요",
        "no": "불가",
        "no_esa": "보조견으로 불가 (일반 반려동물 규정 및 요금 적용)",
        "limited_esa": "미국 노선 불가, 일부 노선에 한해 의료 소견서 제출 시 제한적 허용",
        "not_pub": "공식 페이지 미명시 — 항공사 확인 필요",
        "to_verify": "항공사 확인 필요",
        "trainee_no": "보조견으로 불가",
        "trainee_lim": "조건부 허용 (공인 훈련사 동반 등 노선별 확인 필요)",
        "max_dogs": "승객 1인당 최대 {n}마리",
        "free": "무료 ($0)",
        "na": "해당 없음",
        "view_src": "항공사 공식 페이지",
        "checked": "확인일 {date}",
        "dot_badge": "미국 노선 US DOT 14 CFR Part 382 적용",
    },
}

NO_TRANSLATE_RX = re.compile(
    r"\b(US DOT|14 CFR Part 382|DOT|CDC|USDA|ADI|IGDF|ARC|DAFF|MPI|MOCCAE|ESA|IATA)\b"
)

def protect_terms(text: str) -> str:
    esc = html.escape(text)
    return NO_TRANSLATE_RX.sub(r'<span translate="no">\1</span>', esc)

TRANSLATIONS_PATH = os.path.join(ROOT, "tools", "service_dogs_translations.json")
with open(TRANSLATIONS_PATH, encoding="utf-8") as _f:
    VALUE_TRANSLATIONS = json.load(_f)
MARK_RX = re.compile(r"\[\[(.+?)\]\]")

def translated_value(text, lang):
    """Return a value in the page language. [[...]] marks official form names and brands."""
    if not text or lang == "en":
        return text
    table = VALUE_TRANSLATIONS.get(lang, {})
    if text not in table:
        raise ValueError(f"Missing {lang} translation for service-dog value: {text}")
    return table[text]

def render_value(text, lang):
    value = translated_value(text, lang)
    if not value:
        return protect_terms(value or "")
    out = []
    pos = 0
    for m in MARK_RX.finditer(value):
        out.append(protect_terms(value[pos:m.start()]))
        out.append('<span translate="no">' + html.escape(m.group(1)) + '</span>')
        pos = m.end()
    out.append(protect_terms(value[pos:]))
    return "".join(out)

def render_block(rec: dict, lang: str) -> str:
    L = I18N.get(lang, I18N["en"])
    date = rec.get("checked_date", "2027-01-01")
    status = rec.get("status", "non_verifie")
    ceased = bool(rec.get("ceased_operations"))

    # Badges
    badges = []
    if rec.get("iata"):
        badges.append(f'<span class="pcc-sd-chip" translate="no">{html.escape(rec["iata"])}</span>')
    if rec.get("us_dot_applies") and not ceased:
        badges.append(f'<span class="pcc-sd-chip">{protect_terms(L["dot_badge"])}</span>')

    # Status alert banner (brick red #962f24 on sand #f6efe1)
    alert_html = ""
    if ceased:
        alert_html = f'<p class="pcc-sd-alert">{html.escape(L["ceased_banner"])}</p>'
    elif status == "non_verifie":
        reason = rec.get("unverified_reason", "")
        alert_html = f'<p class="pcc-sd-alert"><strong>{html.escape(L["to_verify"])}</strong> — {html.escape(L["unverified_banner"])}</p>'

    # Row values
    if ceased:
        sd_val = L["na"]
        psd_val = L["na"]
        esa_val = L["na"]
        forms_val = L["na"]
        notice_val = render_value(rec["advance_notice"], lang) if rec.get("advance_notice") else html.escape(L["na"])
        docs_val = L["na"]
        limits_val = L["na"]
        fees_val = L["na"]
        trainee_val = L["na"]
    elif status == "non_verifie":
        sd_val = f'<strong class="pcc-sd-imp">{html.escape(L["to_verify"])}</strong>'
        psd_val = html.escape(L["to_verify"])
        esa_val = html.escape(L["to_verify"])
        forms_val = html.escape(L["to_verify"])
        notice_val = html.escape(L["to_verify"])
        docs_val = html.escape(L["to_verify"])
        limits_val = render_value(rec.get("seating_and_size", ""), lang) + " " + render_value(rec.get("restraint_required", ""), lang)
        fees_val = html.escape(L["to_verify"])
        trainee_val = html.escape(L["to_verify"])
    else:
        sd_val = f'<strong>{html.escape(L["yes_cabin"])}</strong>' if rec.get("accepts_service_dogs") else html.escape(L["no"])
        psd = rec.get("accepts_psychiatric_service_dogs")
        if psd is True:
            psd_val = html.escape(L["yes"])
        elif psd == "us_flights_only":
            psd_val = protect_terms(L["yes_us_only"])
        elif psd is False:
            psd_val = f'<span class="pcc-sd-imp">{html.escape(L["no"])}</span>'
        else:
            psd_val = html.escape(L["not_pub"])

        esa = rec.get("accepts_esa")
        if esa is False:
            esa_val = f'<span class="pcc-sd-imp">{protect_terms(L["no_esa"])}</span>'
        elif esa == "limited":
            esa_val = protect_terms(L["limited_esa"])
        else:
            esa_val = html.escape(L["not_pub"])

        forms = rec.get("forms_required") or []
        forms_val = " · ".join(render_value(x, lang) for x in forms) if forms else html.escape(L["not_pub"])
        notice_val = render_value(rec["advance_notice"], lang) if rec.get("advance_notice") else protect_terms(L["to_verify"])
        docs = rec.get("documents_required") or []
        docs_val = " · ".join(render_value(x, lang) for x in docs) if docs else html.escape(L["not_pub"])

        lim_parts = []
        if rec.get("max_dogs"):
            lim_parts.append(html.escape(L["max_dogs"].format(n=rec["max_dogs"])))
        if rec.get("seating_and_size"):
            lim_parts.append(render_value(rec.get("seating_and_size", ""), lang))
        if rec.get("restraint_required"):
            lim_parts.append(render_value(rec.get("restraint_required", ""), lang))
        limits_val = " · ".join(lim_parts)

        fees_val = f'<strong>{html.escape(L["free"])}</strong>'
        if rec.get("fees_label"):
            fees_val = f'<strong class="ana-important">{render_value(rec["fees"], lang)}</strong>'
        if rec.get("psychiatric_service_dogs_note"):
            psd_val = render_value(rec["psychiatric_service_dogs_note"], lang)
        tr = rec.get("trainee_dogs")
        if tr == "not_accepted":
            trainee_val = html.escape(L["trainee_no"])
        elif tr == "limited":
            trainee_val = html.escape(L["trainee_lim"])
        else:
            trainee_val = html.escape(L["not_pub"])

    # Country restrictions
    cr = rec.get("country_restrictions") or []
    if cr:
        cr_items = "".join(f'<li>{render_value(c, lang)}</li>' for c in cr)
        cr_val = f'<ul class="pcc-sd-list pcc-sd-imp">{cr_items}</ul>'
    else:
        cr_val = html.escape(L["not_pub"])

    # Source
    src_url = rec.get("source_url", "")
    if src_url and src_url.startswith("http"):
        src_val = f'<a href="{html.escape(src_url)}" rel="noopener" target="_blank">{html.escape(L["view_src"])}</a> · {html.escape(L["checked"].format(date=date))}'
    else:
        src_val = html.escape(L["checked"].format(date=date))

    extra_note = ""
    if rec.get("notes"):
        extra_note = f'<p class="pcc-sd-note">{render_value(rec.get("notes", ""), lang)}</p>'

    rows = [
        (L["r_sd"], sd_val),
        (L["r_psd"], psd_val),
        (L["r_esa"], esa_val),
        (L["r_forms"], forms_val),
        (L["r_notice"], notice_val),
        (L["r_docs"], docs_val),
        (L["r_limits"], limits_val),
        (translated_value(rec["fees_label"], lang) if rec.get("fees_label") else L["r_fees"], fees_val),
        (L["r_trainee"], trainee_val),
        (L["r_countries"], cr_val),
        (L["r_source"], src_val),
    ]
    tr_html = "".join(
        f'<tr><th scope="row">{protect_terms(k)}</th><td>{v}</td></tr>'
        for k, v in rows
    )

    return (
        f'{START_MARK}\n'
        f'<section id="service-dogs" class="pcc-sd-section" aria-labelledby="service-dogs-h">'
        f'<div class="pcc-sd-head">'
        f'<p class="pcc-sd-eye">{html.escape(L["eyebrow"].format(date=date))}</p>'
        f'<h2 id="service-dogs-h">{html.escape(L["title"])} — <span translate="no">{html.escape(rec["name"])}</span></h2>'
        f'{"<div class=\"pcc-sd-chips\">" + "".join(badges) + "</div>" if badges else ""}'
        f'</div>'
        f'{alert_html}'
        f'{extra_note}'
        f'<div class="pcc-sd-wrap"><table class="pcc-sd-tbl"><thead><tr><th scope="col">{html.escape(L["th_rule"])}</th><th scope="col">{html.escape(L["th_detail"])}</th></tr></thead><tbody>{tr_html}</tbody></table></div>'
        f'</section>\n'
        f'{END_MARK}'
    )

def inject_into_html(content: str, block: str) -> str:
    if START_MARK in content and END_MARK in content:
        return re.sub(
            re.escape(START_MARK) + r".*?" + re.escape(END_MARK),
            lambda _: block,
            content,
            flags=re.S,
        )
    # Insert before forum promo, seo cross-links, or </main>
    for anchor in ['<aside class="reco fpromo"', '<!-- us-seo-cross', '</main>']:
        idx = content.find(anchor)
        if idx != -1:
            return content[:idx] + block + "\n" + content[idx:]
    return content

def main() -> int:
    with open(DATA_PATH, encoding="utf-8") as f:
        data = json.load(f)
    by_slug = {a["slug"]: a for a in data["airlines"]}

    langs = ["en", "fr", "es", "de", "it", "ja", "ko"]
    updated = 0
    for lang in langs:
        rel_dir = "airlines" if lang == "en" else os.path.join(lang, "airlines")
        site_dir = os.path.join(ROOT, "site", rel_dir)
        static_dir = os.path.join(ROOT, "static", rel_dir)
        if not os.path.isdir(site_dir):
            continue
        for slug, rec in by_slug.items():
            p_site = os.path.join(site_dir, f"{slug}.html")
            if not os.path.isfile(p_site):
                continue
            with open(p_site, encoding="utf-8") as f:
                orig = f.read()
            block = render_block(rec, lang)
            new_html = inject_into_html(orig, block)
            if new_html != orig:
                with open(p_site, "w", encoding="utf-8") as f:
                    f.write(new_html)
                p_static = os.path.join(static_dir, f"{slug}.html")
                if os.path.isdir(static_dir):
                    shutil.copyfile(p_site, p_static)
                updated += 1
    print(f"Injected #service-dogs section into {updated} airline HTML pages (site/ + static/ mirrored).")
    return 0

if __name__ == "__main__":
    sys.exit(main())
