# Chatbot DLEC : gérer Axelor en langage naturel

« Combien de vélos il me reste ? », « Qu'est-ce qu'on a vendu aujourd'hui ? », « Qui me doit de l'argent ? »

## Architecture

```
utilisateur ──► agent (LLM au choix) ──► outils dlec_tools ──► API REST Axelor
                                           │  session de l'utilisateur : Axelor applique ses droits
                                           └─ filtrage des champs sensibles (prix d'achat, coût, marge)
```

- **`dlec_tools/`** : les outils, écrits une seule fois.
  - `session.py` : connexion avec le compte de l'utilisateur, et rôle déduit de son groupe DLEC.
  - `lecture.py` : les 10 outils de lecture.
  - `registry.py` : produit le schéma des outils pour le LLM et les exécute.
- **`mcp_server.py`** : les mêmes outils exposés en MCP, pour Claude Desktop ou tout autre client MCP.
- **`web/`** : le front (application de chat sur ordinateur et téléphone, serveur FastAPI). Voir `web/README.md`.
- **`dlec_tools/agent.py`** : prompt système et choix du fournisseur LLM, partagés par le front et `agent_cli.py`.
- **`agent_cli.py`** : l'agent en ligne de commande, avec n'importe quel LLM compatible OpenAI. On s'en sert pour développer sans dépenser de crédits Claude.
- **`tests/smoke.py`** : appelle chaque outil sans LLM, et vérifie l'absence de fuite.

## Outils de lecture

| Outil | Exemple |
| --- | --- |
| `rechercher_article` | « tu as des frigos ? » |
| `stock_article` | « combien de VEL-001 ? » (par emplacement) |
| `articles_en_rupture` | « qu'est-ce qui est en rupture ? » |
| `mouvements_stock` | « qu'est-ce qui est sorti cette semaine ? » |
| `ventes_du_jour` | « combien on a vendu aujourd'hui ? » |
| `meilleures_ventes` | « qu'est-ce qui se vend le mieux ce mois-ci ? » |
| `detail_commande` | « où en est DV260003 ? » |
| `factures_impayees` | « qui me doit de l'argent ? » |
| `rechercher_client` | « retrouve le client Kamga » |
| `marge_periode` | « quel bénéfice ce mois-ci ? » (**gérant seulement**) |
| `rechercher_fournisseur` | « quels fournisseurs on a pour les pneus ? » |
| `factures_fournisseur` | « la facture F-204 de ce fournisseur est-elle déjà saisie ? » (montants : gérant et compta) |
| `creer_facture_fournisseur` | « saisis cette facture fournisseur » (**gérant et compta**, aperçu puis confirmation) |

## LLM

Le fournisseur se choisit dans `.env`, et le code ne change pas.

| `LLM_PROVIDER` | Gratuit ? | Remarque |
| --- | --- | --- |
| `groq` | oui, sans carte bancaire | **conseillé pour le développement** : limites par minute et par jour |
| `gemini` | oui (Google AI Studio) | bon second choix |
| `openrouter` | modèles `:free` | quotas journaliers faibles |
| `hf` | environ 0,10 $ de crédit par mois | trop juste pour un agent qui appelle des outils |
| `anthropic` | non (clé d'API payante) | pour le jour de la soutenance |

## Lancer

```bash
cd chatbot
cp .env.example .env    # remplir DLEC_USER, DLEC_PASSWORD, LLM_PROVIDER, LLM_API_KEY
pip install -r requirements.txt
python tests/smoke.py                                         # outils, sans LLM
python agent_cli.py --question "combien de vélos il me reste ?"
python agent_cli.py                                           # conversation
```

Sans Python dans le Codespace, la même chose passe par le conteneur jetable, comme pour `axelor_scripts`.

## Double authentification (2FA)

Les comptes Axelor peuvent avoir le code de vérification (application TOTP). Le chatbot le fait vérifier par Axelor, par le même chemin que l'interface d'Axelor (voir `dlec_tools/session.py`) : rien n'est contourné.

- **Front web :** écran « Code de vérification » après le mot de passe ; un code de secours marche aussi (voir `web/README.md`).
- **`agent_cli.py` et les scripts de `tests/` :** `open_session()` demande le code au clavier. Pour les tests automatiques seulement, le code est calculé à partir de `<COMPTE>_TOTP_SECRET` dans `.env` (jamais dans le dépôt).
- **Limite : `mcp_server.py` ne marche pas avec un compte qui a la 2FA.** Le client MCP lance le serveur sans terminal : il ne peut pas lui donner de code. Au démarrage, le serveur s'arrête alors (code de sortie 1) avec ce message sur la sortie d'erreur : « dlec-axelor : Le compte … a la double authentification : lancez ce script dans un terminal pour saisir le code. » Mettre dans `DLEC_USER` un compte sans 2FA, avec les droits voulus, pour utiliser le serveur MCP.
- Avec la 2FA, une session Axelor expirée ne se rouvre pas toute seule : il faut se reconnecter avec un nouveau code.
