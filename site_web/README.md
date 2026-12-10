# Site vitrine DLEC

Site statique qui présente le catalogue de DLEC (tiré de l'ERP Axelor) et fait commander par WhatsApp. Il est construit par un agent Claude Code autonome, suivant `INSTRUCTIONS.md`.

## Contenu du dossier

| Chemin | Rôle |
| --- | --- |
| `INSTRUCTIONS.md` | Brief complet de l'agent : contexte, fonctions, qualité, méthode en 4 agents, livraison |
| `RETOURS.md` | Retours de Luciano, traités par l'agent à chaque tour |
| `config/boutique.json` | Coordonnées publiques (WhatsApp, TikTok…), à compléter |
| `data/catalogue.sample.json` | Catalogue d'exemple (11 articles) |
| `data/catalogue.json` | Catalogue réel, produit par le script d'export (absent tant qu'il n'a pas tourné) |
| `scripts/export_catalogue.py` | Export Axelor → JSON public, avec liste blanche de champs |
| `app/` | Le site (créé par l'agent) |
| `docs/` | Inspiration, critiques, validation, crédits des images (créés par les agents) |

Les quatre sous-agents sont dans `/.claude/agents/site-*.md`. Déploiement : Vercel, en ligne sur https://dlec-site-vitrine.vercel.app (import Git, voir plus bas), GitHub Pages via `/.github/workflows/site-web-pages.yml` (https://mentalist011101.github.io/AxelorERP/), ou Render via `/render.yaml`.

## Déployer sur Vercel

**Site en ligne : https://dlec-site-vitrine.vercel.app**

Ce projet Vercel est importé depuis le fork `serenanicole/AxelorERP`, branche `site-web`, avec
le Root Directory `site_web/app`. Vercel ne suit que le fork : pour redéployer après un push sur
`mentalist011101/AxelorERP`, ouvrir le fork sur GitHub, branche `site-web`, puis cliquer sur
**Sync fork → Update branch**. Vercel redéploie alors automatiquement.

Le déploiement se fait depuis le navigateur, sans la CLI Vercel. La configuration est dans
`app/vercel.json` (site statique Vite, sortie `dist`, adresses sans `.html`). Pour refaire
l'import (depuis le fork ou depuis le dépôt principal) :

1. Sur vercel.com : **Add New… → Project**, puis **Import** du dépôt GitHub `AxelorERP`
   (autoriser l'application Vercel sur ce dépôt si elle le demande).
2. **Root Directory** : `site_web/app`. Laisser cochée l'option qui inclut les fichiers situés
   hors de ce dossier (*Include files outside the root directory in the Build Step*, active par
   défaut) : le build lit `site_web/data/` et `site_web/config/`.
3. **Framework Preset** : Vite (détecté ; les commandes viennent de `vercel.json`).
   Ne pas définir `VITE_BASE` : sur Vercel, le site est servi à la racine (`/`).
4. **Environment Variables** : `SITE_URL` = l'adresse Vercel du site, par exemple
   `https://dlec.vercel.app/`. Elle sert à l'image d'aperçu WhatsApp (`og:image`) et au sitemap.
   Au premier import, l'adresse n'est pas encore connue : déployer une fois, copier l'adresse
   attribuée, ajouter `SITE_URL`, puis **Redeploy**.
5. Après la création : **Production Branch** = `site-web` (dans **Settings → Git**, ou
   **Settings → Environments → Production → Branch Tracking** selon l'interface), puis redéployer la
   dernière version de `site-web` (onglet **Deployments**). Chaque push sur `site-web` redéploie
   ensuite le site ; les autres branches et les pull requests reçoivent une adresse d'aperçu.

Routage : Vercel sert d'abord les fichiers du build ; `cleanUrls` fait répondre `/catalogue` et
`/article/VEL-001` par `catalogue.html` et `article/VEL-001.html` (titre et aperçu propres à
chaque page) ; toute autre adresse répond avec le code 404 et affiche la page
« Page introuvable » du site.

## Démarrer (binôme)

1. Cloner le dépôt public https://github.com/mentalist011101/AxelorERP (ou ouvrir un Codespace), puis passer sur la branche `site-web`. Pour pousser, il faut être ajouté comme collaborateur.
2. Lancer Claude Code à la racine du dépôt.
3. Lui donner ce message :

> Lis `site_web/INSTRUCTIONS.md` en entier, puis `site_web/RETOURS.md`. Réalise le site en suivant la méthode de la section 4 : sous-agents `site-inspiration`, `site-developpeur`, `site-critique` et `site-validateur`, en boucle jusqu'à ce que le validateur accepte. Ensuite, pousse sur `site-web`, vérifie le déploiement GitHub Pages et ouvre la pull request vers `main` avec le lien du site en tête. Travaille en autonomie ; ne t'arrête que pour un blocage que tu ne peux pas lever seul, et explique-le dans la PR.

## Mettre à jour le catalogue réel

Depuis le Codespace du projet, où Axelor tourne et où `axelor_scripts/.env` existe :

```bash
python site_web/scripts/export_catalogue.py --dry-run   # contrôle
python site_web/scripts/export_catalogue.py             # écrit data/catalogue.json
git add site_web/data/catalogue.json && git commit -m "site: catalogue à jour" && git push
```

Le push redéploie le site automatiquement.

## Construire et tester en local

Depuis `site_web/app/` :

```bash
npm ci
VITE_BASE=/AxelorERP/ npm run build     # même base que GitHub Pages
VITE_BASE=/AxelorERP/ npm run preview   # même VITE_BASE que le build, sinon page blanche
npm run lint && npx tsc --noEmit && npm run test:types
```

- **`npm run preview` doit recevoir la même `VITE_BASE` que le build.** Sans elle, le serveur
  d'aperçu sert `index.html` à la place des fichiers JS et de la police : la page reste blanche.
- **Sous Git Bash (Windows)**, préfixer les commandes par `MSYS_NO_PATHCONV=1`
  (`MSYS_NO_PATHCONV=1 VITE_BASE=/AxelorERP/ npm run build`) : sinon Git Bash convertit
  `/AxelorERP/` en chemin Windows (`C:/Program Files/Git/AxelorERP/`) et les liens sont faux.
- `npm run test:types` vérifie le choix du dessin d'après le nom et la famille de l'article
  (`app/tests/object-types.cases.json`). Le build affiche aussi, pour chaque article, le visuel
  retenu (`[dlec]   VEL-104 « Siège vélo enfant » → motif de la famille`) : à relire après chaque
  mise à jour du catalogue réel.
