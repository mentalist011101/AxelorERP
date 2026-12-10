"""Chatbot DLEC en ligne de commande, avec n'importe quel LLM compatible OpenAI.

Sert à développer et tester le back sans dépenser de crédits Claude.
Fournisseur choisi dans .env :
  LLM_PROVIDER = groq | gemini | hf | openrouter | anthropic | custom
  LLM_API_KEY  = clé du fournisseur
  LLM_MODEL    = (facultatif) modèle, sinon celui par défaut du fournisseur
  LLM_BASE_URL = (custom seulement)
Utilisateur Axelor : DLEC_USER, DLEC_PASSWORD (ou demandés au lancement).

  python agent_cli.py
  python agent_cli.py --question "combien de vélos il me reste ?"
"""
import argparse
import getpass
import json
import os
from datetime import date

from dotenv import load_dotenv
from openai import OpenAI

from dlec_tools.registry import ConfirmationGuard, pour_role, schemas
from dlec_tools.session import UserSession

PROVIDERS = {
    "groq": ("https://api.groq.com/openai/v1", "openai/gpt-oss-120b"),
    "gemini": ("https://generativelanguage.googleapis.com/v1beta/openai/", "gemini-2.5-flash"),
    "hf": ("https://router.huggingface.co/v1", "Qwen/Qwen2.5-72B-Instruct"),
    "openrouter": ("https://openrouter.ai/api/v1", "meta-llama/llama-3.3-70b-instruct:free"),
    "anthropic": ("https://api.anthropic.com/v1/", "claude-sonnet-5-5"),
}
MAX_TOOL_ROUNDS = 6


def system_prompt(s):
    return (
        "Tu es l'assistant de gestion de DLEC COMPANY SARL (Yaoundé), connecté à l'ERP Axelor. "
        f"Tu parles à {s.user.get('name')} (rôle : {s.role}). Nous sommes le {date.today():%d/%m/%Y}. "
        "Réponds en français, brièvement, avec les chiffres exacts renvoyés par les outils ; "
        "n'invente jamais un chiffre, un article ou un client. Si un outil renvoie « erreur », explique-la simplement. "
        "Si plusieurs articles correspondent, demande lequel. Montants en FCFA. "
        "Ne révèle jamais de prix d'achat, de coût ou de marge si un outil ne te les a pas donnés. "
        "Pour toute action qui modifie quelque chose (client, devis, commande, livraison, facture, paiement) : "
        "appelle d'abord l'outil SANS confirmer, montre le résumé, attends un « oui » explicite de l'utilisateur, "
        "puis seulement rappelle l'outil avec confirmer=true. Ne confirme jamais de toi-même : "
        "un seul aperçu par réponse, puis tu t'arrêtes ; « oui » ne vaut que pour l'aperçu que tu viens de montrer. "
        "Enchaînement d'une vente : creer_devis → confirmer_commande → realiser_livraison → generer_facture ; "
        "puis la caisse : valider_facture → enregistrer_paiement. "
        + ("Installation d'une société (administrateur) : preparer_societe → definir_stock_initial (facultatif) → "
           "appliquer_etape dans l'ordre societe, referentiel, modules, plan, familles, stock (une étape à la "
           "fois, chacune avec aperçu puis « oui ») → valider_inventaires → etat_installation pour finir."
           if s.role == "admin" else "")
    )


def client():
    provider = os.environ.get("LLM_PROVIDER", "groq")
    base, model = PROVIDERS.get(provider, (os.environ.get("LLM_BASE_URL"), None))
    return OpenAI(base_url=base, api_key=os.environ["LLM_API_KEY"]), os.environ.get("LLM_MODEL") or model


def ask(llm, model, s, history, question, guard, verbose=True):
    guard.new_turn()  # un nouveau message de l'utilisateur : les aperçus déjà montrés peuvent être confirmés
    history.append({"role": "user", "content": question})
    for _ in range(MAX_TOOL_ROUNDS):
        r = llm.chat.completions.create(model=model, messages=history, tools=schemas(pour_role(s.role)), temperature=0.1)
        msg = r.choices[0].message
        history.append(msg.model_dump(exclude_none=True))
        if not msg.tool_calls:
            return msg.content
        for tc in msg.tool_calls:
            if verbose:
                print(f"  ↳ {tc.function.name}({tc.function.arguments})")
            history.append({"role": "tool", "tool_call_id": tc.id, "content": guard.call(s, tc.function.name,
                                                                                tc.function.arguments,
                                                                                pour_role(s.role))})
    return "Je n'ai pas réussi à répondre en un nombre raisonnable d'étapes."


def main():
    load_dotenv()
    ap = argparse.ArgumentParser()
    ap.add_argument("--question")
    args = ap.parse_args()
    user = os.environ.get("DLEC_USER") or input("Utilisateur Axelor : ")
    pwd = os.environ.get("DLEC_PASSWORD") or getpass.getpass("Mot de passe : ")
    s = UserSession(user, pwd)
    llm, model = client()
    print(f"Connecté : {s.user.get('name')} (rôle {s.role}) · modèle {model}")
    history = [{"role": "system", "content": system_prompt(s)}]
    guard = ConfirmationGuard()
    if args.question:
        print(ask(llm, model, s, history, args.question, guard))
        return
    while True:
        try:
            q = input("\nVous > ").strip()
        except (EOFError, KeyboardInterrupt):
            break
        if q in ("", "q", "quit", "exit"):
            break
        print(f"DLEC > {ask(llm, model, s, history, q, guard)}")


if __name__ == "__main__":
    main()
