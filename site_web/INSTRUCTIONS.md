# Site vitrine DLEC — instructions pour l'agent Claude Code

Tu travailles en autonomie sur le site vitrine e-commerce de **DLEC COMPANY SARL**, commerce de Yaoundé qui importe et revend des articles neufs : vélos et pièces, gros électroménager, électronique, vaisselle, meubles et décoration, articles pour bébés et enfants. Le site présente le catalogue tiré de l'ERP Axelor et fait commander via WhatsApp (et TikTok plus tard). Il n'y a **pas de paiement en ligne**.

Lis ce fichier en entier avant de commencer, puis `site_web/RETOURS.md` : les retours de Luciano y sont prioritaires sur tout le reste.

---

## 1. Contexte technique (à ne pas changer)

- Axelor Open Suite 9.0.20 tourne dans un GitHub Codespace privé. Il n'est **pas joignable** depuis Internet ni depuis GitHub Pages.
- Le site est donc **statique**. Il lit un fichier JSON produit au moment du build, jamais l'API d'Axelor depuis le navigateur. Aucune clé d'API ne doit jamais se retrouver dans le site, dans le dépôt ou dans un log.
- Données :
  - `site_web/data/catalogue.sample.json` : catalogue d'exemple (11 articles, 6 familles), à utiliser tant qu'Axelor n'est pas joignable ;
  - `site_web/data/catalogue.json` : catalogue réel, produit par `python site_web/scripts/export_catalogue.py` quand on a accès à Axelor (Codespace du projet, avec `axelor_scripts/.env`). Le site doit utiliser `catalogue.json` s'il existe, sinon `catalogue.sample.json`. Les deux ont le même format ;
  - `site_web/config/boutique.json` : nom, ville, numéro WhatsApp, liens TikTok et Facebook. **Les champs vides sont normaux** (Luciano les remplira) : le site doit rester propre quand ils sont vides (boutons masqués ou désactivés avec un libellé clair, jamais un lien cassé).
- Format d'un article : `code`, `name`, `category` (code de famille), `price` (entier, FCFA), `availability` (`en_stock`, `stock_faible`, `sur_commande`, `inconnu`), `image` (null pour l'instant), `description` (souvent null).
- **Ne jamais afficher** ni ajouter au JSON : prix d'achat, coût, marge, quantité exacte, fournisseur. Le script d'export a une liste blanche ; ne la contourne pas.

## 2. Ce qu'il faut construire

**Stack imposée :** Vite + React + TypeScript + Tailwind CSS + Motion (Framer Motion), dans `site_web/app/`. Pas de backend. Build statique dans `site_web/app/dist/`, base d'URL configurable par `VITE_BASE` (sur GitHub Pages : `/AxelorERP/`).

**Pages et fonctions :**
1. **Accueil** : héros fort (promesse de la boutique, CTA « Voir le catalogue » et « Commander sur WhatsApp »), familles de produits en cartes illustrées, sélection d'articles, bloc de réassurance (articles neufs, livraison, paiement à la livraison ou Mobile Money, conseil par WhatsApp), pied de page avec coordonnées.
2. **Catalogue** : grille d'articles, filtres par famille, recherche instantanée, tri (prix, nom), badge de disponibilité, prix au format `85 000 FCFA`.
3. **Fiche article** : nom, famille, prix, disponibilité, description si présente, quantité, « Ajouter au panier », « Commander directement sur WhatsApp ».
4. **Panier** (tiroir latéral ou page) : lignes, quantités modifiables, total, champs facultatifs nom et quartier, bouton **« Commander sur WhatsApp »** qui ouvre `https://wa.me/<numero>?text=<message>` avec un message pré-rempli lisible (liste des articles avec code, quantité, prix, total, nom et quartier). Panier conservé dans `localStorage`.
5. **TikTok / Facebook** : liens vers les profils dans l'en-tête ou le pied de page, uniquement s'ils sont renseignés.
6. **États** : catalogue vide, recherche sans résultat, article « sur commande » (commande possible, avec la mention), numéro WhatsApp absent.

**Images :** il n'y a pas encore de photos produits. Fais un système d'illustration par famille (SVG ou composition CSS soignée, cohérente avec la charte) et prévois l'emplacement `site_web/app/public/produits/<code>.webp` : si le fichier existe, il remplace l'illustration. N'utilise **aucune image de marque, aucun logo ni aucune photo copiée d'un autre site**. Les photos libres de droits (Unsplash, Pexels) sont permises pour le héros ou les familles, en notant source et licence dans `site_web/docs/credits.md`.

**Langue :** tout en français, ton direct et chaleureux, vouvoiement.

## 3. Exigences de qualité

- **Mobile d'abord** : la majorité des clients viennent de WhatsApp et TikTok sur téléphone. Tester à 360, 390, 768, 1024 et 1440 px de large.
- **Réseau lent** : JavaScript initial ≤ 200 Ko compressé, images en `loading="lazy"`, polices limitées (2 familles maximum, `font-display: swap`), pas de bibliothèque lourde inutile.
- **Design de niveau international** : la référence n'est pas « un bon site local » mais les boutiques primées (Awwwards, CSS Design Awards…) et les sites des grandes marques des familles vendues par DLEC. Direction artistique tirée de la recherche d'inspiration (étape 1), typographie hiérarchisée, grille régulière, espacements cohérents (échelle de 4 ou 8 px), une couleur d'accent, micro-animations utiles (survol, ajout au panier, apparition au défilement) qui respectent `prefers-reduced-motion`.
- **Accessibilité** : contrastes WCAG AA, navigation clavier complète, focus visible, textes alternatifs, cibles tactiles ≥ 44 px.
- **Zéro erreur** dans la console et au build (`npm run build`, `npm run lint`, `tsc --noEmit`).
- **Lighthouse mobile** : Performance ≥ 85, Accessibilité ≥ 95, Bonnes pratiques ≥ 95, SEO ≥ 90.
- Balises SEO de base : titre, description, Open Graph (aperçu WhatsApp), favicon.

## 4. Méthode : quatre agents, en boucle

Tu es l'orchestrateur. Les quatre sous-agents sont définis dans `.claude/agents/` et s'appellent avec l'outil Agent. Chacun écrit ses résultats dans `site_web/docs/`.

| Étape | Agent | Produit |
| --- | --- | --- |
| 1 | `site-inspiration` | `docs/inspiration.md` : références analysées, direction artistique proposée (palette, typographies, motifs d'interface, animations) |
| 2 | `site-developpeur` | le code dans `site_web/app/`, d'après l'inspiration, ces instructions et les retours |
| 3 | `site-critique` | `docs/critique-<n>.md` : captures à toutes les largeurs, problèmes classés **bloquant / majeur / mineur**, note sur 10 par critère |
| 4 | `site-developpeur` | corrige tout ce qui est bloquant et majeur, puis le maximum de mineurs |
| — | boucle 3 ↔ 4 | jusqu'à **0 bloquant, 0 majeur et une note ≥ 8/10 partout**, 6 tours au maximum ; au-delà, documenter ce qui reste |
| 5 | `site-validateur` | `docs/validation.md` : liste de contrôle finale (section 6). S'il refuse, retour à l'étape 4 |

Règles de la boucle :
- La critique travaille sur le **site construit et servi** (`npm run build` puis `npm run preview`), avec des captures Playwright, jamais sur la seule lecture du code.
- Chaque tour se termine par un commit clair (`site: …`) sur la branche `site-web`.
- Ne pas sauter la critique pour gagner du temps, même si le résultat semble bon.

## 5. Livraison : déploiement et pull request

1. Branche de travail : `site-web` (déjà créée). Ne jamais pousser sur `main` ni sur `claude/scripts-axelor`.
2. **Déploiement principal : GitHub Pages.** Le dépôt est public, Pages est gratuit. Le workflow `.github/workflows/site-web-pages.yml` construit `site_web/app` avec `VITE_BASE=/AxelorERP/` et le publie à chaque push sur `site-web`. Vérifie le résultat avec `gh run list --workflow site-web-pages.yml` et `gh run view`. L'adresse attendue est `https://mentalist011101.github.io/AxelorERP/`. Si le déploiement est refusé parce que la branche n'est pas autorisée, Luciano doit aller dans *Settings → Environments → github-pages* et autoriser `site-web` (et *Settings → Pages → Source : GitHub Actions*) : signale-le et passe au point 3 en attendant.
3. **Solution de repli : Render (site statique gratuit).** Le fichier `render.yaml` à la racine décrit le service. Luciano le connecte une seule fois : sur render.com, *New → Blueprint*, choisir ce dépôt, puis la branche `site-web`. Ensuite, chaque push redéploie, et Render peut créer un aperçu par pull request. Sur Render, le site est servi à la racine : `VITE_BASE=/`. Le code doit donc fonctionner avec les deux bases (liens et ressources relatifs à `import.meta.env.BASE_URL`).
4. Ouvre (ou mets à jour) une pull request `site-web` → `main`, intitulée « Site vitrine DLEC ». Son corps contient :
   - **le lien du site déployé** (en tête), GitHub Pages ou Render ;
   - ce qui a été fait, la direction artistique en trois lignes ;
   - les notes de la dernière critique et le résultat Lighthouse ;
   - les points en attente (champs vides de `boutique.json`, photos produits) ;
   - la liste des retours de `RETOURS.md` traités dans ce tour.
5. Le dépôt est **public** : ne commite jamais de `.env`, de clé, de mot de passe, d'adresse e-mail personnelle ni de donnée client non publique.

## 6. Définition de « terminé » (contrôlée par `site-validateur`)

- [ ] `npm ci && npm run build` réussit ; `npm run lint` et `tsc --noEmit` sans erreur.
- [ ] Aucune erreur ni avertissement dans la console, sur toutes les pages, aux 5 largeurs.
- [ ] Les seuils Lighthouse de la section 3 sont atteints (mobile).
- [ ] Le panier fonctionne : ajout, modification, suppression, persistance après rechargement.
- [ ] Le lien WhatsApp produit un message correct et encodé (testé avec un numéro factice).
- [ ] Avec `boutique.json` vide : aucun lien cassé, aucun « undefined », aucun texte de remplissage visible.
- [ ] Aucune donnée interdite (section 1) dans le JSON servi ni dans le code ; aucun secret dans le dépôt.
- [ ] Toutes les images ont une licence connue et sont créditées.
- [ ] Le site s'affiche correctement avec `VITE_BASE=/AxelorERP/` (GitHub Pages) et avec `VITE_BASE=/` (Render).
- [ ] Le site déployé répond, et son lien est en tête de la pull request.
- [ ] La dernière critique ne contient ni bloquant ni majeur.

## 7. Cycle de retours avec Luciano

- Luciano regarde le site déployé et écrit ses retours dans `site_web/RETOURS.md`, puis te relance.
- À chaque relance : `git pull`, lis `RETOURS.md`, traite chaque point ouvert (étapes 2 à 5), puis coche-le en ajoutant la date et le commit. Ne supprime jamais un retour.
- Si un retour contredit ces instructions, le retour l'emporte ; si un retour est ambigu, choisis l'interprétation la plus raisonnable, applique-la et explique-la dans la PR.
