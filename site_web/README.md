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

Les quatre sous-agents sont dans `/.claude/agents/site-*.md`. Déploiement : GitHub Pages via `/.github/workflows/site-web-pages.yml` (https://mentalist011101.github.io/AxelorERP/), ou Render en repli via `/render.yaml`.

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
