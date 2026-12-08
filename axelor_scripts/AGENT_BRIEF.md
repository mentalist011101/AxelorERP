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
