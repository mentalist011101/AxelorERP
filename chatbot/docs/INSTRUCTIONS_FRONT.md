# Front du chatbot DLEC : instructions pour l'agent

Objectif : une application web de chat, sur ordinateur et sur téléphone, branchée sur les outils de `chatbot/dlec_tools/`. Elle doit être **démontrable le 14/12**. La maquette validée par Luciano est dans `chatbot/docs/maquette/`, en six fichiers `.dc.html` : lis-les comme des pages HTML et reproduis-en la structure, les contenus et les comportements.

| Maquette | Écran |
| --- | --- |
| `Main.dc.html` | ordinateur, thème sombre : question du gérant, carte de chiffres, suggestions ↳ |
| `Vente.dc.html` | ordinateur : vente en conversation, carte de devis à confirmer, carte de suivi en 5 étapes |
| `Admin.dc.html` | ordinateur : installation par l'admin, étape à confirmer, progression en 7 étapes |
| `Accueil.dc.html` | téléphone, thème clair : écran d'accueil avec l'orbe |
| `MobileHome.dc.html` | téléphone : « Bonjour, Paul », alerte, 4 tuiles, historique |
| `MobileChat.dc.html` | téléphone : conversation, carte de stock, réponse vocale |

## Décisions de Luciano (à respecter)

1. **Deux thèmes, sombre et clair**, avec un bouton pour basculer, mémorisé dans le navigateur. Par défaut : sombre sur ordinateur, clair sur téléphone (selon la largeur, puis le choix de l'utilisateur). Une seule application responsive, pas deux.
2. **L'orbe** (dégradé rose, violet et orange, avec deux yeux blancs) est l'avatar de l'assistant **partout** : écran d'accueil, en-tête, à côté de chaque réponse, et un état « réfléchit » légèrement animé pendant les appels d'outils. L'animation est coupée si `prefers-reduced-motion`.
3. **Pas d'esthétique « générée par IA » :**
   - **Icônes :** une vraie bibliothèque d'icônes, cohérente, **Phosphor Icons** (`@phosphor-icons/react`, licence MIT), dans un seul style (Regular, Bold pour l'actif). Aucune icône dessinée à la main en SVG, aucun emoji dans l'interface. N'importe que les icônes utilisées, pour garder un paquet léger.
   - **Typographie :** pas d'Inter ni de Space Grotesk (les polices de la maquette, devenues des marqueurs de « design IA »). Utilise **General Sans** (Fontshare, gratuite pour un usage commercial), auto-hébergée en woff2 avec deux graisses (400, 600), et des chiffres tabulaires (`font-variant-numeric: tabular-nums`) pour les montants. Si General Sans pose problème, prends **IBM Plex Sans**, et dis pourquoi dans le rapport.
   - **Pas de clichés :** pas de dégradés en fond de page, de lueurs, de bordure gauche colorée sur les cartes, ni d'étincelles « IA ». Le seul dégradé autorisé est celui de l'orbe.
4. **Couleurs de la maquette :**
   - violet d'action `#7C6CFF` sur fond sombre, `#6C5CE7` sur fond clair ;
   - vert pour ce qui est fait (`#3FCF8E` sur sombre) ;
   - orange pour ce qui attend un accord (`#F5A55A` sur sombre) ;
   - contraste AA partout. Vérifie les gris en thème clair.

## Architecture

```
chatbot/web/
  server/   FastAPI : connexion, conversation, boucle agent, flux SSE
  app/      Vite + React + TypeScript + Tailwind (la même pile que le site vitrine)
```

### Back (`chatbot/web/server/`)

- **Réutilise, sans les dupliquer,** `dlec_tools/` : `UserSession`, `registry.schemas` et `pour_role`, `ConfirmationGuard`, et le prompt système de `agent_cli.py`. Sors-le dans une fonction partagée.
- **Connexion :** `POST /api/login {username, password}`.
  - Le serveur ouvre une `UserSession` Axelor et la garde **côté serveur**, associée à un cookie de session `HttpOnly`, `SameSite=Strict`.
  - Le mot de passe n'est **jamais** stocké, ni renvoyé, ni journalisé, ni gardé dans le navigateur.
  - `POST /api/logout`.
  - Une session expire après 8 h d'inactivité.
- **Double authentification (obligatoire pour DLEC) :** `UserSession.login()` n'envoie aujourd'hui que l'identifiant et le mot de passe à `/callback`. Si l'utilisateur a activé le code TOTP, la connexion du chatbot échouera.
  - Étudie dans le code d'AOP 8.2.3 (`axelor-open-platform`, `MFAService` et le flux de `/callback`) comment Axelor demande et vérifie le code.
  - Ajoute à `UserSession` et à `POST /api/login` une seconde étape `{code}` : code TOTP, ou code de secours.
  - Dans le front, prévois un écran « Code de vérification » après le mot de passe.
  - Teste avec un compte qui a la 2FA active (active-la sur `vendeur2` par l'API ou dans l'interface, en gardant le secret uniquement dans `.env` pour Playwright).
  - Si Axelor ne permet pas de vérifier le code par l'API, **arrête-toi et rapporte** : ne contourne jamais la 2FA.
- **Conversation :** `POST /api/chat {conversation_id, message}` renvoie un flux **SSE** d'évènements :
  - `status` : libellé lisible d'un appel d'outil en cours (table de libellés en français, par exemple `ventes_du_jour` → « Lecture des ventes et encaissements du jour ») ;
  - `card` : un résultat d'outil transformé en carte (format ci-dessous) ;
  - `text` : la réponse du modèle, en morceaux ;
  - `suggestions` : 2 ou 3 questions de suite ;
  - `done` et `error`.
- **Une `ConfirmationGuard` par conversation.**
  - Un clic sur « Confirmer » d'une carte envoie le message `Oui, je confirme.` : la règle « aperçu avant le dernier message de l'utilisateur » s'applique donc telle quelle.
  - « Annuler » envoie `Non, annule.`
- **LLM :** fournisseur choisi par `.env` (`LLM_PROVIDER`, comme `agent_cli`). Groq pour développer, Anthropic le jour de la démo. Rien n'est codé en dur.
- **Historique :** les conversations sont gardées en mémoire côté serveur, plus un fichier SQLite pour la liste des « Récents » (titre, date, utilisateur). Le titre est la première question, coupée à 40 caractères.

### Les cartes : du résultat d'outil à l'affichage

Le serveur transforme le JSON des outils en cartes typées. Le modèle ne les invente pas : il les commente.

| Outil | Carte |
| --- | --- |
| `ventes_du_jour`, `marge_periode`, `meilleures_ventes` | **chiffres** : grille label → valeur, comme `Main.dc.html` |
| `stock_article` | **stock** : barres par emplacement, alerte « stock faible » ou « rupture » |
| `articles_en_rupture`, `factures_impayees`, `rechercher_article`, `rechercher_client`, `mouvements_stock` | **liste** compacte (8 lignes, puis « Voir tout ») |
| tout résultat avec `a_confirmer: true` | **confirmation** : titre, lignes, total, pastille orange « À confirmer », boutons Confirmer, Modifier, Annuler, comme `Vente.dc.html` |
| `detail_commande` et chaque outil d'écriture réussi sur une vente | **suivi de vente** : 5 étapes (devis, commande, livraison, facture, paiement), l'étape en cours en orange, et le bouton de la prochaine action |
| `etat_installation`, `appliquer_etape`, `simuler_installation` | **progression d'installation** : 7 étapes, comme `Admin.dc.html` |
| `{"erreur": …}` | **message d'erreur** sobre, avec le texte d'Axelor reformulé |

Un bouton d'une carte (« Valider la sortie », « Voir le stock »…) envoie un message en langage naturel qui correspond à l'action. Il n'appelle jamais un outil directement depuis le navigateur.

### Front (`chatbot/web/app/`)

- **Écrans :** connexion, accueil mobile (orbe et « Commencer »), conversation, et barre latérale sur ordinateur (« Nouvelle conversation », « Rechercher », raccourcis, « Récents », l'utilisateur et son rôle en bas).
- **Raccourcis et tuiles selon le rôle :**
  - vendeur : Stock, Nouvelle vente, Ventes du jour ;
  - caisse : Factures à encaisser, Encaisser ;
  - gérant : Ventes, Stock, Bénéfice ;
  - admin : État de l'installation, Installer une société.
- **Zone de saisie :** micro avec la reconnaissance vocale du navigateur (Web Speech API, `fr-FR`), affiché seulement si elle est disponible. Envoi avec Entrée, nouvelle ligne avec Maj+Entrée.
- **Réponse :** texte en flux, actions copier et lire à voix haute (`speechSynthesis`, `fr-FR`), suggestions ↳ cliquables.
- **Accessibilité :** de vrais `<button>`, `aria-label` sur les boutons qui n'ont qu'une icône, focus visible, zones tactiles d'au moins 44 px, une région `aria-live` pour la réponse.
- **Budget :** JS ≤ 250 Ko gzip, premier affichage rapide en 4G, aucune police ni icône chargée en entier.

## Sécurité (non négociable)

- **Aucune clé** (LLM, API Axelor) n'arrive au navigateur. Le serveur ne sert que le build du front et `/api`.
- **Le chatbot ne se connecte jamais avec la clé admin :** toujours avec le compte de l'utilisateur.
- **CORS fermé** (même origine), limite de 30 messages par minute et par session, entrées limitées à 2 000 caractères.
- **Journaux :** ni mot de passe, ni jeton, ni contenu de facture. Seulement les noms d'outils, les durées et les erreurs.
- **Rien de secret dans le dépôt,** qui est public.

## Lancement et démo

- `chatbot/web/README.md` : installation, `.env`, et une commande unique pour lancer serveur et front (le build est servi par FastAPI), sur le port 8090 du Codespace, port **privé**.
- **Mémoire :** le Codespace a 8 Go, et Axelor en utilise déjà beaucoup. Le serveur du chatbot doit rester léger. Pendant les tests, ne lance pas Chromium en même temps qu'une validation lourde d'Axelor.

## Tests et rapport

1. **Playwright, à 1440 et 390 px de large, dans les deux thèmes**, avec des captures dans `chatbot/web/docs/captures/` :
   - connexion vendeur2, vente complète en conversation (devis, confirmer, livraison, facture) ;
   - connexion caisse, encaissement MTN ;
   - connexion gérant, ventes du jour et bénéfice ;
   - connexion admin, état de l'installation.
2. **Vérifie qu'un « Confirmer » n'exécute qu'une seule fois,** et qu'un double-clic ne crée pas deux paiements : le bouton se désactive dès le clic.
3. **Un seul rapport final :** captures, écarts avec la maquette (et pourquoi), poids du build, et ce qui reste à faire avant le 14/12.
