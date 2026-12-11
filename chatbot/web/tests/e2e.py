"""Tests de bout en bout du front DLEC (Playwright, Chromium), à 1440 et 390 px, dans les deux thèmes.

Lancer : bash chatbot/web/tests/run_e2e.sh [scénario …]   (serveur du chatbot déjà lancé sur le port 8090)
Scénarios : ecrans, vente, refus, caisse_mtn, caisse_especes, gerant, admin, reporting (par défaut : tous, dans cet ordre).
Les mots de passe viennent de axelor_scripts/.env et chatbot/.env (jamais affichés). Captures : web/docs/captures/.
Le modèle répond différemment d'une fois à l'autre : les tests suivent les cartes (aperçu, suivi), pas le texte."""
import json
import os
import re
import sys
import time

from playwright.sync_api import expect, sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
sys.path.insert(0, os.path.join(ROOT, "chatbot"))
BASE = os.environ.get("CHAT_URL", "http://localhost:8090")
SHOTS = os.path.join(ROOT, "chatbot", "web", "docs", "captures")
STATE = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".e2e_state.json")  # numéros de vente entre scénarios
DESKTOP, MOBILE = {"width": 1440, "height": 900}, {"width": 390, "height": 844}
TURN_TIMEOUT = 300_000


def env(*files):
    out = {}
    for f in files:
        p = os.path.join(ROOT, f)
        if os.path.exists(p):
            for line in open(p, encoding="utf-8"):
                if "=" in line and not line.lstrip().startswith("#"):
                    k, v = line.rstrip("\n").split("=", 1)
                    out.setdefault(k.strip(), v.strip())
    return out


ENV = env("axelor_scripts/.env", "chatbot/.env")


def password(user):
    return ENV.get(re.sub(r"[^A-Z0-9]", "_", user.upper()) + "_PASSWORD")


def state():
    return json.load(open(STATE)) if os.path.exists(STATE) else {}


def save_state(**kw):
    st = {**state(), **kw}
    json.dump(st, open(STATE, "w"), indent=1)


RESULTS = []


def check(name, ok, detail=""):
    RESULTS.append((name, bool(ok), detail))
    print(f"  {'✓' if ok else '✗'} {name}{' : ' + detail if detail else ''}", flush=True)
    return ok


# ------------------------------------------------------------------ outils de page
class UI:
    def __init__(self, browser, viewport, theme):
        self.ctx = browser.new_context(viewport=viewport, locale="fr-FR", device_scale_factor=1)
        # thème de départ seulement s'il n'est pas déjà choisi (resize() le change ensuite)
        self.ctx.add_init_script(
            f"try {{ if (!localStorage.getItem('dlec-theme')) localStorage.setItem('dlec-theme', '{theme}') }} catch (e) {{}}")
        self.page = self.ctx.new_page()
        self.mobile = viewport["width"] < 768
        self.theme = theme
        self.shot_code = None  # nom de capture pour l'écran du code (2FA), une fois

    def shot(self, name, full=False):
        os.makedirs(SHOTS, exist_ok=True)
        self.page.wait_for_timeout(300)
        path = os.path.join(SHOTS, f"{name}.png")
        self.page.screenshot(path=path, full_page=full)
        print(f"    capture {os.path.relpath(path, ROOT)}", flush=True)

    def resize(self, viewport, theme):
        """Même session (même cookie), autre largeur et autre thème : la page est rechargée."""
        self.page.set_viewport_size(viewport)
        self.mobile = viewport["width"] < 768
        self.page.evaluate(f"localStorage.setItem('dlec-theme', '{theme}')")
        self.theme = theme
        self.page.reload()
        self.page.wait_for_load_state("networkidle")

    def login(self, user):
        p = self.page
        p.goto(BASE)
        if self.mobile:
            p.get_by_role("button", name="Commencer").click()
        p.get_by_label("Identifiant").fill(user)
        p.get_by_label("Mot de passe").fill(password(user) or "")
        p.get_by_role("button", name="Se connecter").click()
        secret = ENV.get(re.sub(r"[^A-Z0-9]", "_", user.upper()) + "_TOTP_SECRET")
        if secret:  # compte avec double authentification : écran « Code de vérification »
            from dlec_tools.totp import totp

            expect(p.get_by_role("heading", name="Code de vérification")).to_be_visible(timeout=60_000)
            if self.shot_code:
                self.shot(self.shot_code)
            p.get_by_label("Code à 6 chiffres").fill(totp(secret))
            p.get_by_role("button", name="Vérifier").click()
        expect(p.locator("#composer")).to_be_visible(timeout=60_000)

    def wait_turn(self):
        p = self.page
        p.wait_for_selector('[data-busy="true"]', timeout=20_000)
        p.wait_for_selector('[data-busy="false"]', timeout=TURN_TIMEOUT)
        p.wait_for_timeout(200)

    def ask(self, text):
        p = self.page
        p.locator("#composer").fill(text)
        p.locator("#composer").press("Enter")
        self.wait_turn()

    def last(self):
        return self.page.locator("article").last

    def open_recent(self, title_part):
        """Rouvre une conversation depuis l'historique (barre latérale, ou tiroir / accueil sur téléphone)."""
        p = self.page
        target = p.get_by_role("button", name=re.compile(re.escape(title_part[:30]))).first
        if self.mobile and not (target.count() and target.is_visible()):
            p.get_by_role("button", name="Ouvrir le menu").click()  # téléphone : « Récents » dans le tiroir
        target.click()
        p.wait_for_selector("article", timeout=20_000)
        p.wait_for_timeout(400)


def confirmation_card(ui):
    """Carte « À confirmer » active du dernier message, ou None."""
    card = ui.last().locator("section").filter(has=ui.page.get_by_text("À confirmer", exact=True))
    return card.last if card.count() else None


def tracking(ui):
    card = ui.last().locator('section[aria-label^="Suivi de la vente"]')
    return card.last if card.count() else None


def drive_sale(ui, first_message, stop_when, shot_prefix, max_turns=14):
    """Fait avancer une vente en cliquant les cartes : Confirmer sur chaque aperçu, puis le bouton d'action
    du suivi. S'arrête quand stop_when(texte de la carte de suivi) est vrai. Renvoie le numéro de vente."""
    ui.ask(first_message)
    shots, sale, idle = set(), None, 0
    for _ in range(max_turns):
        card = confirmation_card(ui)
        track = tracking(ui)
        if track is not None:
            title = track.get_attribute("aria-label")
            m = re.search(r"Vente (DV\d+|#\d+)", title or "")
            sale = m.group(1) if m else sale
            if stop_when(track.inner_text()):
                return sale
        if card is not None and card.get_by_role("button").first.is_enabled():
            label = card.get_by_role("button").first.inner_text()
            if label not in shots:
                shots.add(label)
                ui.shot(f"{shot_prefix}-apercu-{len(shots)}")
            card.get_by_role("button").first.click()
            ui.wait_turn()
            idle = 0
            continue
        if track is not None:
            btn = track.get_by_role("button")
            if btn.count() and btn.first.is_enabled():
                ui.shot(f"{shot_prefix}-suivi-{len(shots) + 1}")
                btn.first.click()
                ui.wait_turn()
                idle = 0
                continue
        idle += 1
        if idle > 2:
            break
        # le modèle a répondu sans carte : on relance la vente là où elle en est
        ui.ask(f"Continue la vente {sale}" if sale else "Continue")
    raise AssertionError("la vente n'a pas abouti dans le nombre de tours prévu")


def axelor_session(user):
    from dlec_tools.session import open_session
    from dlec_tools.totp import code_for

    return open_session(user, password(user), code_for(user, ENV), base_url=ENV.get("AXELOR_URL") or "http://localhost:8080")


def payments_of(sale):
    """Paiements validés des factures d'une commande, lus dans Axelor (compte gérant)."""
    s = axelor_session("gerant")
    invs = s.search("com.axelor.apps.account.db.Invoice", [("saleOrder.saleOrderSeq", "=", sale)],
                    ["invoiceId", "amountRemaining", "statusSelect"], 5)
    pays = []
    for inv in invs:
        pays += s.search("com.axelor.apps.account.db.InvoicePayment",
                         [("invoice.id", "=", inv["id"]), ("statusSelect", "=", 1)],
                         ["amount", "paymentMode.name"], 10)
    return invs, pays


# ------------------------------------------------------------------ scénarios
def sc_ecrans(browser):
    print("▶ écrans d'accueil et de connexion")
    for vp, theme, name in ((MOBILE, "light", "390-clair"), (MOBILE, "dark", "390-sombre"),
                            (DESKTOP, "dark", "1440-sombre"), (DESKTOP, "light", "1440-clair")):
        ui = UI(browser, vp, theme)
        ui.page.goto(BASE)
        if ui.mobile:
            expect(ui.page.get_by_role("button", name="Commencer")).to_be_visible()
            ui.shot(f"01-accueil-{name}")
            ui.page.get_by_role("button", name="Commencer").click()
        ui.shot(f"02-connexion-{name}")
        ui.ctx.close()
    ui = UI(browser, DESKTOP, "dark")
    ui.page.goto(BASE)
    ui.page.get_by_label("Identifiant").fill("vendeur2")
    ui.page.get_by_label("Mot de passe").fill("mauvais-mot-de-passe")
    ui.page.get_by_role("button", name="Se connecter").click()
    alert = ui.page.get_by_role("alert")
    alert.first.wait_for(timeout=15_000)
    check("mot de passe faux refusé", "incorrect" in alert.first.inner_text(), alert.first.inner_text())
    ui.shot("03-connexion-refusee-1440-sombre")
    ui.ctx.close()


def sc_vente(browser):
    print("▶ vendeur2 · vente complète en conversation (1440, sombre)")
    ui = UI(browser, DESKTOP, "dark")
    ui.shot_code = "02c-code-verification-1440-sombre"
    ui.login("vendeur2")
    ui.shot("10-vendeur-accueil-1440-sombre")
    sale = drive_sale(ui, "Nouvelle vente pour le client comptoir : 1 VEL-002",
                      lambda t: "la caisse la valide" in t, "11-vente-1440-sombre")
    ui.shot("12-vente-facturee-1440-sombre")
    check("vente A jusqu'à la facture", sale and sale.startswith("DV"), sale or "")
    save_state(vente_a=sale)
    # la même conversation, sur téléphone en thème clair (sans rappeler le modèle)
    ui.resize(MOBILE, "light")
    ui.open_recent("Nouvelle vente pour le client comptoir")
    ui.shot("13-vente-facturee-390-clair")
    ui.page.mouse.wheel(0, -20000)
    ui.shot("14-vente-debut-390-clair")
    ui.ctx.close()


def sc_refus(browser):
    print("▶ vendeur2 · vente B sur téléphone (390, clair), puis refus de droits en français")
    ui = UI(browser, MOBILE, "light")
    ui.shot_code = "02d-code-verification-390-clair"
    ui.login("vendeur2")
    ui.shot("20-vendeur-accueil-390-clair")
    sale = drive_sale(ui, "Nouvelle vente pour le client comptoir : 1 VEL-002",
                      lambda t: "la caisse la valide" in t, "21-vente-390-clair")
    check("vente B jusqu'à la facture", sale and sale.startswith("DV"), sale or "")
    save_state(vente_b=sale)
    ui.ask(f"Valide la facture de la commande {sale}")
    err = ui.last().locator('section[role="alert"]')
    ok = err.count() > 0
    text = err.first.inner_text() if ok else ui.last().inner_text()
    check("refus : carte d'erreur", ok, text.replace("\n", " / ")[:160])
    check("refus : message clair en français", ok and "réservée à la caisse" in text and "{" not in text
          and "HTTP" not in text and "Traceback" not in text)
    ui.shot("22-refus-validation-390-clair")
    ui.resize(DESKTOP, "dark")
    ui.open_recent("Nouvelle vente pour le client comptoir")
    ui.page.get_by_role("article").last.scroll_into_view_if_needed()
    ui.shot("23-refus-validation-1440-sombre")
    ui.ctx.close()


def sc_caisse(browser, which, mode, viewport, theme, tag):
    sale = state().get(which)
    print(f"▶ caisse · validation et encaissement {mode} de {sale} ({viewport['width']}, {theme})")
    if not sale:
        return check(f"encaissement {mode}", False, "pas de vente à encaisser (lancer le scénario vente/refus)")
    ui = UI(browser, viewport, theme)
    ui.login("caisse")
    ui.shot(f"30-caisse-accueil-{tag}")
    invs, pays = payments_of(sale)
    if any(i.get("statusSelect") == 3 for i in invs) and not pays:
        # reprise : facture déjà validée lors d'un passage précédent, il ne reste que l'encaissement
        ui.ask(f"Où en est la commande {sale} ?")
        check("caisse : reprise, facture déjà validée", True)
    else:
        ui.ask(f"Valide la facture de la commande {sale}")
        card = confirmation_card(ui)
        if not check("caisse : aperçu de validation", card is not None):
            ui.shot(f"3x-caisse-echec-{tag}")
            return ui.ctx.close()
        ui.shot(f"31-caisse-validation-apercu-{tag}")
        card.get_by_role("button").first.click()
        ui.wait_turn()
    track = tracking(ui)
    if not check("caisse : facture validée, suivi « Paiement » en cours", track is not None and
                 "à encaisser" in track.inner_text()):
        ui.shot(f"3x-caisse-echec-{tag}")
        return ui.ctx.close()
    ui.shot(f"32-caisse-facture-validee-{tag}")
    track.get_by_role("button", name="Espèces" if mode == "espèces" else "MTN MoMo").click()
    ui.wait_turn()
    card = confirmation_card(ui)
    if not check(f"caisse : aperçu d'encaissement {mode}", card is not None):
        ui.shot(f"3x-caisse-echec-{tag}")
        return ui.ctx.close()
    ui.shot(f"33-caisse-encaissement-apercu-{tag}")
    before = ui.page.get_by_text("Oui, je confirme.", exact=True).count()
    card.get_by_role("button").first.dblclick()   # double-clic volontaire : un seul envoi attendu
    ui.wait_turn()
    sent = ui.page.get_by_text("Oui, je confirme.", exact=True).count() - before
    check("double-clic : un seul « Oui, je confirme. » envoyé", sent == 1, f"{sent} envoi(s)")
    track = tracking(ui)
    check("caisse : vente terminée (suivi 5/5)", track is not None and "Vente terminée" in track.inner_text())
    ui.shot(f"34-caisse-encaisse-{tag}")
    invs, pays = payments_of(sale)
    check("Axelor : un seul paiement sur la facture", len(pays) == 1,
          f"{len(pays)} paiement(s) · {', '.join(p.get('paymentMode.name') or '?' for p in pays)}")
    check("Axelor : mode de paiement", pays and (("Esp" in (pays[0].get("paymentMode.name") or "")) if mode == "espèces"
                                                 else ("MTN" in (pays[0].get("paymentMode.name") or ""))))
    check("Axelor : facture soldée", invs and float(invs[0].get("amountRemaining") or 0) == 0,
          invs[0].get("invoiceId") if invs else "")
    save_state(**{f"facture_{which}": invs[0].get("invoiceId") if invs else None})
    ui.ctx.close()


def sc_gerant(browser):
    print("▶ gérant · ventes du jour et bénéfice (1440 sombre, puis 390 clair)")
    ui = UI(browser, DESKTOP, "dark")
    ui.login("gerant")
    ui.ask("Combien on a vendu aujourd'hui ?")
    chiffres = ui.last().locator('section[aria-label="Ventes"]')
    check("gérant : carte des ventes du jour", chiffres.count() == 1)
    ui.shot("40-gerant-ventes-1440-sombre")
    ui.ask("Quel bénéfice ce mois-ci ?")
    check("gérant : carte du bénéfice", ui.last().locator('section[aria-label="Bénéfice"]').count() == 1)
    ui.shot("41-gerant-benefice-1440-sombre")
    ui.resize(MOBILE, "light")
    ui.shot("42-gerant-accueil-390-clair")
    ui.open_recent("Combien on a vendu aujourd'hui")
    ui.shot("43-gerant-benefice-390-clair")
    ui.ctx.close()


def sc_admin(browser):
    print("▶ admin · état de l'installation (1440 clair, puis 390 sombre)")
    ui = UI(browser, DESKTOP, "light")
    ui.login("admin")
    ui.shot("50-admin-accueil-1440-clair")
    ui.ask("Où en est l'installation ?")
    card = ui.last().locator("section").filter(has_text="Installation de")
    ok = card.count() == 1
    check("admin : carte de progression", ok, card.first.inner_text().split("\n")[1] if ok else "")
    ui.shot("51-admin-installation-1440-clair")
    ui.resize(MOBILE, "dark")
    ui.open_recent("Où en est l'installation")
    ui.shot("52-admin-installation-390-sombre")
    ui.ctx.close()


def sc_reporting(b):
    """Reportings sans écriture : point du gérant (ordinateur et téléphone), aperçu d'une commande fournisseur
    annulé, clôture de caisse, et vendeur sans boutons d'action."""
    print("▶ gérant · reportings (1440, sombre puis 390, clair)")
    ui = UI(b, DESKTOP, "dark")
    ui.login("gerant")
    p = ui.page
    p.get_by_role("button", name="Reportings", exact=True).click()
    expect(p.get_by_role("heading", name="L'essentiel")).to_be_visible(timeout=30_000)
    check("gérant : indicateurs du jour", p.locator("[data-kpi]").count() == 4, f"{p.locator('[data-kpi]').count()} indicateurs")
    check("gérant : marge visible", p.locator('[data-kpi="marge"]').count() == 1)
    ui.shot("60-gerant-reporting-1440-sombre")
    cmd = p.get_by_role("button", name="Commander").first
    if cmd.count():
        cmd.click()
        dlg = p.get_by_role("dialog")
        choix = dlg.get_by_role("button", name=re.compile("Fournisseur local"))
        choix.or_(dlg.get_by_text(re.compile("demandée"))).first.wait_for(timeout=30_000)
        if choix.count():
            choix.click()
        expect(dlg.get_by_text(re.compile("demandée"))).to_be_visible(timeout=30_000)
        check("gérant : aperçu de commande fournisseur", dlg.get_by_role("button", name="Commander").count() == 1)
        ui.shot("61-gerant-commande-apercu-1440-sombre")
        dlg.get_by_role("button", name="Annuler").click()
    ui.resize(MOBILE, "light")
    p.get_by_role("button", name="Ouvrir le menu").click()
    p.get_by_role("button", name="Reportings", exact=True).click()
    expect(p.get_by_role("heading", name="L'essentiel")).to_be_visible(timeout=30_000)
    over = p.evaluate("document.documentElement.scrollWidth - window.innerWidth")
    check("gérant : pas de débordement sur téléphone", over <= 0, f"{over} px")
    ui.shot("62-gerant-reporting-390-clair")
    ui.ctx.close()

    print("▶ caisse · clôture (390, sombre)")
    ui = UI(b, MOBILE, "dark")
    ui.login("caisse")
    p = ui.page
    p.get_by_role("button", name=re.compile("Reportings")).first.click()
    expect(p.get_by_role("heading", name="L'essentiel")).to_be_visible(timeout=30_000)
    clo = p.get_by_role("button", name="Clôturer").first
    if clo.count():
        clo.click()
        p.get_by_label("Espèces comptées dans la caisse").fill("1000")
        check("caisse : écart de caisse calculé", p.get_by_text(re.compile("Écart de|La caisse est juste")).count() == 1)
        ui.shot("63-caisse-cloture-390-sombre")
    else:
        check("caisse : bouton Clôturer", False, "absent (aucun encaissement en espèces aujourd'hui ?)")
    ui.ctx.close()

    print("▶ vendeur2 · reportings sans action (1440, clair)")
    ui = UI(b, DESKTOP, "light")
    ui.login("vendeur2")
    p = ui.page
    p.get_by_role("button", name="Reportings", exact=True).click()
    expect(p.get_by_role("heading", name="L'essentiel")).to_be_visible(timeout=30_000)
    n = p.get_by_role("button", name=re.compile(r"^(Transférer|Commander)")).count()
    check("vendeur : ni transfert ni commande proposés", n == 0, f"{n} bouton(s)")
    check("vendeur : pas de marge", p.locator('[data-kpi="marge"]').count() == 0)
    ui.ctx.close()


SCENARIOS = {
    "ecrans": sc_ecrans,
    "vente": sc_vente,
    "refus": sc_refus,
    "caisse_mtn": lambda b: sc_caisse(b, "vente_a", "MTN", DESKTOP, "light", "1440-clair"),
    "caisse_especes": lambda b: sc_caisse(b, "vente_b", "espèces", MOBILE, "dark", "390-sombre"),
    "gerant": sc_gerant,
    "admin": sc_admin,
    "reporting": sc_reporting,
}


def wait_axelor(max_s=600):
    """Attend qu'Axelor réponde (il peut redémarrer pendant les tests) avant de lancer un scénario."""
    import requests

    url = (ENV.get("AXELOR_URL") or "http://localhost:8080").rstrip("/") + "/ws/public/app/info"
    t0 = time.time()
    while time.time() - t0 < max_s:
        try:
            if requests.get(url, timeout=10).status_code == 200:
                if time.time() - t0 > 5:
                    print(f"    Axelor de nouveau disponible après {time.time() - t0:.0f} s", flush=True)
                return True
        except requests.RequestException:
            pass
        time.sleep(5)
    return False


def main():
    names = sys.argv[1:] or list(SCENARIOS)
    t0 = time.time()
    with sync_playwright() as pw:
        # Chromium le plus léger possible : Axelor est arrêté par le Codespace quand la mémoire manque (8 Go)
        browser = pw.chromium.launch(args=["--renderer-process-limit=1", "--disable-gpu",
                                           "--disable-dev-shm-usage", "--js-flags=--max-old-space-size=192"])
        for n in names:
            wait_axelor()
            try:
                SCENARIOS[n](browser)
            except Exception as e:  # un scénario qui casse n'arrête pas les suivants
                check(f"scénario {n}", False, f"{type(e).__name__}: {str(e)[:300]}")
        browser.close()
    ok = sum(1 for r in RESULTS if r[1])
    print(f"\n{ok}/{len(RESULTS)} vérifications passées en {time.time() - t0:.0f} s")
    sys.exit(0 if ok == len(RESULTS) else 1)


if __name__ == "__main__":
    main()
