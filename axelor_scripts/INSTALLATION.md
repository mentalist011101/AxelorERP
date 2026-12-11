# Installer DLEC sur une base Axelor vide

Procédure testée le 10/12/2026 sur Axelor Open Suite 9.0.20 (image `axelor/aos-ce:v9.0.20`). Elle ne demande aucune manipulation dans l'interface.

Les commandes se lancent depuis la racine du dépôt. Le Codespace n'a pas Python : chaque script tourne dans un conteneur `python:3.12-slim` jetable.

## Avant de commencer

`axelor_scripts/.env` contient au minimum :
- `AXELOR_URL` ;
- `DEFAULT_USER_PASSWORD` : mot de passe provisoire des nouveaux comptes ;
- les mots de passe des comptes de test, s'il y en a : `VENDEUR2_PASSWORD`, `CAISSE_PASSWORD`, `GERANT_PASSWORD`… Le compte reçoit ce mot de passe à sa création, sans changement obligatoire.

`chatbot/.env` contient `ADMIN_USER=admin`.

L'étape 2 écrit elle-même `ADMIN_PASSWORD` et `AXELOR_API_KEY`. Aucune de ces valeurs n'est jamais affichée, ni commitée.

## 1. Sauvegarde, puis base vide

```bash
bash scripts/backup.sh
bash scripts/reset-empty.sh        # répondre « oui »
```

Le script :
- efface la base et le volume des fichiers joints ;
- redémarre Axelor, qui recrée ses tables sans données de démonstration ;
- attend qu'Axelor réponde (5 minutes environ).

Le seul compte est alors `admin` / `admin`.

## 2. Mot de passe admin et clé d'API

```bash
docker run --rm --network host -u $(id -u):$(id -g) -e HOME=/tmp -v "$PWD":/r -w /r/axelor_scripts python:3.12-slim \
  sh -c "pip install -q --user -r requirements.txt >/dev/null 2>&1; python bootstrap_admin.py"
```

Le script remplace le mot de passe `admin` par un mot de passe aléatoire. Il l'écrit dans `chatbot/.env` et `axelor_scripts/.env`, sous `ADMIN_PASSWORD`.

Il crée ensuite une clé d'API admin, valable 90 jours (option `--key-days` pour changer la durée), et l'écrit dans `axelor_scripts/.env` sous `AXELOR_API_KEY`.

Pour faire tourner la clé plus tard, sans changer le mot de passe : `python bootstrap_admin.py --keep-password`.

Vérifiez aussi que le port 8080 du Codespace est **privé** : onglet Ports, visibilité « Private ».

## 3. Installation complète

```bash
bash scripts/backup.sh
docker run --rm --network host -u $(id -u):$(id -g) -e HOME=/tmp -v "$PWD":/r -w /r/axelor_scripts python:3.12-slim \
  sh -c "pip install -q --user -r requirements.txt >/dev/null 2>&1; python dlec_setup.py --all --yes --backup-done"
```

Les étapes s'enchaînent, chacune simulée puis écrite et vérifiée. Il faut compter 8 minutes environ.

| Étape | Ce qu'elle fait |
| --- | --- |
| applications | installe Supply chain et ses dépendances : Base, Comptabilité, Facturation, CRM, Ventes, Achats, Stock |
| societe | crée la société, sa configuration comptable vide, ses paramètres d'impression, les modes de paiement, les groupes, les droits, les menus et les utilisateurs |
| plan | importe le plan SYSCOHADA (taxes, journaux, comptes par défaut), puis crée l'exercice AF 2026 et ses 12 périodes |
| referentiel | crée les unités, les catégories, les emplacements, la condition IMM, les partenaires, les articles et les motifs d'annulation |
| modules | crée les configurations Ventes, Achats, Stock et Supply chain, règle les applications et crée les coûts par société des articles |
| familles | crée les familles comptables et les affecte aux articles |
| stock | crée les inventaires de départ, en brouillon |

## 4. Stock de départ

```bash
docker run --rm --network host -u $(id -u):$(id -g) -e HOME=/tmp -v "$PWD":/r -w /r/chatbot python:3.12-slim \
  sh -c "pip install -q --user -r requirements.txt >/dev/null 2>&1; python valider_inventaires.py"
```

Le script valide les inventaires Réserve et Boutique, puis affiche l'état : les 7 étapes doivent être « en place ». `python dlec_setup.py --status` donne la même vérification.

## 5. Tests de bout en bout

Dans `chatbot/`, avec la même commande `docker run` qu'à l'étape 4 :

- `python tests/flux_vente.py` : une vente comptoir complète (devis, commande, livraison, facture, validation, paiement MTN), en `vendeur2` puis `caisse` ;
- `python tests/flux_achat.py` : un achat complet (commande fournisseur, réception, facture, paiement), en `gerant`.

## Ce qui reste à faire à la main

Rien pour installer la société.

Ces choix sont fixés dans `config/config_dlec.json` ; à revoir si besoin :
- tout est en français :
  - `user_localization` (fr_FR) donne la langue de l'écran de chaque compte, admin compris ;
  - `applications.language` (fr) donne la langue des données importées à l'installation des applications (noms et préfixes des séquences par défaut, types de liens…). Elle ne compte qu'à l'installation : la changer ensuite demande de repartir d'une base vide ;
- l'exercice AF 2026 est un exercice civil. Pour 2027, ajouter une entrée dans `accounting.fiscal_years`, puis relancer l'étape plan ;
- les numéros de partenaire suivent la séquence française : la société elle-même prend T0001, et le client comptoir devient T0002.
