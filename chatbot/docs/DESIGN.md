# Design du chatbot DLEC : règles (version validée le 10/12, révisée le 11/12)

La maquette de référence est **`chatbot/docs/maquette/MainV3.dc.html`**. Elle montre l'espace de travail : navigation, conversation, panneau de contexte. `MainV2.dc.html` montre la même conversation sans le panneau. Les anciennes maquettes (`Main`, `Vente`, `Admin`, `Mobile*`) ne servent plus que pour le **contenu** des écrans. Leur style est abandonné.

Luciano a jugé la version actuelle « grossière, pas épurée, pas premium ». Les causes identifiées :
- trop de gras ;
- un texte trop grand ;
- des formes lourdes : barres épaisses, boîtes bordées, saisie en pilule ;
- de la couleur partout ;
- des détails non finis : ascenseur système visible, messages d'état en texte normal.

Le but est un **outil de travail** sobre, dans l'esprit de Linear, ClickUp, ChatGPT ou Claude, sans en copier aucun.

## 0. Révision du 11/12 (prime sur les règles plus bas)

Retour de Luciano sur la V3 : l'ordinateur est « déjà pas mal », mais le téléphone ne suivait pas assez les maquettes, les cartes noires sur fond noir manquaient d'esthétique, la police n'était pas la bonne et il manquait des réglages. Ce qui change :

- **Polices.**
  - **Google Sans** (400, 500, 600) pour le texte, réglée sur `body`. Si elle manque, le navigateur prend Google Sans Flex, puis la police système.
  - **Space Grotesk** (400 à 700) pour l'affichage, via la classe `font-display` : gros chiffres, rangs dans les tableaux, quelques titres.
  - **Geist Mono** reste pour les codes (VEL-001, DV260009).
  - Les trois sont sous licence OFL, auto-hébergées en woff2 (sous-ensemble latin), sans téléchargement au build. Les graisses jusqu'à 700 sont permises.
- **Tuiles de fiche** (panneau de contexte, comme `Tile` dans `ProfileCard.tsx`) : titre en 12 px gras ; valeur principale en `text-xl` gras avec un contour de 0,5 px (`-webkit-text-stroke`, classe `stroke-value`).
- **Couleurs (troisième retour du 11/12, d'après les captures Zelynto).**
  - Fond sombre en gris (`#19191c`), pas en noir pur. Les cartes sont un cran plus claires, avec un filet.
  - Un seul accent, **indigo plat** (`--accent`, `#5b5bd6`) : bouton principal, avatar, pastilles de compteur.
  - Le dégradé rose-violet est **réservé à l'orbe et au logo « DLEC »**. Plus aucun bouton en dégradé.
  - Bouton envoyer : clair en sombre (`#ececf1`, flèche foncée), indigo en clair. Jamais foncé.
  - Les icônes sont colorées par sens (vert : encaissé ; orange : MTN MoMo, alerte ; bleu : chiffre d'affaires, panier ; indigo : commandes), **sans carré de fond**.
- **Cartes de données** (référence « Reporting ») :
  - plates, sans lueur ;
  - en-tête compact sur une ligne : icône, titre, détail gris, information à droite ;
  - corps en lignes « icône · libellé · valeur alignée à droite », sur deux colonnes à partir de 640 px et une seule sur téléphone ;
  - états en pastilles discrètes (« ⚠ stock faible », « ⓘ rupture ») ;
  - jauges fines et plates.
- **Téléphone : la priorité** (environ 80 % de l'usage, selon Luciano). Second retour du 11/12 : on suit les captures de référence qu'il a montrées, plus épurées que les maquettes `MobileHome` et `MobileChat`. On ne commite pas ces captures.
  - **Accueil avant connexion** (maquette `Accueil`) : titre de 34 px avec « assistant » en dégradé, orbe de 200 px avec la bulle « Bonjour ! », bouton « Commencer » en pilule.
  - **En-tête** (le même sur l'accueil et en conversation) : menu ☰, logo « DLEC » en dégradé (retour à l'accueil), titre de la conversation en discret, bouclier vert quand Axelor est connecté (orange si les réponses sont lentes).
  - **Accueil connecté :**
    - fond pointillé discret, petit orbe, « Bonjour, prénom » et une accroche au centre ;
    - en bas, juste au-dessus de la saisie, une liste de suggestions : icône, libellé, compteur en pastille et chevron. Elle contient l'alerte de stock, les espaces du rôle et l'action principale du rôle (Nouvelle vente, Encaisser une facture…).
  - **Conversation :**
    - bulles de l'utilisateur grises (18 18 4 18) ;
    - trace discrète (« ✓ Lecture du stock… · 17 ms › ») ;
    - bouton « Aller en bas » quand on remonte.
  - **Saisie en pilule :** « + » discret pour le contexte et les actions `/`, micro en simple icône, bouton envoyer clair (`.send-btn`).
  - **Tiroir :**
    - rubriques « ESPACE » et « RÉCENTS » en petites capitales, avec la corbeille « Effacer l'historique » (après confirmation) ;
    - point vert sur la conversation en cours ;
    - les lignes ne rétrécissent jamais (`shrink-0`) : la liste défile ;
    - en bas, et **sur téléphone seulement**, le bouton « Nouvelle conversation » et une roue dentée (Paramètres). Sur ordinateur, « Nouvelle conversation » reste en haut de la barre, comme dans ChatGPT ;
    - puis le compte : initiales sur l'accent, nom, « rôle · société ». La ligne entière ouvre le menu (Paramètres, Thème en trois icônes, Se déconnecter).
  - **Pas de lecture à voix haute** (ni bouton « Écouter », ni lecture automatique) : jugée sans intérêt. La dictée au micro reste.
- **Ordinateur :**
  - accueil avec la saisie au centre et les suggestions en pastilles dessous (compteur sur l'accent) ;
  - la pastille « Axelor · données en direct » est remplacée par un bouclier vert, orange si les réponses sont lentes.
- **Paramètres** (menu « … » ou roue dentée du tiroir). C'est un dialogue sur ordinateur et une page plein écran sur téléphone, avec quatre rubriques :
  - **Apparence :** thème automatique, clair ou sombre ; taille du texte ; animations.
  - **Conversation :** contexte par défaut ; Entrée envoie ; suites proposées ; panneau ouvert de lui-même.
  - **Compte et sécurité :** rôle, société, état de la double authentification, déconnexion.
  - **À propos :** modèles utilisés, sans aucune clé.
  - Les réglages restent dans le navigateur (`localStorage`). Rien de secret n'y est gardé.
- **Reportings** (« le point », première entrée de l'ESPACE ; sur téléphone, aussi en tête de l'accueil). L'écran répond à « que dois-je faire maintenant ? ». Il n'appelle pas le modèle : chiffres exacts, affichage immédiat, aucun quota.
  - **Période :** Aujourd'hui, 7 jours ou Mois, toujours comparée à la période d'avant (même jour la semaine précédente, 7 jours d'avant, même période du mois précédent).
  - **Ordre sur téléphone :** L'essentiel, indicateurs (2 × 2), graphique, encaissements, à encaisser, meilleures ventes, stock à surveiller, par vendeur ou mouvements.
  - **Ordre sur ordinateur :** indicateurs sur une ligne, puis L'essentiel (4 colonnes) à côté du graphique (8 colonnes), puis les blocs deux par deux.
  - **L'essentiel :** trois ou quatre constats tirés de règles, jamais du texte généré. Chacun a son action, en petit bouton sous le texte. La première action d'outil est en indigo.
    - *Transférer N* : la Boutique est presque vide alors que la Réserve est garnie ; on la remplit jusqu'au seuil de 5.
    - *Commander* : rupture ou stock faible. La commande fournisseur est créée « demandée » et se valide dans Axelor, prix confirmé.
    - *Relancer* : message WhatsApp préparé, modifiable, envoyé par l'utilisateur lui-même.
    - *Clôturer* : comptage de la caisse et écart, partagé au gérant ; rien n'est écrit dans Axelor.
  - **Actions d'outil :** aperçu puis confirmation dans une feuille, en bas sur téléphone et au centre sur ordinateur. Ce sont les mêmes outils que la conversation (`POST /api/actions`), avec les droits Axelor de l'utilisateur.
  - **Selon le rôle :**
    - le vendeur voit ses ventes et sa part, sans bouton de transfert ni de commande ;
    - la caisse voit les encaissements, la clôture et les factures ;
    - le magasinier voit les ruptures, les transferts et les mouvements ;
    - le gérant voit tout, marge comprise (marquée « gérant »).
  - **Partager le point :** texte simple pour WhatsApp, **sans la marge**.
  - **Saisie en bas :** « Une question sur aujourd'hui ? » ouvre une conversation qui porte sur la période affichée ; les dates sont imposées aux outils, sauf si la question nomme une autre période.

## 1. Principes

1. **Calme par défaut.** Le texte est en graisse normale. Le 500 sert aux titres de carte, à l'élément actif et aux chiffres clés. **Jamais de 600 ni de 700** dans l'interface.
2. **La couleur a un sens ou elle n'existe pas.**
   - L'orange signale « faible » ou « à confirmer », le vert « fait » ou « connecté ».
   - Le violet est réservé à l'orbe et au halo de focus.
   - Les boutons principaux sont **blanc sur sombre** (et noir sur clair), pas violets.
3. **Des fils, pas des blocs.** Bordures de 1 px semi-transparentes, aucune ombre en thème sombre, surfaces presque de la couleur du fond.
4. **Dense et aligné.**
   - Grille de 4 px ;
   - colonnes de chiffres alignées à droite, en chiffres tabulaires ;
   - lignes de 30 à 32 px dans les listes.
5. **Du mouvement court et discret** : 120 à 160 ms, `ease-out`, aucun rebond. Tout est coupé si `prefers-reduced-motion`.

## 2. Jetons

### Typographie

**Geist** et **Geist Mono** (licence OFL), auto-hébergées en woff2, graisses 400 et 500 (plus 600 pour Geist si un titre d'écran l'exige, à éviter). Elles remplacent General Sans.

| Usage | Taille / interligne | Graisse | Couleur |
| --- | --- | --- | --- |
| Texte des réponses | 14 / 1,7 | 400 | secondaire forte |
| Message de l'utilisateur | 14 / 1,5 | 400 | primaire |
| Interface : barre latérale, boutons | 13–13,5 | 400 (actif : 500) | primaire ou secondaire |
| Titre de carte, en-tête | 14 | 500 | primaire |
| Libellés de section, en-têtes de tableau | 11–11,5 | 400 | tertiaire |
| Chiffre clé | 22 | 500, `letter-spacing: -0.02em` | primaire |
| Codes (VEL-001, BL260002), raccourcis | Geist Mono 11,5–12 | 400 | tertiaire |

`font-variant-numeric: tabular-nums` sur tous les montants et quantités, et `letter-spacing: -0.005em` sur le corps du texte.

### Couleurs : thème sombre

| Jeton | Valeur |
| --- | --- |
| fond de l'application | `#0C0C0E` |
| barre latérale, panneau de contexte | `#0F0F11` |
| surface : en-tête de tableau, ligne de total | `#111114` |
| surface relevée : bulle utilisateur, élément actif | `#1A1A1E` |
| champ de saisie | `#131316` |
| bordure / forte | `rgba(255,255,255,.06)` / `rgba(255,255,255,.10)` |
| texte primaire / secondaire forte / secondaire / tertiaire / discret | `#EDEDEF` / `#D4D4D8` / `#A1A1AA` / `#71717A` / `#5E5E66` |
| bouton principal | fond `#EDEDEF`, texte `#0C0C0E` |
| avertissement (faible, à confirmer) | `#F5A524` |
| succès (fait, connecté, +5) | `#34D399` |
| erreur | `#F87171`, utilisée sur le texte seulement |
| halo de focus | `0 0 0 4px rgba(124,108,246,.08)` + bordure forte |

### Couleurs : thème clair (même structure)

| Jeton | Valeur |
| --- | --- |
| fond | `#FFFFFF` |
| barre latérale, panneau | `#F8F8F9` |
| surface / surface relevée | `#F4F4F5` / `#EFEFF1` |
| bordure / forte | `rgba(0,0,0,.07)` / `rgba(0,0,0,.12)` |
| texte primaire / secondaire forte / secondaire / tertiaire | `#18181B` / `#3F3F46` / `#52525B` / `#71717A` |
| bouton principal | fond `#18181B`, texte `#FFFFFF` |
| avertissement | texte `#B45309`, jauge `#F59E0B` |
| succès | `#059669` |
| ombre | seulement sous la saisie et les menus : `0 1px 2px rgba(0,0,0,.04)` |

Contraste AA vérifié pour chaque couple texte/fond. Le tertiaire `#71717A` ne sert jamais pour un texte de moins de 11,5 px.

### Espacements et rayons

- **Espacements :** 4, 6, 8, 12, 16, 20, 24, 32. Le contenu de la conversation fait **640 px** de large, centré.
- **Rayons :**
  - 6 px pour les éléments de liste et les petits boutons ;
  - 7–8 px pour les boutons ;
  - 10 px pour les cartes et tableaux ;
  - 12 px pour la zone de saisie.
  - **Aucune pilule**, sauf les compteurs et l'orbe.
- **Icônes :** Phosphor, style *Regular*, 15–16 px dans l'interface, 13–14 px dans les boutons d'action, couleur secondaire ou tertiaire. Jamais colorées, sauf une coche de succès.

## 3. Composants

### Barre latérale (232 px)

- **Sélecteur de société** en haut (DLEC COMPANY ▾), en 500.
- **« Nouvelle conversation » et « Rechercher »,** avec leurs raccourcis (`N`, `⌘K`) en Geist Mono discret, alignés à droite.
- **Section « Espace » :** Stock, Ventes, Factures, avec une icône et un compteur discret (factures à encaisser). Elle s'adapte au rôle : vendeur (Stock, Ventes), caisse (Factures), gérant (tout), admin (Installation).
- **Historique groupé** par Aujourd'hui, Hier, 7 derniers jours. Élément actif : fond surface relevée, sans bordure.
- **Pied de barre :** avatar de 24 px, nom en 500, rôle en tertiaire, et un point de connexion Axelor (vert, ou orange si les réponses sont lentes). Le thème et la déconnexion vont dans un menu « … », pas en boutons visibles.
- **Ascenseur personnalisé** dans toute l'application : 6 px, piste transparente, curseur `rgba(255,255,255,.10)`, visible seulement au survol. Plus jamais l'ascenseur du système.

### En-tête de conversation (48 px)

Le fil d'Ariane (`Stock / Stock du vélo adulte`), le badge « ● Axelor · données en direct », puis le bouton qui montre ou masque le panneau de contexte.

### Messages

- **Utilisateur :** bulle de surface relevée, rayon 10, `padding 8px 13px`, alignée à droite, 75 % de largeur au plus.
- **Assistant :** pas de bulle.
  - Au-dessus, une **ligne de trace** de 12 px en tertiaire : orbe de 16 px, coche, nom de l'étape (« Stock lu dans Axelor ») et durée. Pendant l'appel, l'orbe pulse doucement et le texte porte un léger reflet (*shimmer*).
  - Plusieurs étapes se replient en une ligne (« 3 étapes ») qu'on peut déplier.
- **Commentaire indisponible** (modèle saturé) : une seule ligne de 12 px en tertiaire, avec une icône d'information, sous la carte. Jamais un paragraphe normal, jamais une boîte d'erreur.
- **Actions sur un message** (copier, écouter) : icônes de 15 px dans des boutons de 28 px, **visibles seulement au survol** du message, et toujours visibles sur téléphone.

### Données : tableau plutôt que carte

- **Stock, ventes, impayés, mouvements : un tableau à fil.**
  - En-tête de 11,5 px en tertiaire, sur la surface ;
  - lignes de 40 px séparées par une bordure de 5 % ;
  - chiffres à droite ;
  - ligne de total sur la surface, en 500.
- **Les jauges font 3 px** et 56 px de large. Elles sont grises (`#A1A1AA`) par défaut, et orange seulement si le niveau est faible. Un mot à côté (« faible », « ok »).
- **Les chiffres clés seuls** (ventes du jour) sont en grille de tuiles séparées par des fils de 1 px, comme le bloc « Prix de vente / Vendus · 7 jours » de la maquette.
- **Carte de confirmation :** même tableau. Pastille « À confirmer » en orange **texte** sur fond transparent avec une bordure orange à 30 %. Boutons : principal blanc « Confirmer » (32 px), secondaire bordé « Modifier », lien « Annuler ». Le bouton se désactive dès le clic.
- **Suivi de vente :** une ligne de 5 étapes avec des pastilles de 6 px et les libellés en 12 px (fait en vert, en cours en orange, à venir en discret), sans barres épaisses.

### Suites possibles

- Ce sont des **actions concrètes** issues des règles : « Transférer 5 vers la boutique ».
- La première est un bouton léger bordé de 28 px, les suivantes des liens texte en secondaire.
- **Jamais une action que le rôle ne peut pas faire.** Pas de « Valider la facture » pour un vendeur.

### Zone de saisie

- **Conteneur :** 640 px, rayon 12, fond « champ de saisie », bordure forte, halo de focus.
- **Champ de texte** sur deux lignes au départ, qui grandit jusqu'à 8 lignes. Consigne : « Demandez, ou tapez / pour une action : /vente, /transfert, /encaisser ».
- **Barre d'outils en dessous,** boutons de 28 px :
  - à gauche, **+** pour joindre un fichier, et un **sélecteur de contexte** bordé (Boutique ▾, Réserve, Toute la société) qui s'ajoute à la requête ;
  - à droite, l'aide « ↵ envoyer · ⇧↵ ligne » en 11,5 px discret, le micro en icône fantôme, et le **bouton d'envoi carré de 28 px, rayon 7** :
    - blanc avec une flèche vers le haut noire quand il y a du texte ;
    - surface relevée avec une flèche tertiaire quand le champ est vide ;
    - carré « stop » pendant une réponse.
- **Commandes `/` :** un menu flottant au-dessus de la saisie, de 280 px, rayon 10. Il propose les opérations permises au rôle, avec un nom, une description courte et un raccourci.
- **Sous la saisie :** une ligne de 11,5 px en tertiaire, « Les chiffres viennent d'Axelor. Vérifiez avant une décision importante. »

### Panneau de contexte (312 px, repliable)

Il s'ouvre quand la conversation porte sur un objet : article, commande, facture, client.
- **En-tête :** vignette de 44 px (photo de l'article si elle existe, sinon une icône), nom en 500, code en mono.
- **Onglets segmentés :** Aperçu, Mouvements, Ventes (ou Lignes, Paiements selon l'objet).
- **Tuiles de chiffres et 3 derniers mouvements :** code en mono, trajet, quantité signée, entrées en vert.
- **Deux actions :** l'action principale (bouton blanc) et « Ouvrir dans Axelor ↗ » (lien bordé).
- **Les droits s'appliquent :** pour un vendeur, jamais de coût, de PMP ni de marge. Le panneau utilise les mêmes outils filtrés que la conversation.
- **Sur téléphone,** le panneau devient une feuille qui monte depuis le bas, ouverte par un appui sur le nom de l'objet.

### Téléphone (390 px)

- Une seule colonne ; la barre latérale devient un tiroir (menu ☰).
- Écrans : voir la section 0 (accueil épuré, suggestions au-dessus de la saisie, pilule de saisie).
- **Thème clair par défaut** sur téléphone, sombre par défaut sur ordinateur (réglage « Automatique » des Paramètres).

## 4. Contrôle avant livraison

- [ ] Polices : Google Sans sur `body`, Space Grotesk sur `font-display`, aucune requête vers un service de polices.
- [ ] Aucun ascenseur système visible, à 1440 comme à 390 px.
- [ ] Cartes teintées lisibles dans les deux thèmes ; tuiles conformes aux règles « Tile » et « InfoTile ».
- [ ] La saisie : bouton d'envoi désactivé quand le champ est vide, commandes `/`, sélecteur de contexte, Entrée et Maj+Entrée.
- [ ] Le panneau de contexte s'ouvre sur un article et sur une commande, et respecte les droits du vendeur.
- [ ] Téléphone vérifié en premier, à 390 px, clair et sombre (section 0) ; Paramètres ouverts depuis les deux tailles ; aucune lecture à voix haute.
- [ ] Les captures avant et après, côte à côte, dans `chatbot/web/docs/captures/v3/`.
