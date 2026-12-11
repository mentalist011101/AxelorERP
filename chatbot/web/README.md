# Front du chatbot DLEC

Une application web de chat, sur ordinateur et sur téléphone, branchée sur les outils de `chatbot/dlec_tools/`. La maquette validée est dans `chatbot/docs/maquette/` ; le brief dans `chatbot/docs/INSTRUCTIONS_FRONT.md`.

```
chatbot/web/
  server/   FastAPI : connexion, conversation, boucle agent, flux SSE, cartes
  app/      Vite + React + TypeScript + Tailwind
  tests/    Playwright (Python), à 1440 et 390 px, dans les deux thèmes
  docs/captures/   captures produites par les tests
```

## Lancer

Prérequis : Axelor démarré, et `chatbot/.env` rempli (`AXELOR_URL`, `LLM_PROVIDER`, `LLM_API_KEY`, voir `chatbot/.env.example`). Le front ne lit pas d'autre variable.

```bash
bash chatbot/web/run.sh --detach     # build du front + serveur en arrière-plan, sur http://localhost:8090
bash chatbot/web/run.sh              # pareil, au premier plan (Ctrl+C pour arrêter)
bash chatbot/web/run.sh --no-build   # relancer le serveur sans reconstruire le front
docker logs -f dlec-chat             # journaux (noms d'outils, durées, erreurs : rien d'autre)
```

Sans node ni python sur la machine, comme dans le Codespace, `run.sh` passe par des conteneurs jetables (`node:20-slim` pour le build, `python:3.12-slim` pour le serveur).

**Démarrage automatique :** dans le Codespace, `scripts/start.sh` lance le chatbot à chaque démarrage, après Axelor, dès que `chatbot/.env` existe. Il ne reconstruit le front que si le build manque ou si une source a changé depuis le dernier build.

**Port 8090 : privé.** Dans l'onglet Ports du Codespace, sa visibilité doit rester « Private ». Il est déclaré dans `.devcontainer/devcontainer.json` (« Chatbot DLEC ») et aucun script ne change sa visibilité.

On se connecte avec son compte Axelor (vendeur2, caisse, gerant, admin…) : le chatbot agit avec les droits de ce compte, jamais avec la clé admin.

### Design et police

Les règles sont dans `chatbot/docs/DESIGN.md` : maquette `docs/maquette/MainV3.dc.html` sur ordinateur  ; téléphone (prioritaire) décrit dans la section 0 (révisions du 11/12).
- **Polices** (toutes sous licence SIL OFL 1.1, redistribution permise, woff2 commités dans `app/src/assets/fonts/` avec leur licence, rien n'est téléchargé au build) :
  - **Google Sans** (variable 400 à 700, sous-ensemble latin), réglée sur `body`. Si elle manque : Google Sans Flex, puis la police système. « Google Sans » est une marque de Google, voir `TRADEMARKS-GoogleSans.md`.
  - **Space Grotesk** (400 à 700) via `font-display`, pour les gros chiffres et les rangs.
  - **Geist Mono** pour les codes.
- **Cartes :** classe `.card` et une teinte `tone-*` (`src/index.css`). Les couleurs sont des variables CSS redéfinies par thème.
- **Paramètres** (`src/settings.ts`, `components/SettingsDialog.tsx`) : thème, taille du texte, animations, contexte par défaut, Entrée envoie, suites, panneau automatique. Ils sont gardés dans le navigateur (`localStorage`, clé `dlec-settings` ; `dlec-theme` reste lu pour les tests). Le profil (`/api/me`) ajoute `security.mfa` et `assistant.providers` (nom du fournisseur et modèle, jamais de clé).

## Ce que fait le serveur

- **Connexion :** `POST /api/login`. La `UserSession` Axelor reste sur le serveur, liée à un cookie `HttpOnly`, `SameSite=Strict` (et `Secure` derrière HTTPS). Le mot de passe n'est ni stocké, ni renvoyé, ni journalisé. La session expire après 8 h sans activité. `POST /api/logout`.
- **Double authentification (2FA) :** si le compte a activé le code (application TOTP), le mot de passe juste ne suffit pas :
  - `POST /api/login` répond `{"step": "code", "methods": ["TOTP"]}` et pose un cookie d'attente `dlec_mfa` (HttpOnly, 5 min, limité à `/api/login`) ;
  - le front affiche l'écran « Code de vérification » ;
  - `POST /api/login {"code": "…"}` transmet à Axelor le code à 6 chiffres, ou un code de secours (`XXXX-XXXX`, minuscules et espaces acceptés) ;
  - 5 codes faux, ou 5 minutes d'attente, ramènent à l'écran du mot de passe ; les codes comptent dans les 10 tentatives de connexion par minute.

  Le chatbot fait vérifier le code par Axelor, par le même chemin que l'interface d'Axelor (`/callback?client_name=MfaClient`, voir `dlec_tools/session.py`). Rien n'est contourné. Avec la 2FA, une session Axelor expirée ne se rouvre pas toute seule : la conversation affiche « Reconnectez-vous ».
- **Conversation :** `POST /api/chat` renvoie un flux SSE :
  - `meta` : numéro et titre de la conversation ;
  - `status` : libellé de l'outil en cours (table dans `server/labels.py`) ;
  - `step` : le même outil terminé, avec sa durée (`ms`) : c'est la ligne de trace au-dessus de la réponse ;
  - `card` : résultat d'outil mis en carte par le serveur (`server/cards.py`) ;
  - `text` et `text_reset` : la réponse du modèle, en morceaux ;
  - `note` : une ligne discrète, par exemple « Commentaire indisponible » quand le modèle est saturé après une carte ;
  - `suggestions` : 2 ou 3 suites concrètes `{label, message, prefill?}` (« Vendre VEL-001 », « Encaisser FC260004 en espèces »), calculées par règles à partir du résultat du dernier outil et du rôle (`labels.suggestions`), sans appel au modèle et jamais hors des droits du rôle ;
  - `done` ou `error`.

  Le corps de la requête peut porter `context` (`boutique`, `reserve` ou `societe`) : c'est le sélecteur de la zone de saisie. Il est ajouté au message pour le modèle seulement (`[Contexte : Boutique]`).
- **Commandes `/` et Espace :** `GET /api/me` renvoie, selon le rôle, les commandes de la zone de saisie (`/vente`, `/encaisser`…, table `labels.COMMANDS`), les rubriques de la section « Espace » et les premières suggestions de l'accueil. `GET /api/home` donne les compteurs (articles à surveiller, factures à encaisser) et l'alerte de stock.
- **Panneau de contexte :** `GET /api/context?kind=article|commande&code=…` (`server/context.py`). La fiche est lue avec **les mêmes outils que la conversation, filtrés par rôle** (`registry.call` + `pour_role`) : `stock_article`, `rechercher_article`, `meilleures_ventes`, `mouvements_stock` pour un article ; `detail_commande` et le suivi de vente pour une commande. Aucun de ces outils ne renvoie de coût, de PMP ni de marge. Le lien « Ouvrir dans Axelor » n'apparaît que si `AXELOR_PUBLIC_URL` est défini dans `.env` (adresse d'Axelor vue du navigateur).
- **Confirmation :** une `ConfirmationGuard` par conversation. « Confirmer » envoie `Oui, je confirme.`, « Annuler » envoie `Non, annule.`. Un aperçu n'est exécuté qu'une fois : un second « oui » renvoie un nouvel aperçu. Une conversation n'accepte qu'une réponse à la fois (HTTP 409 sinon).
- **Reportings :** `GET /api/reporting?periode=jour|semaine|mois` (`server/reporting.py`) calcule « le point » de la période **sans le modèle**, avec la session de l'utilisateur. Les blocs dépendent du rôle (`ROLE_BLOCKS`), et la marge n'est lue que pour le gérant. Le résultat est gardé 60 s par session ; `&frais=1` relit tout. Les boutons d'action passent par `POST /api/actions` (`{tool, args, confirmer}`). Seuls `transferer_stock` et `commander_fournisseur` sont acceptés, avec leurs paramètres. Le premier appel donne l'aperçu, le second (`confirmer: true`) exécute. Une question posée depuis l'écran part avec le contexte `periode-<code>` : le serveur impose alors les dates de la période aux outils `meilleures_ventes`, `marge_periode` et `mouvements_stock`, sauf si la question nomme une autre période.
- **Historique :** les conversations sont en mémoire du serveur. La liste des « Récents » (titre, date, utilisateur) est dans `web/data/recents.sqlite3`, ignoré par git. Après un redémarrage, les titres restent, mais pas le contenu. `DELETE /api/conversations` (corbeille de « Récents », après confirmation) efface l'historique de l'utilisateur connecté, et seulement le sien.
- **Modèle :** le fournisseur vient de `.env` (`LLM_PROVIDER`), comme pour `agent_cli.py` : Groq pour développer, Anthropic le jour de la démo. Un fournisseur de secours est possible (`LLM_FALLBACK_PROVIDER`, par exemple `gemini` avec `GEMINI_API_KEY`) : si le principal refuse (quota HTTP 429, surcharge 5xx, réseau), la requête part aussitôt chez le secours, et le fournisseur qui a refusé est mis de côté une minute. Si les deux refusent, le serveur attend et réessaie, et l'interface affiche l'attente. Le journal note chaque refus (chiffres du quota seulement) et chaque réponse du secours.

  **Démo :** `LLM_PROVIDER=anthropic` et `LLM_API_KEY=<clé Anthropic>` (point d'accès compatible OpenAI d'Anthropic, modèle par défaut `claude-sonnet-5-5`, `LLM_MODEL` pour en changer), avec `LLM_FALLBACK_PROVIDER=gemini` et `GEMINI_API_KEY` en secours. Gemini 2.5 exige une `thought_signature` sur chaque appel d'outil rejoué : le serveur garde la sienne et, pour un appel fait par un autre fournisseur avant la bascule, envoie la valeur neutre documentée par Google (`skip_thought_signature_validator`).

### Les cartes

| Outil | Carte |
| --- | --- |
| `ventes_du_jour`, `marge_periode` | chiffres |
| `stock_article` | stock par emplacement, alerte « stock faible » ou « rupture » |
| `articles_en_rupture`, `factures_impayees`, `rechercher_article`, `rechercher_client`, `mouvements_stock`, `meilleures_ventes` | liste (8 lignes, puis « Voir tout ») |
| tout aperçu `a_confirmer` | confirmation : Confirmer, Modifier, Annuler |
| outils d'écriture d'une vente, `detail_commande` | suivi de la vente en 5 étapes, relu dans Axelor, avec le bouton de l'action suivante |
| `etat_installation`, `simuler_installation`, `appliquer_etape` | progression de l'installation (7 étapes) |
| `{"erreur": …}` | message d'erreur sobre : titre, texte d'Axelor reformulé, conseil |

Le bouton d'une carte envoie une phrase, par exemple « Réalise la livraison BL260003 ». Il n'appelle jamais un outil directement.

## Sécurité

- Aucune clé (LLM, API Axelor) n'arrive au navigateur : le serveur ne sert que le build et `/api`.
- Même origine seulement : pas de CORS, et l'en-tête `Origin` est vérifié sur les requêtes qui modifient. La politique CSP limite scripts et connexions au site lui-même.
- 30 messages par minute et par session ; 10 tentatives de connexion par minute et par adresse ; 2 000 caractères au plus par message.
- Journaux : noms d'outils, durées, erreurs (type seulement). Ni mot de passe, ni jeton, ni contenu de facture.

## Tests

```bash
bash chatbot/web/run.sh --detach
bash chatbot/web/tests/run_e2e.sh                  # tous les scénarios
bash chatbot/web/tests/run_e2e.sh vente refus      # seulement ceux-là
```

Scénarios, dans l'ordre :
- `ecrans` : accueil, connexion, mot de passe refusé ;
- dans `vente` et `refus`, vendeur2 se connecte avec le code de vérification (2FA) : le test le calcule à partir de `VENDEUR2_TOTP_SECRET`, rangé dans `chatbot/.env` et jamais dans le dépôt ;
- `vente` : vente A par vendeur2, à 1440 px ;
- `refus` : vente B par vendeur2 à 390 px, puis refus de validation de la facture ;
- `caisse_mtn` : encaissement MTN de la vente A, avec un double-clic sur « Encaisser » ;
- `caisse_especes` : encaissement en espèces de la vente B ;
- `gerant` : ventes du jour et bénéfice ;
- `admin` : état de l'installation.

Chaque conversation est ensuite rouverte dans l'autre largeur et l'autre thème, sans rappeler le modèle. Les tests vérifient dans Axelor qu'il n'y a qu'un paiement par facture. Le modèle ne répond pas mot pour mot pareil d'une fois à l'autre : les tests suivent les cartes, pas le texte.

Test HTTP de la connexion 2FA, sans navigateur : mauvais code, bon code, 5 essais, compte sans 2FA. Avec `--recovery`, il utilise un code de secours puis le retire de `.env`.

```bash
docker run --rm --network host -v "$PWD":/r -w /r python:3.12-slim \
  sh -c 'pip -q install requests && python chatbot/web/tests/login_2fa.py'
```

Pendant les tests, évitez de lancer en même temps une validation lourde d'Axelor (le Codespace n'a que 8 Go).
