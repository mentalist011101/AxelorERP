"""Captures « avant / après » de la refonte V3 (DESIGN.md), même scénario des deux côtés.

Lancer (serveur du chatbot sur 8090) : bash chatbot/web/tests/run_e2e.sh --captures avant|apres
Sortie : chatbot/web/docs/captures/v3/<avant|apres>-NN-<écran>-<largeur>-<thème>.png
Une seule question au modèle par écran ; les autres largeurs et thèmes rechargent la même conversation
(le serveur la garde en mémoire), sans rappeler le modèle. Aucune écriture dans Axelor : l'aperçu de vente
n'est pas confirmé."""
import os
import sys

import e2e
from e2e import DESKTOP, MOBILE, UI, check

PREFIX = sys.argv[1] if len(sys.argv) > 1 else "apres"
OUT = os.path.join(e2e.ROOT, "chatbot", "web", "docs", "captures", "v3")
e2e.SHOTS = OUT
VIEWS = [(DESKTOP, "dark"), (DESKTOP, "light"), (MOBILE, "light"), (MOBILE, "dark")]


def tag(vp, theme):
    return f"{vp['width']}-{'sombre' if theme == 'dark' else 'clair'}"


def bottom(ui):
    """Montre la fin de la conversation (dernière réponse)."""
    ui.page.wait_for_timeout(300)
    if ui.page.locator("article").count():
        ui.page.locator("article").last.scroll_into_view_if_needed()


def panel(ui, name):
    """Après la refonte seulement : ouvre le panneau de contexte s'il existe (il s'ouvre de lui-même sur grand
    écran), attend sa fiche et le capture."""
    btn = ui.page.get_by_role("button", name="Afficher le panneau de contexte")
    if btn.count() and btn.first.is_visible():
        btn.first.click()
    aside = ui.page.locator('aside[aria-label="Contexte"]')
    if aside.count():
        ui.page.wait_for_function(
            "() => !document.querySelector('aside[aria-label=\"Contexte\"]')?.innerText.includes('Lecture dans Axelor')",
            timeout=30_000)
        ui.page.wait_for_timeout(300)
        ui.shot(f"{PREFIX}-{name}")


def each_view(ui, name, start):
    """Capture la conversation courante dans les 4 combinaisons, en partant de `start`."""
    order = VIEWS[VIEWS.index(start):] + VIEWS[:VIEWS.index(start)]
    for vp, theme in order:
        if (vp, theme) != start:
            ui.resize(vp, theme)
            ui.open_recent(ui.recent_title)
        bottom(ui)
        ui.shot(f"{PREFIX}-{name}-{tag(vp, theme)}")


def sc_connexion(browser):
    print("▶ connexion")
    for vp, theme in VIEWS:
        ui = UI(browser, vp, theme)
        ui.page.goto(e2e.BASE)
        if ui.mobile and ui.page.get_by_role("button", name="Commencer").count():
            ui.shot(f"{PREFIX}-00-accueil-{tag(vp, theme)}")
            ui.page.get_by_role("button", name="Commencer").click()
        ui.page.get_by_label("Identifiant").wait_for()
        ui.shot(f"{PREFIX}-01-connexion-{tag(vp, theme)}")
        ui.ctx.close()
    check("captures de connexion", True)


def sc_gerant(browser):
    print("▶ gérant : accueil, stock, ventes du jour, suivi d'une vente")
    ui = UI(browser, MOBILE, "light")
    ui.login("gerant")
    ui.shot(f"{PREFIX}-10-accueil-gerant-{tag(MOBILE, 'light')}")
    ui.ctx.close()
    ui = UI(browser, DESKTOP, "dark")
    ui.login("gerant")
    ui.shot(f"{PREFIX}-11-accueil-gerant-{tag(DESKTOP, 'dark')}")
    for n, (q, name) in enumerate([("Quel est le stock de VEL-001 ?", "stock"),
                                   ("Combien on a vendu aujourd'hui ?", "ventes"),
                                   ("Où en est la commande DV260007 ?", "suivi")]):
        ui.ask(q)
        bottom(ui)
        ui.shot(f"{PREFIX}-{12 + n}-{name}-{tag(DESKTOP, 'dark')}")
        if name == "stock":
            panel(ui, f"15-panneau-article-{tag(DESKTOP, 'dark')}")
        if name == "suivi":
            panel(ui, f"16-panneau-commande-{tag(DESKTOP, 'dark')}")
    ui.recent_title = "Quel est le stock de VEL-001"
    each_view(ui, "17-conversation-gerant", (DESKTOP, "dark"))
    ui.ctx.close()
    check("captures gérant", True)


def sc_caisse(browser):
    print("▶ caisse : factures à encaisser")
    ui = UI(browser, DESKTOP, "light")
    ui.login("caisse")
    ui.ask("Quelles factures restent à encaisser ?")
    ui.recent_title = "Quelles factures restent à encaisser"
    each_view(ui, "20-factures-caisse", (DESKTOP, "light"))
    ui.ctx.close()
    check("captures caisse", True)


def sc_vendeur(browser):
    print("▶ vendeur2 : aperçu d'une vente (non confirmée), commandes /")
    ui = UI(browser, DESKTOP, "dark")
    ui.login("vendeur2")
    composer = ui.page.locator("#composer")
    composer.fill("/")
    ui.page.wait_for_timeout(300)
    ui.shot(f"{PREFIX}-30-commandes-slash-{tag(DESKTOP, 'dark')}")
    composer.fill("")
    ui.ask("Nouvelle vente pour le client comptoir : 1 VEL-002")
    ui.recent_title = "Nouvelle vente pour le client comptoir"
    each_view(ui, "31-apercu-vente", (DESKTOP, "dark"))
    ui.ctx.close()
    check("captures vendeur", True)


SCENES = {"connexion": sc_connexion, "gerant": sc_gerant, "caisse": sc_caisse, "vendeur": sc_vendeur}

if __name__ == "__main__":
    from playwright.sync_api import sync_playwright

    os.makedirs(OUT, exist_ok=True)
    names = sys.argv[2:] or list(SCENES)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=["--renderer-process-limit=1", "--disable-gpu", "--disable-dev-shm-usage"])
        for n in names:
            e2e.wait_axelor()
            try:
                SCENES[n](browser)
            except Exception as ex:  # une scène qui casse n'arrête pas les suivantes
                check(f"scène {n}", False, f"{type(ex).__name__}: {str(ex)[:300]}")
        browser.close()
    ok = sum(1 for r in e2e.RESULTS if r[1])
    print(f"\n{ok}/{len(e2e.RESULTS)} scènes capturées")
    sys.exit(0 if ok == len(e2e.RESULTS) else 1)
