# Brief pour l'agent du Codespace — scripts Axelor (projet DLEC)

## Contexte

Projet de TP ERP (ENSPY, Thème 5) : configurer Axelor Open Suite 9.0.20 (plateforme 8.2.3) pour DLEC, commerce de Yaoundé qui importe et revend des articles neufs (vélos, électroménager, électronique, vaisselle, meubles, articles bébé). Axelor tourne dans ce Codespace avec Docker Compose (services `app` et `postgres`).

Objectif : charger la configuration et les données **par scripts via l'API REST** plutôt qu'à la main, de façon reproductible. Les résultats sont relus par Luciano et par un autre assistant qui suit l'analyse : chaque étape se termine par un rapport en Markdown à copier tel quel.

## Règles

1. **Sauvegarde avant toute écriture** : `bash scripts/backup.sh`, puis noter le nom des fichiers créés (`ls backups/`).
2. **Dry-run d'abord.** Un script n'écrit qu'avec `--apply`, et seulement après qu'un dry-run est propre.
3. **Ne jamais afficher, journaliser ni commiter la clé d'API.** Elle est dans `.env` (ignoré par Git).
4. **Ne rien supprimer** et ne pas toucher à la configuration comptable, aux utilisateurs ni aux droits par script à ce stade.
5. **S'arrêter à la première erreur** et la rapporter mot pour mot, sans contournement improvisé.
6. Ne pas modifier le code d'Axelor ni le `docker-compose.yml`.

## Étapes

### 0. Installation

```bash
cd axelor_scripts
pip install -r requirements.txt
cp .env.example .env   # Luciano y colle la clé d'API (Préférences → Clés API)
```

Vérifier `AXELOR_URL` : en principe `http://localhost:8080`. Si l'application est servie sous un chemin (ex. `/axelor-erp`), l'ajouter à l'URL.

### 1. Reconnaissance (lecture seule)

```bash
python 00_discover.py
```

À rapporter : le contenu de `discovery/REPORT.md`.

Puis, dans `discovery/fields_*.json`, vérifier pour chaque nom de `FIELDS` et chaque valeur de `SELECT` de `01_seed_reference.py` :
- que le champ existe sur le modèle (Product, Partner, StockLocation, Unit, ProductCategory) ;
- les valeurs possibles des champs de sélection (`typeSelect`, `partnerTypeSelect`, `productTypeSelect`, `costTypeSelect`) ;
- les champs obligatoires qui manquent dans les données envoyées.

Corriger `FIELDS` / `SELECT` en conséquence et rapporter **la liste des corrections**.

### 2. Données de référence

```bash
python 01_seed_reference.py                 # dry-run
bash scripts/backup.sh                      # avant d'écrire
python 01_seed_reference.py --apply --only units,categories,locations
python 01_seed_reference.py --apply --only partners
python 01_seed_reference.py --apply --only products
```

Prérequis : la société « DLEC TEST » existe et a sa configuration comptable (sinon la création des partenaires échoue avec « Veuillez configurer les informations comptables… »). Si c'est le cas, s'arrêter et le signaler.

À rapporter : chaque fichier `reports/seed_*.md`, puis une vérification dans l'interface (nombre d'articles visibles dans Ventes → Articles & Prestations, emplacements dans Stock → Emplacement de stock).

## Ce qu'on attend en retour

Un message unique contenant :
1. le rapport de reconnaissance ;
2. les corrections apportées à `FIELDS` / `SELECT` ;
3. les rapports de chargement (dry-run puis apply) ;
4. les erreurs éventuelles, mot pour mot ;
5. les noms des fichiers de sauvegarde.

## Référence API

- Authentification : en-tête `API-KEY: <clé>` sur chaque requête.
- Recherche : `POST /ws/rest/<modèle>/search` avec `{"fields": [...], "data": {"criteria": [{"fieldName": "...", "operator": "=", "value": ...}], "operator": "and"}}`.
- Création : `PUT /ws/rest/<modèle>` avec `{"data": {...}}`.
- Mise à jour : `POST /ws/rest/<modèle>/<id>` avec `{"data": {"id": ..., "version": ..., ...}}`.
- Champs d'un modèle : `GET /ws/meta/fields/<modèle>`.
- Relation : `{"id": <id>}`.

## Mise à jour du kit

Copier les nouveaux fichiers **par-dessus** le dossier existant (ne pas le supprimer) pour garder `.env`, `discovery/` et `reports/`.

### 3. Stock de départ (`02_stock_initial.py`)

```bash
python 02_stock_initial.py --discover   # lecture seule
```
Vérifier `FIELDS` et `SELECT` en tête du script avec le rapport (noms des champs de Inventory et InventoryLine, valeur « Annuel » de typeSelect, valeur « Brouillon » de statusSelect, champs obligatoires des lignes). Corriger si besoin et rapporter les corrections. Signaler aussi les inventaires existants : un inventaire « En cours » bloque les mouvements de son emplacement.

```bash
python 02_stock_initial.py              # dry-run
bash scripts/backup.sh                  # sauvegarde
python 02_stock_initial.py --apply      # après accord de Luciano
python 02_stock_initial.py              # doit n'afficher que EXISTE / LIGNE EXISTE
```

Le script crée seulement les inventaires en brouillon et leurs lignes. Luciano les valide ensuite dans l'interface : Planifier, Démarrer, Terminer, Valider. Ne pas tenter d'appeler ces actions par l'API.

À rapporter : le rapport `--discover`, les corrections, le dry-run, les rapports d'écriture, les sauvegardes, les erreurs mot pour mot.

### 4. Lot 1 : mise en place de la société (`03_discover_setup.py`, `04_setup_company.py`)

Données : `config/config_dlec.json` (modes de paiement, 6 groupes, masquage du prix d'achat et de la marge par rôle, 8 utilisateurs).

```bash
python 03_discover_setup.py            # lecture seule
```
Comparer `FIELDS` et `SELECT` en tête de `04_setup_company.py` avec le rapport :
- noms des champs de Group, Role, MetaPermission (et de ses règles), User, PaymentMode ;
- valeur « encaissement » de `inOutSelect` ;
- champs à masquer signalés INTROUVABLE : retrouver leur vrai nom dans `discovery/fields_*.json` et corriger `config/config_dlec.json`.
Rapporter toutes les corrections.

```bash
python 04_setup_company.py             # dry-run
bash scripts/backup.sh
python 04_setup_company.py --apply --only payment_modes,groups
python 04_setup_company.py --apply --only meta_permissions,roles
python 04_setup_company.py --apply --only users
python 04_setup_company.py             # doit n'afficher que INCHANGÉ / DÉJÀ RATTACHÉ / VÉRIFIÉ
```

Vérifications après écriture :
1. **Mot de passe.** Se connecter dans un navigateur privé avec `vendeur1` et `DEFAULT_USER_PASSWORD`. Si la connexion échoue, c'est probablement que le mot de passe envoyé par l'API n'a pas été chiffré : le signaler sans contourner. On passera alors par « Générer un mot de passe » dans l'interface.
2. **Masquage.** Avec `vendeur1`, ouvrir un article et un devis : le prix d'achat et la marge ne doivent pas apparaître.

Écritures dans Axelor uniquement après accord de Luciano. Ne jamais afficher les mots de passe.

### 5. Double authentification (application ou e-mail, au choix de l'utilisateur)

Axelor gère nativement les deux méthodes. Rien n'est à développer, et l'activation reste faite par chaque utilisateur dans ses préférences : elle ne se scripte pas, puisqu'il faut scanner un QR code ou recevoir un code.

1. **Application (TOTP)** : rien à configurer côté serveur. Luciano la teste lui-même.
2. **E-mail** : Axelor doit savoir envoyer des e-mails. Chercher, sans rien modifier :
   - si l'envoi passe par un compte e-mail défini dans l'application (modèle EmailAccount, menu de configuration des comptes e-mail) ;
   - ou par les propriétés `mail.smtp.*` de `axelor-config.properties`, ou par des variables d'environnement du service `app` dans `docker-compose.yml`.
   Rapporter ce qui existe déjà et ce qu'il faudrait renseigner. Ne pas modifier `docker-compose.yml` ni redémarrer les services sans accord. Les identifiants SMTP seront dans `.env` (SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD), jamais dans Git.
3. Rapporter s'il existe un réglage administrateur pour **imposer** la double authentification à un groupe.


### 6. Décisions du 30/11 (après la reconnaissance du lot 1)

- `git restore` des 4 fichiers supprimés : **autorisé**. Puis abandonner ta modification locale de `config/config_dlec.json` (`git restore axelor_scripts/config/config_dlec.json`) et faire `git pull` : la version poussée reprend toutes tes corrections (champs de coût, `typeSelect` 5 pour Espèces).
- **Comptes utilisateurs : option (a).** `04_setup_company.py` reprend les 7 comptes `red@…` par leur ancien nom (`previous_name`) et corrige identifiant, groupe et société. Les mots de passe sont conservés. Seul `vendeur2` est créé.
- **Le compte administrateur de Luciano ne doit pas être touché** : vérifier dans le dry-run qu'il n'apparaît pas.
- **E-mail :** section `--only email_account`, à lancer seulement quand SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD et SMTP_FROM sont dans `.env`. Ensuite, dans l'interface, ouvrir le compte e-mail et le valider ou le tester. Les adresses e-mail des utilisateurs se renseignent dans `config/config_dlec.json` (champ `email`), puis on relance `--only users`.
- Ordre : dry-run complet, rapport, puis accord de Luciano, sauvegarde et `--apply` section par section comme indiqué en section 4.

### 7. Permissions par groupe (30/11, après le test de vendeur2 : barre latérale vide)

Les groupes `dlec_*` n'avaient aucune permission : Axelor ne montrait donc aucun menu. Nouvelle section `permissions` dans `04_setup_company.py`, pilotée par `config.permissions` :
- lecture de tout `com.axelor.*` pour les 6 groupes ;
- droits complets sur `com.axelor.apps.*` pour le Gérant ;
- écriture et création par domaine : ventes, stock, facturation, achats, partenaires, messages et documents.

1. Avec `03_discover_setup.py` ou `discovery/fields_Permission.json`, vérifier les noms des champs de Permission : `object`, `canRead`, `canWrite`, `canCreate`, `canRemove`, `canExport`. Les corriger dans la config si besoin.
2. Dry-run de `--only permissions`, puis accord de Luciano, puis sauvegarde et `--apply --only permissions`.
3. Refaire le test `vendeur2` (API et interface) : menus visibles, prix d'achat et marge masqués, devis brouillon possible.
4. Si les menus restent vides alors que les permissions sont en place, regarder si les menus (MetaMenu) sont limités à des groupes (champ `groups`), et le rapporter sans rien modifier.

### 8. Menus par domaine (30/11, menus réservés au rôle Admin)

Nouvelle section `menus` de `04_setup_company.py`, pilotée par `config.menu_roles`. Elle crée un rôle par domaine (`dlec-menu-ventes`, `-stock`, `-achats`, `-facturation`, `-comptabilite`), l'ajoute au champ `roles` du menu racine et de tous ses sous-menus (en gardant le rôle Admin), puis donne ce rôle aux groupes concernés.

1. Vérifier que les noms des menus racine de la config existent : `sc-root-sale`, `stock-root`, `sc-root-purchase`, `invoice-root`, `account-root`. Signaler aussi les menus utiles à un vendeur qui seraient hors de ces arbres, par exemple les clients ou les articles, s'ils sont ailleurs.
2. Dry-run de `--only menus` et rapport (nombre de menus à ouvrir par rôle). Pas d'`--apply` sans accord.
3. Après l'apply : test Playwright de `vendeur2` (menu latéral, puis création d'un devis depuis le menu Ventes), et de `magasinier` si son mot de passe est connu.

Limites connues, à ne pas corriger :
- le masquage par MetaPermission ne vaut que pour l'interface, pas pour l'API REST ;
- l'historique d'une fiche affiche les anciennes valeurs d'un champ masqué.

### 9. Configurations des modules par script (08/12)

Nouveau script `05_module_configs.py`, piloté par `config.module_configs`. Il remplace la création manuelle des fiches Ventes, Achats, Stock et Supply chain de la société (onglet Configurations de la fiche Société). Il crée aussi les emplacements virtuels DLEC (Clients, Fournisseurs, Inventaire), sans lesquels un mouvement de stock ou un inventaire ne peut pas être validé.

1. `python 05_module_configs.py --discover` : rapporter les champs obligatoires de chaque modèle, les champs qui pointent vers des emplacements, les fiches existantes (et de quelle société), et la liste de `StockLocation.typeSelect`.
2. Si un nom de champ de `module_configs.stock` n'existe pas, ou si un champ obligatoire n'a pas de valeur, proposer la correction de la config (s'inspirer d'une fiche existante d'une autre société, par exemple la société de démonstration). Vérifier que la valeur « virtuel » de `typeSelect` est bien 3.
3. Dry-run, rapport, accord de Luciano, sauvegarde, puis `--apply`. Relancer un dry-run : tout doit être INCHANGÉ.
4. Test : en `vendeur2`, créer un devis pour un client avec un article. Rapporter l'erreur exacte s'il y en a une (attendu : la configuration comptable des articles peut encore manquer tant que l'import SYSCOHADA et les familles comptables ne sont pas faits).

### 10. Comptabilité par script et console d'installation (08/12)

**`06_accounting.py`** fait sans l'interface ce que fait le bouton « Importer le plan » de la configuration comptable (code lu dans les sources d'AOS 9.0.20, `AccountingConfigTemplateController.installChart`) :
- envoie `accounting/SYSCOHADA_DLEC.zip` (`POST /ws/files/upload`) et crée le modèle de plan `SYSCOHADA_DLEC` ;
- le rattache à la configuration comptable de la société, en import complet (`isImportAccountChartOnly = false`) ;
- lance l'action `action-method-account-config-install-chart` par `POST /ws/action` ;
- compte les comptes, journaux et taxes créés. Si la société a déjà des comptes, l'import est sauté.

`--only families` crée ensuite les familles comptables (MARCH : 701/601, SERV : 706/605, TVA 19,25 %) et les affecte aux articles (préfixe `SRV-` → SERV, le reste → MARCH).

**`04_setup_company.py`** a une nouvelle section `company` : elle crée la société (nom, code, devise XAF) si elle n'existe pas. Sans effet sur DLEC TEST, qui existe.

**`dlec_setup.py`** est une console qui enchaîne toutes les étapes : 04 → 01 → 05 → 06 chart → 06 families → 02. Pour chaque étape : simulation, résumé, confirmation, sauvegarde avant la première écriture (`scripts/backup.sh`), écriture, puis nouvelle simulation de contrôle.

À faire :
1. `git pull`, puis `python 06_accounting.py --discover` et `python 05_module_configs.py --discover`. Rapporter les deux.
2. `python dlec_setup.py --status`. Rapporter l'état de chaque étape.
3. Ne pas lancer d'écriture : Luciano lance lui-même `python dlec_setup.py` dans le terminal. Rester disponible pour analyser une erreur (journaux : `docker compose logs app --since 10m | grep -iE "import|error|exception"`).
4. Le ZIP contient maintenant aussi les séquences de gestion de la société (devis DV, commandes fournisseurs CF, inventaires INV, mouvements MI, BL, BR). Si `--discover` montre que DLEC TEST a déjà une séquence `saleOrder`, `inventory` ou de mouvement de stock, le signaler avant tout import : deux séquences pour le même document gêneraient la numérotation.
5. Si l'import SYSCOHADA échoue : rapporter le message exact et les lignes du journal serveur, sans corriger le ZIP au hasard.

### 11. Mode autonome : corriger et tester jusqu'au bout (09/12)

Luciano t'autorise à **corriger toi-même les scripts** et à enchaîner les tests sans repasser par lui à chaque erreur, dans les limites ci-dessous. Le but est d'arriver en une seule session à une chaîne complète, installée uniquement par les scripts.

#### Ce que tu peux faire seul

- Modifier `axelor_scripts/` (scripts, `config/`, `data/`, `axelor_api.py`), puis commiter et pousser sur `claude/scripts-axelor`. Un commit par correction, avec un message qui dit le symptôme et la cause.
- Lancer `dlec_setup.py --all --yes --backup-done` **après** :
  1. une sauvegarde (`bash scripts/backup.sh`) ;
  2. une simulation dont chaque ligne s'explique par la correction en cours.
- Créer, puis annuler si besoin, **tes propres** documents de test (devis, commandes, factures en brouillon, livraisons).
- Te connecter avec les comptes DLEC dont le mot de passe est dans `.env`.

#### Règle de correction

Toute correction passe **par les scripts**, jamais par une saisie dans l'interface ni par du SQL. Ainsi, une installation neuve en bénéficie. Avant d'écrire un champ, vérifie avec `/ws/meta/fields/<modèle>` et, au besoin, avec le code source d'AOS 9.0.20 (`github.com/axelor/axelor-open-suite`, tag `v9.0.20`) :
- les champs obligatoires ;
- les validations des `*Repository.save` ;
- les modèles d'adresse.

Corrige toute la classe d'erreur d'un coup : par exemple, tous les champs exigés par un modèle, pas seulement le premier signalé.

#### Arrête-toi et demande à Luciano

- avant de changer des droits, des groupes ou des rôles ;
- avant de changer un choix comptable (comptes, taxes, journaux) ;
- avant de supprimer ou d'annuler une donnée que tu n'as pas créée toi-même ;
- quand la même erreur résiste à 3 tentatives ;
- quand la correction suppose une information sur DLEC que tu n'as pas (adresse réelle, numéro de contribuable, etc.). Dans ce cas, mets une valeur neutre et signale-la.

#### Tests à faire passer, dans l'ordre

| # | Test | Compte | Attendu |
| --- | --- | --- | --- |
| T0 | `dlec_setup.py --status` | admin | les 6 étapes « en place » |
| T1 | Vente comptoir : devis P0001 + 1 VEL-001 → finaliser → confirmer → BL réalisé | vendeur2 | DV26…, BL26…, stock Boutique −1 |
| T2 | Facture de T1 (ou facture #1 de DV260002) → validation → paiement espèces | caisse | FC26…, facture « Payée » ; écritures VTE (411 / 701 / 4431) et CAI (571 / 411) |
| T3 | Même vente, paiement **MTN MoMo** | vendeur2 puis caisse | paiement sur le journal MOB, compte 551 |
| T4 | Achat : commande fournisseur 5 × VEL-001 → réception → facture fournisseur → paiement | gérant (ou le compte qui a les droits ; le dire) | CF26…, BR26…, FF26…, stock Réserve +5 ; écritures ACH (601 / 4452 / 401) |
| T5 | Masquage : `vendeur2` ouvre VEL-001 et une commande | vendeur2 | prix d'achat, coût et marge **invisibles** dans l'interface |
| T6 | Avertissements serveur pendant T1 à T4 | — | plus de « Could not resolve VAT liability » ; aucune exception |
| T7 | Rejeu : `dlec_setup.py --status` | admin | tout « en place », rien à faire |

Un test qui échoue sur un **refus de droits** voulu (par exemple vendeur2 qui valide une facture) n'est pas un bug. Note-le comme « séparation des rôles vérifiée » et passe au compte prévu.

#### Rapport final, un seul

1. Le tableau T0 à T7, avec pour chacun ✓ ou ✗, les numéros de documents et les montants.
2. La liste des commits, avec pour chacun le symptôme et la cause.
3. La liste des **valeurs que l'interface remplit seule et que l'API a dû recevoir des scripts**. Elle ira dans le rapport d'analyse.
4. Les valeurs neutres posées faute d'information (adresse, etc.).
5. Ce qui reste bloqué et la question précise pour Luciano.

### 12. Chatbot : outils de lecture et relevé des actions (09/12)

Le dossier `chatbot/` contient les 10 outils de lecture (`dlec_tools/lecture.py`), le serveur MCP et un agent en ligne de commande. Les **règles du mode autonome (section 11)** s'appliquent : tu corriges toi-même les noms de champs, les opérateurs et les valeurs de sélection, puis tu commites. Tu t'arrêtes pour tout ce qui touche aux droits.

1. **`chatbot/.env`** (jamais commité) : `AXELOR_URL` et `DLEC_USER`/`DLEC_PASSWORD`, en reprenant les comptes de `axelor_scripts/.env`. Pour `vendeur2`, mets le mot de passe que tu utilises dans Playwright.
2. **`tests/smoke.py`** pour **vendeur2, caisse, magasinier et gerant**, dans le conteneur Python. Attendu :
   - tous les outils répondent OK ;
   - pour les rôles autres que gérant, `marge_periode` renvoie « Information réservée au gérant » ;
   - aucune fuite de coût ou de marge ;
   - les chiffres correspondent aux tests T1 à T4 (ventes du jour, FC260002 payée, stock de VEL-001, etc.).
   - Si `/ws/app/info` ne donne pas le groupe, vérifie le repli par la fiche User. Si un rôle n'a pas le droit de lire sa propre fiche, signale-le, sans toucher aux droits.
3. **Si `LLM_API_KEY` est renseignée** (Luciano mettra une clé Groq) : `agent_cli.py --question` avec 5 questions en vendeur2 et 2 en gérant (« quel bénéfice ce mois-ci ? »). Rapporte les outils appelés et les réponses.
4. **Relevé des actions, pour les outils d'écriture.** Rejoue en Playwright, en enregistrant **chaque requête `POST /ws/action`** (nom de l'action, modèle, contexte envoyé, réponse) et chaque `/ws/rest` d'écriture :
   - création d'un devis avec une ligne (le calcul des totaux) ;
   - finalisation, puis confirmation ;
   - réservation (« Reserve all ») ;
   - réalisation de la livraison ;
   - génération de la facture, puis validation et ventilation ;
   - enregistrement d'un paiement (espèces) ;
   - création d'un client ;
   - planification, démarrage, fin et validation d'un inventaire.

   Écris le résultat dans `chatbot/docs/releve_actions.md` : pour chaque étape, l'ordre des appels, le corps minimal nécessaire et les champs du contexte qui comptent. Retire les mots de passe et les jetons.
5. **Un seul rapport :** les résultats de smoke.py par rôle, les réponses de l'agent si testé, le relevé, et les commits.

### 13. Chatbot : outils d'écriture (09/12)

`chatbot/dlec_tools/ecriture.py` contient 8 outils d'écriture, construits à partir de ton relevé :
- `creer_client`, `creer_devis`, `confirmer_commande`, `reserver_articles` ;
- `realiser_livraison`, `generer_facture`, `valider_facture`, `enregistrer_paiement`.

Ils rejouent les actions des boutons avec le mécanisme `save` / `pending` / `reload` (fonction `_button`). Chacun fonctionne en deux temps : un aperçu, puis l'exécution avec `confirmer=true`.

Règles du mode autonome (section 11). Tu peux corriger `ecriture.py` (noms d'actions, signaux, contexte, champs) et commiter. Les documents créés par les tests sont des documents de test.

1. Ajoute à `chatbot/.env` : `VENDEUR_USER` / `VENDEUR_PASSWORD` (vendeur2) et `CAISSE_USER` / `CAISSE_PASSWORD`.
2. Lance `python tests/flux_vente.py` : aperçu, puis confirmation de chaque étape, du devis au paiement MTN.
   - Corrige jusqu'à ce que tout passe.
   - Vérifie dans Axelor que les totaux, la TVA, le numéro DV, le BL réalisé, le numéro FC et les écritures sont identiques à ceux d'une vente faite dans l'interface.
   - **Points les plus incertains :**
     - le contexte `_parent` de la ligne dans `creer_devis` ;
     - le signal de confirmation (`confirmBtn`) ;
     - l'assistant de facturation dans `generer_facture` (modèle et contexte) ;
     - la création directe du paiement.
3. Teste `creer_client` (avec un téléphone), puis un devis pour ce client.
4. Teste un refus : `valider_facture` en vendeur2 doit renvoyer le message « réservée à la caisse ».
5. Avec Groq : `agent_cli.py`, en vendeur2. Joue une vente en conversation (« j'ai vendu une chaîne de vélo au client comptoir »). Vérifie que l'agent montre l'aperçu et **attend ton « oui »** avant chaque `confirmer=true`.
6. Un seul rapport : étapes OK ou KO, corrections, numéros des documents créés.

### 14. Chatbot : installation d'une société par conversation (10/12)

Nouveaux éléments :
- **`chatbot/dlec_tools/installation.py`** : 6 outils réservés au groupe admin.
  - `etat_installation`, `preparer_societe`, `definir_stock_initial` ;
  - `simuler_installation`, `appliquer_etape`, `valider_inventaires`.
- **Profils dans `dlec_setup.py`** : `--profil <p>` lit `config/config_<p>.json`, `data/reference_<p>.json` et `data/stock_initial_<p>.json`.
- **`preparer_societe`** crée ces trois fichiers à partir du modèle DLEC. Il suffixe par le code de la société :
  - les emplacements (« Boutique DEMO », « DEMO - Clients »…) ;
  - les partenaires ;
  - les comptes utilisateurs (`vendeur1.demo`…).

  Droits, plan comptable, configurations et articles restent identiques.
- **Le registre propose les outils selon le rôle** : admin = lecture + installation (16 outils) ; employés = lecture + écriture (18).

Règles du mode autonome (section 11). Tu peux corriger les scripts et les outils.

**Interdiction :** ne modifie aucune donnée de DLEC TEST, à part ce que la console fait déjà. Si une étape du profil `demo` touche une fiche de DLEC TEST (même emplacement, partenaire, utilisateur ou configuration), **arrête-toi avant d'écrire** et signale-le. C'est le point de vigilance principal.

1. **Mot de passe admin.** Luciano ajoute lui-même `ADMIN_USER` / `ADMIN_PASSWORD` dans `chatbot/.env`. Pour `agent_cli`, utilise `DLEC_USER=$ADMIN_USER`.
2. **Sans LLM**, en appelant les fonctions directement :
   1. `preparer_societe(nom="DLEC DEMO", code="DEMO")` ;
   2. `definir_stock_initial(profil="demo", emplacement="Boutique", articles="VEL-001:5, GEM-001:2")` ;
   3. `simuler_installation(profil="demo")` : vérifie ligne par ligne que rien ne vise DLEC TEST ;
   4. `bash scripts/backup.sh` ;
   5. `appliquer_etape`, étape par étape, dans l'ordre : societe, referentiel, modules, plan, familles, stock ;
   6. `valider_inventaires(profil="demo")` ;
   7. `etat_installation(profil="demo")`, qui doit afficher tout « en place ».
3. **Contrôle :** une vente complète dans DLEC DEMO avec `tests/flux_vente.py`, en `vendeur2.demo` et `caisse.demo`, sur « Client comptoir DEMO ». Mets leurs mots de passe dans `.env` comme pour les autres comptes. Vérifie que la numérotation et le stock sont propres à DLEC DEMO, et que DLEC TEST est inchangé (stock VEL-001, dernier numéro DV).
4. **Avec Groq, en admin**, sur un second profil (`code="DEMO2"`) : déroule l'installation en conversation. Vérifie que chaque `appliquer_etape` attend le « oui ».
5. **Un seul rapport :** étapes OK ou KO, corrections, ce qui a été partagé entre les deux sociétés (articles, groupes…) et si c'est acceptable.

### 15. Front du chatbot (10/12)

Le brief complet est dans **`chatbot/docs/INSTRUCTIONS_FRONT.md`**, et la maquette validée dans `chatbot/docs/maquette/` (six pages `.dc.html`). Règles du mode autonome (section 11).

Points clés :
- deux thèmes ;
- l'orbe comme avatar partout ;
- icônes **Phosphor** et police **General Sans**, rien de « généré par IA » ;
- les cartes sont construites par le serveur à partir des résultats d'outils ;
- jamais de clé ni de mot de passe dans le navigateur.

Si la section 14 (base vide) n'est pas finie, termine-la d'abord. Le front se teste sur la base reconstruite.

### 16. Refonte visuelle du front et derniers points (10/12)

Luciano trouve l'interface actuelle grossière. La nouvelle direction est validée : **`chatbot/docs/DESIGN.md`**, et la maquette de référence **`chatbot/docs/maquette/MainV3.dc.html`** (conversation, panneau de contexte, nouvelle zone de saisie). Mode autonome (section 11).

1. **Refonte complète** selon DESIGN.md, en thème sombre et en thème clair :
   - police Geist ;
   - graisses limitées à 400 et 500 ;
   - tableaux à fil ;
   - nouvelle saisie (commandes `/`, sélecteur de contexte, bouton d'envoi de 28 px) ;
   - panneau de contexte ;
   - ascenseurs personnalisés.

   La logique du serveur ne change pas, sauf ce qu'il faut pour le panneau de contexte (avec les mêmes outils filtrés par rôle).
2. **Consigne système du modèle :**
   - citer les documents par leur numéro officiel (DV, BL, FC), jamais par un identifiant interne (« #5 ») ;
   - ne jamais proposer ni conseiller une action que le rôle connecté ne peut pas faire (vendeur : pas de validation de facture ni d'encaissement, il oriente vers la caisse) ;
   - les suites possibles sont générées par des règles qui tiennent compte du rôle.
3. **Données de test :** annule DV260005 et DV260006 avec le motif « Erreur de saisie ». Termine la vente DV260002 : validation puis encaissement de la facture par la caisse.
4. **Modèle pour la démo :** prévois `LLM_PROVIDER=anthropic`, avec Gemini en secours. Luciano mettra lui-même la clé dans `.env`. En attendant, teste avec Gemini et Groq.
5. **Captures avant et après,** à 1440 et 390 px, dans les deux thèmes, dans `chatbot/web/docs/captures/v3/`. Puis la liste de contrôle de la section 4 de DESIGN.md.

Un seul rapport final.
