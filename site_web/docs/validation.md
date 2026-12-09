# Validation finale du site vitrine DLEC (étape 5)

- Date : 2026-12-10
- Branche `site-web`, commit validé : `1fd9710` (« site: configuration Vercel »), précédé de `ea408d4`
  (corrections m58, m59, m61 après la critique 6).
- Méthode : chaque critère est contrôlé par une commande lancée pendant cette validation. Aucune
  conclusion n'est reprise d'un autre agent. `site_web/app/` n'a pas été modifié.
- Captures de preuve : `site_web/docs/captures/validation/`.

## Verdict

**ACCEPTÉ.**

Les dix vérifications sont OK. Un seul critère de la section 6 reste **EN ATTENTE** : « Le site
déployé répond, et son lien est en tête de la pull request ». Il attend l'import du dépôt sur
Vercel par Luciano. Ce n'est pas un défaut du site, et le verdict porte sur tous les autres critères.

## Tableau des critères

| # | Vérification | Résultat | Preuve (détail plus bas) |
| --- | --- | --- | --- |
| 1 | Installation et build : `npm ci`, `npm run build`, `npm run lint`, `npx tsc --noEmit` | **OK** | Les quatre commandes sortent avec le code 0. Le build n'émet aucun avertissement. `test:types` : 87 cas sur 87 |
| 2 | Build `VITE_BASE=/AxelorERP/` puis `VITE_BASE=/`, chacun servi sous son chemin, aucune 404 ; site déployé | **OK** pour les deux bases et pour le routage Vercel · **EN ATTENTE** pour le site déployé | Chaque base : 90 affichages, 540 réponses, **0 réponse ≥ 400** et 21 liens internes en 200. `vercel.json` est valide et son routage imité fonctionne. GitHub Pages construit, mais son déploiement est refusé (§ 2) |
| 3 | Console sans erreur ni avertissement, toutes les pages, 5 largeurs | **OK** | 17 adresses × 5 largeurs, plus le panier ouvert, sur 4 builds (Pages, racine, numéro factice, boutique vide) : aucune erreur JavaScript, aucun avertissement de l'application. Seule ligne relevée : le journal réseau de Chrome pour l'adresse inexistante, que le serveur façon GitHub Pages renvoie volontairement en 404 (§ 3) |
| 4 | Lighthouse mobile : Performance ≥ 85, Accessibilité ≥ 95, Bonnes pratiques ≥ 95, SEO ≥ 90 | **OK** | **95 à 97 / 100 / 100 / 100** sur 9 mesures : accueil, catalogue, deux fiches, base `/`, routage Vercel, catalogue de 75 articles |
| 5 | Panier : ajout, modification, suppression, persistance après rechargement | **OK** | Le parcours complet passe avec et sans numéro : le contenu de `localStorage` et les totaux sont relevés à chaque étape (§ 5) |
| 6 | WhatsApp : numéro factice, puis numéro vide | **OK** | Lien `https://wa.me/237690000000?text=…`, au format `^https://wa\.me/\d+\?text=`, et message décodé correct. Sans numéro : 0 lien `wa.me`, bouton `aria-disabled="true"` avec la mention « Numéro WhatsApp bientôt disponible », et le clic n'ouvre rien. m58, m59 et m61 sont corrigés, sans régression |
| 7 | `boutique.json` vide : aucun lien cassé, aucun « undefined », « null », « TODO » ni faux texte | **OK** | Avec tous les champs vidés, nom et ville compris : 0 lien vide, 0 texte suspect, 0 réponse ≥ 400 aux 5 largeurs. Catalogue vide : l'état « Le catalogue est en cours de mise à jour » s'affiche, sans texte suspect |
| 8 | Sécurité et données : `purchase`, `cost`, `margin`, `API-KEY`, `AXELOR_API_KEY`, `.env` dans `site_web/` et `dist/` ; `git ls-files` ; e-mails | **OK** | Les seules occurrences sont des listes noires, des noms de variables ou du CSS. Les articles embarqués n'ont que des champs publics. Aucun `.env` n'est suivi par git, et aucune adresse e-mail n'apparaît (§ 8) |
| 9 | Images : source et licence dans `credits.md` | **OK** | Les 4 ressources du build (favicon, image d'aperçu, police, `OFL.txt`) et les illustrations SVG écrites en code sont toutes créditées. Aucune photo tierce |
| 10 | Dernière critique « prêt pour validation » ; retours ouverts de `RETOURS.md` | **OK** | La critique 6 conclut « **Prêt pour validation.** » (0 bloquant, 0 majeur, notes de 8 à 9). `RETOURS.md` n'a aucun retour : les deux `- [ ]` du fichier sont dans l'exemple du mode d'emploi |

### Correspondance avec la section 6 de `INSTRUCTIONS.md`

| Critère de « terminé » | Résultat |
| --- | --- |
| `npm ci && npm run build` réussit ; `npm run lint` et `tsc --noEmit` sans erreur | OK (vérif. 1) |
| Aucune erreur ni avertissement dans la console, sur toutes les pages, aux 5 largeurs | OK (vérif. 3) |
| Seuils Lighthouse de la section 3 atteints (mobile) | OK (vérif. 4) |
| Panier : ajout, modification, suppression, persistance après rechargement | OK (vérif. 5) |
| Lien WhatsApp : message correct et encodé (numéro factice) | OK (vérif. 6) |
| `boutique.json` vide : aucun lien cassé, aucun « undefined », aucun texte de remplissage | OK (vérif. 7) |
| Aucune donnée interdite dans le JSON servi ni dans le code ; aucun secret dans le dépôt | OK (vérif. 8) |
| Toutes les images ont une licence connue et sont créditées | OK (vérif. 9) |
| Affichage correct avec `VITE_BASE=/AxelorERP/` et avec `VITE_BASE=/` | OK (vérif. 2) |
| Le site déployé répond, et son lien est en tête de la pull request | **EN ATTENTE (import Vercel par Luciano)** |
| La dernière critique ne contient ni bloquant ni majeur | OK (vérif. 10) |

Aucun critère n'est KO : aucune correction n'est exigée du développeur. Les remarques non
bloquantes sont à la fin.

---

## 1. Installation et build

Commandes lancées dans `site_web/app/` (Node 24.15.0, npm 11.12.1) :

```text
$ npm ci
npm warn deprecated eslint@9.39.5: This version is no longer supported. …
added 310 packages, and audited 317 packages in 44s
found 0 vulnerabilities
$ npm run build          → exit 0
  [dlec] Catalogue utilisé : catalogue.sample.json
  ✓ 519 modules transformed.
  dist/assets/index-*.css            40.98 kB │ gzip:   8.50 kB
  dist/assets/motion-features-*.js   84.35 kB │ gzip:  27.71 kB
  dist/assets/index-*.js            454.90 kB │ gzip: 144.35 kB
  ✓ built in 4.52s                  (aucune ligne « warn » ni « error »)
$ npm run lint           → exit 0, aucune sortie
$ npx tsc --noEmit       → exit 0, aucune sortie
$ npm run test:types     → exit 0, « [test:types] 87 cas réussis sur 87 »
```

JavaScript initial : 144,4 Ko compressés, et 172,1 Ko avec `motion-features`, chargé après le
premier affichage. Le plafond est de 200 Ko.

## 2. Deux bases d'URL, routage Vercel, déploiement

**Builds.** Deux builds ont été lancés sous Git Bash :
`MSYS_NO_PATHCONV=1 VITE_BASE=/AxelorERP/ npm run build`, puis
`MSYS_NO_PATHCONV=1 VITE_BASE=/ npm run build`. Chaque build produit `index.html`,
`catalogue.html`, `404.html`, `article/<code>.html` (11 fiches), `assets/`, `fonts/`,
`favicon.svg`, `og-image.png` et `robots.txt`. Les ressources pointent vers la bonne base :
`/AxelorERP/assets/index-wT477FYa.js` pour l'une, `/assets/index-Cubw7U-t.js` pour l'autre.

**Service sous chaque chemin.** Le serveur statique imite GitHub Pages : `x` est servi par
`x.html`, une adresse inconnue reçoit `404.html` avec le code 404, et les fichiers sont compressés
en gzip. Le script Playwright `val-full.mjs` visite 17 adresses : accueil, catalogue,
`?famille=GEM`, `?q=zzz`, `?tri=prix-croissant`, les 11 fiches et `inexistant`. Il le fait aux
5 largeurs, puis ouvre le panier rempli. Il contrôle aussi chaque lien interne rencontré en HTTP.

```text
/AxelorERP/ : 17 pages × 5 largeurs (+ panier) = 90 affichages, 540 réponses réseau
              Liens internes distincts contrôlés en HTTP : 21 → 21 × « 200 »
              Problèmes : aucun
/           : 17 pages × 5 largeurs (+ panier) = 90 affichages, 540 réponses réseau
              Liens internes distincts contrôlés en HTTP : 21 → 21 × « 200 »
              Problèmes : aucun
```

« Problèmes » regroupe huit contrôles : réponse ≥ 400 sur une ressource, requête échouée,
débordement horizontal, texte suspect, lien vide, image non chargée ou sans `alt`, violation axe
(WCAG 2.2 AA et bonnes pratiques, à 390 et 1440 px) et statut différent de 200. Captures :
`captures/validation/pages-catalogue-1440.png` et `racine-page-introuvable-390.png`.

**`vercel.json`.** Le fichier est un JSON valide :
`node -e "JSON.parse(…)"` donne les clés `$schema, framework, installCommand, buildCommand,
outputDirectory, cleanUrls, trailingSlash, rewrites, headers`. Sa sortie `dist` est celle du
build. `cleanUrls` correspond aux fichiers générés (`catalogue.html`, `article/<code>.html`). La
réécriture `/(.*)` vers `/index.html` ne s'applique qu'après les fichiers, et le cache immuable
ne vise que `/assets/`, dont les noms portent une empreinte.

**Routage façon Vercel**, testé sur le build `VITE_BASE=/` servi à la racine. J'ai relu le serveur
`qa-tools/vercel-like-server.mjs` avant de m'en servir : il sert le fichier s'il existe, puis
`chemin.html`, sinon il réécrit vers `/index.html`, et il redirige `.html` en 308. Le script
`val-vercel.mjs` est écrit pour cette validation :

```text
200 [fichier]   /                      | DLEC Company | Articles neufs à Yaoundé, …
200 [cleanUrls] /catalogue             | Catalogue | DLEC Company
308             /catalogue.html → /catalogue
200 [cleanUrls] /article/GEM-001       | Réfrigérateur 200 L | DLEC Company
308             /article/GEM-001.html → /article/GEM-001
200 [rewrite]   /article/INCONNU-999   (index.html)
200 [rewrite]   /adresse-inconnue      (index.html)
200 [fichier]   /favicon.svg, /og-image.png, /robots.txt, /fonts/…woff2, /assets/* (3 fichiers)
Navigateur, 5 largeurs : /catalogue?famille=VEL → h1 « Vélos et pièces » ;
  /article/VEL-001 → h1 « Vélo adulte » ; /adresse-inconnue → titre « Page introuvable | DLEC Company »
localStorage après ajout : {"lines":[{"code":"VEL-001","quantity":1}],…}
après rechargement, bouton : Ouvrir le panier, 1 article, 85 000 FCFA ; tiroir contient « Vélo adulte » : true
navigation interne → /article/GEM-002 | h1 : Réfrigérateur 300 L
console : aucune erreur ni avertissement ; réponses >= 400 : aucune
```

**Site déployé.**
- Vercel : l'import par Luciano n'est pas encore fait, donc le critère est **EN ATTENTE**.
  La procédure est décrite dans `site_web/README.md`, section « Déployer sur Vercel ».
- Aucune pull request `site-web` → `main` n'existe encore : l'API `pulls?head=…:site-web` en
  renvoie 0. Le lien du site sera à mettre en tête de la PR dès que Vercel aura attribué une
  adresse.
- Pour information, GitHub Pages. L'API publique `actions/runs?branch=site-web&per_page=1`
  renvoie le run `48424685086` sur `1fd9710`, « Site vitrine DLEC (GitHub Pages) », conclusion
  `failure`. Détail des jobs :
  - `build` est en `success` (`npm ci`, `npm run build`, `upload-pages-artifact`) ;
  - `deploy` est en `failure`, avec ce message : *« Branch "site-web" is not allowed to deploy to
    github-pages due to environment protection rules. »*

  `https://mentalist011101.github.io/AxelorERP/` répond donc 404. Pour le débloquer, il faut
  autoriser `site-web` dans *Settings → Environments → github-pages* (section 5 des instructions).

## 3. Console aux 5 largeurs

Le parcours de la section 2 a aussi été lancé sur deux autres builds : numéro factice, et
`boutique.json` entièrement vide. Cela fait 4 builds × 90 affichages. Résultat identique pour les
quatre :

```text
Console (erreurs et avertissements) :
[360] error: Failed to load resource: the server responded with a status of 404 (Not Found) @ …/inexistant
… (même ligne à 390, 768, 1024, 1440, uniquement sur l'adresse volontairement inexistante)
Problèmes : aucun        (pageerror : aucune)
```

Cette ligne vient de Chrome. Il journalise le code 404 du document que le serveur façon GitHub
Pages renvoie pour une adresse qui n'existe pas, et c'est le comportement attendu. Elle n'est
émise par aucun code du site. Avec le routage Vercel, la même adresse répond 200, et la console
reste vide aux 5 largeurs. Toutes les autres pages, aux 5 largeurs, ont une console vide.

## 4. Lighthouse mobile

Lighthouse 12 en mode mobile (`formFactor: mobile`, réseau et processeur simulés), Chrome headless :

| Page | Perf. | Access. | Bonnes pr. | SEO | FCP | LCP | TBT | CLS |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `/AxelorERP/` (accueil) | 97 | 100 | 100 | 100 | 1,8 s | 2,2 s | 100 ms | 0 |
| `/AxelorERP/catalogue` | 97 | 100 | 100 | 100 | 1,8 s | 2,2 s | 110 ms | 0 |
| `/AxelorERP/article/VEL-001` | 97 | 100 | 100 | 100 | 1,8 s | 2,2 s | 80 ms | 0 |
| `/AxelorERP/article/GEM-002` | 97 | 100 | 100 | 100 | 1,8 s | 2,2 s | 80 ms | 0 |
| `/` (base racine, accueil) | 97 | 100 | 100 | 100 | 1,8 s | 2,2 s | 90 ms | 0 |
| Routage Vercel + gzip : `/` | 96 | 100 | 100 | 100 | 1,8 s | 2,2 s | 150 ms | 0 |
| Routage Vercel + gzip : `/catalogue` | 97 | 100 | 100 | 100 | 1,8 s | 2,2 s | 110 ms | 0 |
| Routage Vercel + gzip : `/article/VEL-001` | 97 | 100 | 100 | 100 | 1,8 s | 2,2 s | 80 ms | 0 |
| Catalogue de test, 75 articles | 95 | 100 | 100 | 100 | 1,8 s | 2,2 s | 170 ms | 0 |

Le serveur `vercel-like-server.mjs` ne compresse pas : un passage sur ce serveur donne 78, avec
611 Ko transférés et l'audit « uses-text-compression » qui signale 390 Ko à gagner. Vercel
compresse d'office. La mesure a donc été refaite avec le même routage et gzip
(`vercel-gzip-server.mjs`, écrit pour cette validation) : 220 Ko transférés et 96 à 97 de
performance, comme sur GitHub Pages.

## 5. Panier

Script `qa-tools/cart5.mjs`, relu avant usage, lancé à 390 px. Les résultats sont identiques sur
le build sans numéro et sur le build avec numéro factice :

```text
1. ajout carte -> tiroir ouvert : true | annonce : « Vélo adulte » a été ajouté à votre panier.
   localStorage : {"lines":[{"code":"VEL-001","quantity":1}],"customerName":"","district":""}
2. ajout fiche x3 (GEM-002) : … 720 000 FCFA | Total 805 000 FCFA
3a. + ligne 1 : Total 890 000 FCFA   3b. − ligne 1 : Total 805 000 FCFA
3c. saisie 150 → 99                  3d. saisie 0 → 1          3e. saisie 4 → Total 1 045 000 FCFA
4. après rechargement, bouton : Ouvrir le panier, 5 articles, 1 045 000 FCFA
   nom : Awa Test & Fils | quartier : Bastos #3        (conservés)
6. après retrait Vélo : Total 960 000 FCFA ; focus : « Retirer Réfrigérateur 300 L du panier »
   après rechargement, localStorage : {"lines":[{"code":"GEM-002","quantity":4}],…}
   panier vidé : « Votre panier est vide » ; après rechargement : bouton « Ouvrir le panier, vide »
console : propre
```

## 6. WhatsApp

**Préparation.** Un numéro factice `+237 690 00 00 00` a été écrit dans
`site_web/config/boutique.json`, avec des liens TikTok et Facebook d'essai, une adresse, des
horaires et un texte de livraison. Deux builds ont suivi : catalogue d'exemple, puis catalogue de
test. Le fichier a ensuite été **restauré** depuis sa copie, et
`git diff --stat -- site_web/config/boutique.json` est vide.

**Lien du panier.** Il a les attributs `target="_blank"` et `rel="noopener noreferrer"`, et il
passe le test `^https://wa\.me/\d+\?text=[^&]+$` (résultat : true).

```text
https://wa.me/237690000000?text=Bonjour%20DLEC%20Company%2C%20je%20souhaite%20commander%20%3A%0A%0A%E2%80%A2%20V%C3%A9lo…
Message décodé :
Bonjour DLEC Company, je souhaite commander :

• Vélo adulte (réf. VEL-001)
  1 × 85 000 FCFA = 85 000 FCFA
• Réfrigérateur 300 L (réf. GEM-002, sur commande)
  4 × 240 000 FCFA = 960 000 FCFA

Total : 1 045 000 FCFA

Nom : Awa Test & Fils
Quartier : Bastos #3

Merci de me confirmer la disponibilité et la livraison.
```

`&` et `#` sont bien encodés (`%26`, `%23`). Les autres pages ont toutes des liens `wa.me`
corrects (0 mal formé) :
- accueil : 3 liens, avec « j’ai une question sur vos articles » ;
- recherche sans résultat : « je cherche : zzz. Pouvez-vous me renseigner ? » ;
- fiches : commande directe, « (réf. GEM-002, sur commande) ».

**Numéro vide**, avec le `boutique.json` du dépôt :
- 0 lien `wa.me` sur les 5 pages contrôlées ;
- bouton du panier en `aria-disabled="true"`, relié par `aria-describedby` à la mention
  « Numéro WhatsApp bientôt disponible » ;
- le clic forcé n'ouvre aucune page et ne change pas l'adresse.

Capture : `captures/validation/panier-sans-numero-390.png`.

**Corrections de `ea408d4`.** Elles ont été vérifiées sur un catalogue de test de 75 articles :
VEL 28, GEM 40, et VAI-103 « Bouilloire électrique 1,7 L » sans prix. Script
`val-m58.mjs`, écrit pour cette validation :

```text
m58 avec numéro [360] bouton 132×44 px, icône : none 0px, texte : 11 px à gauche / 11 px à droite
m58 avec numéro [390] bouton 147×44 px, icône : none 0px, texte : 19 / 19 px
m58 avec numéro [768] bouton 198×44 px, icône : block 16px, texte : 56 / 32 px (icône 16 + écart 8 : groupe centré)
m58 sans numéro [360…1440] lien vers /AxelorERP/article/VAI-103, aucune icône, texte centré (11/11 … 71/71 px)
m59 carte : « Bonjour DLEC Company, quel est le prix de : Bouilloire électrique 1,7 L (réf. VAI-103) ? Merci. »
m59 fiche : même message ; sans numéro : bouton désactivé (aria-disabled), 0 lien wa.me
m61 ?famille=VEL (28) : 28 cartes, pas de bouton
m61 ?famille=GEM (40) : 24 cartes, « Afficher les 16 articles restants » → 40 cartes
m61 Tout (75) : 24 → « Afficher 24 articles de plus » → 48 → « Afficher les 27 articles restants » → 75
console : aucune erreur ni avertissement
```

Captures : `captures/validation/wa-carte-demander-prix-360.png`,
`wa-fiche-prix-sur-demande-390.png` et `wa-panier-360.png`. Aucune régression : les parcours des
sections 2, 3 et 5 passent aussi sur le build avec numéro, et la console y reste vide.

## 7. `boutique.json` vide, catalogue vide

**`boutique.json` vide.** Tous les champs ont été vidés, `nom`, `raison_sociale`, `ville` et
`devise_affichage` compris. Après le build, le fichier a été restauré. Le parcours complet de la
section 2 a été repris sur ce build (90 affichages) :

```text
Liens internes distincts contrôlés en HTTP : 21 → 21 × « 200 »
Problèmes : aucun   (0 lien vide ou contenant undefined/null, 0 texte « undefined », « null »,
                     « NaN », « TODO », « lorem », « [object », « {{ » visible, 0 réponse ≥ 400)
```

Résultats visibles :
- les liens TikTok et Facebook sont masqués ;
- le logo et le pied de page restent propres ;
- la scène du héros affiche « Boutique ».

Capture : `captures/validation/boutique-vide-accueil-390.png`.

Le `boutique.json` réel du dépôt, où seuls le nom, la raison sociale, la ville et la devise sont
remplis, passe les mêmes contrôles (section 2).

**Catalogue vide.** Un `data/catalogue.json` d'essai sans article a été utilisé le temps du build,
puis supprimé. `site_web/data/` ne contient plus que `catalogue.sample.json`.
- Sur l'accueil, `/catalogue`, `?q=velo` et `?famille=VEL`, à 360 et 1440 px : « Le catalogue est
  en cours de mise à jour — Nos articles seront bientôt en ligne… ».
- 0 texte suspect, 0 lien vide, console vide.

Capture : `captures/validation/catalogue-vide-360.png`.

## 8. Sécurité et données

```text
$ grep -rniE "purchase|cost|margin|API-KEY|AXELOR_API_KEY|\.env" site_web (hors node_modules, dist, captures)
  app/plugins/clean-data.ts:12        FORBIDDEN_WORDS = ['purchase', 'cost', 'margin', …]   (liste noire)
  scripts/export_catalogue.py:34      INTERDITS = ("purchase", "cost", "margin", …)          (liste noire)
  scripts/export_catalogue.py:13,23   mention de axelor_scripts/.env et AXELOR_API_KEY (docstring, lu côté Codespace)
  app/src/lib/search.ts:74-77         replaceCost / deleteCost / insertCost (distance d'édition)
  app/src/…, vite.config.ts           import.meta.env.BASE_URL, process.env.VITE_BASE / SITE_URL
  README.md, INSTRUCTIONS.md, critique-1.md   texte de consigne
$ grep … dist (/AxelorERP/ et /) : uniquement des noms CSS et React (margin, marginTop, rootMargin)
```

- Clés des articles embarqués dans le JavaScript servi : `availability, category, code,
  description, name, price, slug`. Il n'y a ni prix d'achat, ni coût, ni marge, ni quantité, ni
  fournisseur. `quantity` n'apparaît que dans le code du panier.
- `git ls-files | grep -iE "(^|/)\.env"` donne `.env.example` (`POSTGRES_PASSWORD=a_remplacer`)
  et `axelor_scripts/.env.example` (`AXELOR_API_KEY=colle-ta-cle-ici`). Ce sont des valeurs
  factices. `.env` et `axelor_scripts/.env` sont ignorés (`git check-ignore`).
- Recherche de motifs de secrets dans `site_web/` (`sk-…`, `ghp_…`, `github_pat_`, `AKIA…`,
  `-----BEGIN`, `password=`, `api_key="…"`) : aucun résultat.
- Adresses e-mail : aucune dans `site_web/` ni dans les deux `dist`. Les seules données de la
  boutique dans `site_web/` sont publiques : nom, raison sociale, ville.

## 9. Images et crédits

Ressources réellement présentes :
- dans `site_web/app/public/` : `favicon.svg`, `og-image.png`,
  `fonts/bricolage-grotesque-latin.woff2` et `fonts/OFL.txt` ;
- dans `dist/` : rien d'autre, aucune `url()` d'image dans le CSS, aucune image distante dans le
  JavaScript ;
- aucune balise `<img>` sur les pages (0 image non chargée ou sans `alt`), car les visuels sont
  des SVG dessinés en code.

Ce que couvre `site_web/docs/credits.md` :
- **Police** Bricolage Grotesque : source, licence SIL OFL 1.1 et fichier. Le texte complet de la
  licence est présent (`OFL.txt` : « Copyright 2022 The Bricolage Grotesque Project Authors … SIL
  Open Font License, Version 1.1 »).
- **Favicon et image d'aperçu** : créations originales. J'ai vérifié l'image visuellement : elle
  assemble les dessins du site, sans logo de marque.
- **Illustrations, motifs, scène du héros et pictogrammes** (`objects.tsx`,
  `FamilyIllustration.tsx`, `FamilyPattern.tsx`, `HeroOrderScene.tsx`, `icons.tsx`) : créations
  originales.
- **Photos** : aucune. Le fichier explique pourquoi : l'accès à Unsplash et à Pexels a été refusé
  depuis l'environnement. Le tableau des futures photos produits est prêt.

## 10. Critique et retours

- `site_web/docs/critique-6.md`, verdict : « **Prêt pour validation.** Il n'y a ni bloquant ni
  majeur, et toutes les notes sont de 8 ou plus. »
  - Notes : 8, 9, 8, 9, 9, 9, 8.
  - Les sections « Bloquants » et « Majeurs » contiennent « Aucun. ».
- Les deux mineurs à corriger avant la mise en ligne, m58 et m59, sont corrigés (section 6). m61
  l'est aussi.
- m60 (deux tuiles « faïence » identiques côte à côte) et m62 (motif agrandi sur la fiche) restent
  des mineurs, que la critique renvoie à un retour de Luciano sur le vrai catalogue. Ils ne
  bloquent pas.
- `site_web/RETOURS.md` : aucun retour sous « Retours ci-dessous ». Les deux lignes `- [ ]` du
  fichier sont l'exemple du mode d'emploi, dans un bloc de code.

## Remarques non bloquantes

1. **Adresses inconnues sur Vercel.** La réécriture `/(.*)` vers `/index.html` fait répondre 200
   à une adresse inconnue : le site affiche bien « Page introuvable », mais avec un code 200.
   `404.html` ne sert donc qu'à GitHub Pages. C'est un choix documenté dans le README, sans effet
   visible. Si Luciano veut un vrai 404 sur Vercel, il suffit de restreindre la réécriture.
2. **`SITE_URL` sur Vercel.** Tant que cette variable n'est pas définie, `og:image` et le sitemap
   sont absents : l'aperçu WhatsApp n'a pas d'image, mais aucun lien n'est cassé. L'étape 4 de
   « Déployer sur Vercel » le prévoit.
3. **Avertissement de `npm ci`.** `npm ci` signale la fin de support d'`eslint@9.39.5`. Cela
   n'affecte ni le build ni le site.
4. **Mineurs ouverts m60 et m62** : à revoir avec le vrai catalogue.

## Remise en état

- `site_web/config/boutique.json` : `git diff` est vide.
- Catalogues d'essai : supprimés. `site_web/data/` ne contient que `catalogue.sample.json`.
- `site_web/app/dist` : reconstruit avec les données du dépôt (`[dlec] Catalogue utilisé :
  catalogue.sample.json`).
- Serveurs locaux arrêtés (ports 4601 à 4609) : aucun ne reste à l'écoute.
- Les scripts de validation sont restés hors du dépôt, dans le dossier `qa-tools` du bloc-notes :
  `val-full.mjs`, `val-vercel.mjs`, `val-m58.mjs`, `val-catvide.mjs` et
  `vercel-gzip-server.mjs`.
