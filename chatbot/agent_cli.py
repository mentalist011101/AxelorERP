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
import os

from dotenv import load_dotenv

from dlec_tools.agent import MAX_TOOL_ROUNDS, client, system_prompt
from dlec_tools.registry import ConfirmationGuard, pour_role, schemas
from dlec_tools.session import open_session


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
    s = open_session(user, pwd)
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
