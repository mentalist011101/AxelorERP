# Axelor ERP – Déploiement du groupe

Instance partagée d'**Axelor Open Suite 9** (Community Edition) avec PostgreSQL 16, conteneurisée avec Docker.
Projet : analyse, conception et implémentation d'une solution de gestion de la chaîne de production d'une entreprise commerciale.

## Contenu du dépôt

| Fichier | Rôle |
|---|---|
| `docker-compose.yml` | Axelor + PostgreSQL (version d'Axelor figée) |
| `.env.example` | Modèle de configuration (le vrai `.env` n'est jamais versionné) |
| `.devcontainer/devcontainer.json` | Configuration du GitHub Codespace |
| `scripts/init-env.sh` | Crée `.env` avec un mot de passe PostgreSQL aléatoire |
| `scripts/start.sh` | Démarre Axelor (lancé automatiquement dans le Codespace) |
| `scripts/backup.sh` / `scripts/restore.sh` | Sauvegarde et restauration de la base et des fichiers joints |
| `docker-compose.prod.yml` + `Caddyfile.example` | Déploiement sur un vrai serveur avec HTTPS |

## 1. Première mise en route (GitHub Codespaces)

1. Sur GitHub : **Settings → Codespaces → Default idle timeout → 240 minutes**.
2. Sur ce dépôt : **Code → Codespaces → Create codespace on main** (machine 2 cœurs / 8 Go).
3. Attendre l'ouverture de l'éditeur. Axelor démarre tout seul.
4. Suivre le premier démarrage (environ 10 min) dans le terminal :
   ```bash
   docker compose logs -f app
   ```
   C'est prêt quand apparaît `Server startup in [...] milliseconds`.
5. Onglet **Ports** → clic droit sur 8080 → **Port Visibility → Public** (si ce n'est pas déjà fait), puis copier l'URL.
6. Se connecter avec `admin` / `admin` et **changer immédiatement le mot de passe**.

## 2. Séances de travail

- **Ouvrir** : github.com/codespaces → **…** → **Start codespace**. Axelor redémarre automatiquement (1 à 3 min).
- **Partager** : envoyer l'URL du port 8080 au groupe (vérifier qu'il est bien en *Public*).
- **Fermer** : github.com/codespaces → **…** → **Stop codespace**, pour économiser le quota (60 h/mois).

Chaque membre a son propre compte Axelor (créé par l'administrateur).

## 3. Sauvegardes

```bash
bash scripts/backup.sh
```
Puis télécharger les fichiers de `backups/` (clic droit → *Download*).
Un Codespace inutilisé pendant 30 jours est supprimé : sauvegarder régulièrement.

Restaurer :
```bash
bash scripts/restore.sh backups/axelor-db-AAAAMMJJ-HHMM.dump backups/axelor-data-AAAAMMJJ-HHMM.tar.gz
```

## 4. Migration vers un serveur (VPS)

Sur un serveur Ubuntu 24.04 avec Docker installé :

```bash
git clone <url-du-depot> axelor-erp && cd axelor-erp
bash scripts/init-env.sh
cp Caddyfile.example Caddyfile        # puis y mettre le nom de domaine (ou ":80")
# copier ici le dossier backups/ téléchargé depuis le Codespace
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d postgres
bash scripts/restore.sh backups/<fichier>.dump backups/<fichier-data>.tar.gz
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

Garder la **même version d'Axelor** (`AXELOR_VERSION` dans `.env`) que celle de la sauvegarde.
Sur le serveur, n'ouvrir que les ports 22, 80 et 443 dans le pare-feu.

## Commandes utiles

| Action | Commande |
|---|---|
| État des conteneurs | `docker compose ps` |
| Logs d'Axelor | `docker compose logs -f app` |
| Mémoire utilisée | `docker stats --no-stream` |
| Arrêter / relancer | `docker compose stop` / `docker compose start` |
| Tout effacer, **base comprise** | `docker compose down -v` ⚠️ |
