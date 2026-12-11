# Chatbot DLEC : rapport de version

Version du 11 décembre 2026, branche `claude/scripts-axelor` (dernier commit fonctionnel `74a872a`).
Axelor Open Suite 9.0.20, plateforme 8.2.3, société « DLEC TEST ».

## En bref

Le chatbot permet à chaque employé de DLEC de travailler dans Axelor en français, par conversation, depuis son téléphone ou un ordinateur. Il fait une vente complète, du devis à l'encaissement, en suivant les rôles de la boutique. Un écran **Reportings** donne le point de la journée, de la semaine ou du mois.

Tout passe par le compte Axelor de la personne connectée. Le chatbot n'a pas de droits propres : ce qu'Axelor refuse à un vendeur, le chatbot le refuse aussi.

## Ce que contient la version

### Conversation

- **Vente complète :** client, devis, commande, livraison, facture, validation et paiement (espèces, MTN MoMo).
  - Chaque action qui modifie Axelor montre d'abord un aperçu. Elle ne s'exécute qu'après « Oui, je confirme ».
  - Un double clic n'envoie qu'une seule confirmation.
  - Une commande ne reçoit jamais deux factures.
- **Lecture :** ventes du jour, meilleures ventes, marge (gérant seulement), stock par emplacement, mouvements, factures, clients.
- **Stock et achats :**
  - transfert de la Réserve vers la Boutique ;
  - commande fournisseur. Elle est créée « demandée » et reste à valider dans Axelor une fois le prix confirmé.
- **Installation (admin) :** six outils et une carte d'avancement, actuellement à 7/7.
- **Refus clairs :** quand un rôle n'a pas le droit, le message est en français et indique à qui s'adresser.
- **Historique :** les conversations récentes, avec un bouton pour les effacer.

### Écran Reportings

- **Périodes :** Aujourd'hui, 7 jours ou Mois, toujours comparés à la période d'avant.
- **L'essentiel :** trois ou quatre points à traiter, chacun avec un bouton :
  - **Transférer :** réassort de la Boutique depuis la Réserve ;
  - **Commander :** commande fournisseur ;
  - **Relancer :** message WhatsApp préparé, que l'utilisateur envoie lui-même ;
  - **Clôturer :** comptage de la caisse et écart, partagé au gérant.
- **Blocs selon le rôle :**

  | Rôle | Ce qu'il voit | Boutons |
  |---|---|---|
  | Gérant | tout, marge comprise | Transférer, Commander, Relancer |
  | Caisse, comptabilité | encaissements, factures à encaisser | Relancer, Clôturer |
  | Vendeur | ses propres ventes et sa part | aucun |
  | Magasinier, livreur | ruptures, réassort, mouvements | Transférer (et Commander pour le magasinier) |
  | Admin | pas d'écran Reportings (il gère l'installation et les mises à jour) | — |

- **Partager le point :** texte prêt pour WhatsApp, **sans la marge**.
- **Questions :** une question posée depuis l'écran porte sur la période affichée.

### Interface

- Pensée d'abord pour le téléphone, qui représente environ 80 % de l'usage.
- Thèmes sombre et clair.
- Connexion avec le code de vérification (2FA) pour les comptes qui l'ont activée.

## D'où viennent les chiffres

Tous les chiffres sont lus **en direct dans Axelor**, avec la session de la personne connectée. Le chatbot ne garde aucune copie des données ; le serveur garde seulement un résultat pendant 60 secondes pour éviter de relire Axelor à chaque clic, et le bouton ⟳ force une nouvelle lecture.

| Chiffre | Source dans Axelor |
|---|---|
| Ventes, commandes, panier moyen | commandes client confirmées ou terminées, par date de confirmation |
| Marge brute | marge calculée par Axelor sur ces commandes (gérant seulement) |
| Encaissements, paiements fournisseurs | paiements de factures validés, par date et par mode de paiement |
| À encaisser | factures client validées avec un reste à payer |
| Stock, ruptures, réassort | quantités réelles par emplacement (Boutique, Réserve), articles stockés et vendables |
| Mouvements | mouvements de stock de la période |

Le modèle de langage n'intervient pas dans l'écran Reportings : les constats de « L'essentiel » sont calculés par des règles fixes. Il n'y a donc ni chiffre inventé ni quota consommé.

Deux éléments ne sont pas des données d'Axelor :

- **Les espèces comptées** dans la clôture de caisse : c'est la caissière qui les saisit. Les espèces attendues, elles, viennent d'Axelor. Le comptage n'est pas enregistré dans Axelor.
- **Le texte de relance WhatsApp :** il est préparé par l'écran à partir de la facture et reste modifiable.

## Sécurité

- **Clés :** aucune clé (LLM, API Axelor) n'arrive au navigateur. Le chatbot ne se connecte jamais avec la clé admin.
- **Actions directes de l'écran Reportings :** liste blanche de deux actions (transfert, commande fournisseur), paramètres vérifiés et limite de débit.
- **Réseau :** CORS fermé et politique de contenu stricte. Les ports 8080 et 8090 restent privés.
- **Journaux :** ni mot de passe, ni jeton, ni contenu de facture.
- **Dépôt public :** il ne contient aucun secret. Les fichiers `.env` ne sont pas suivis.

## Tests

La suite Playwright (`chatbot/web/tests/e2e.py`) passe entièrement le 11/12/2026 :

- écrans de connexion, y compris un mot de passe refusé ;
- deux ventes complètes par vendeur2, sur ordinateur puis sur téléphone, avec un refus de droits ;
- validation et encaissement par la caisse, en MTN et en espèces, avec un seul paiement vérifié dans Axelor ;
- gérant : ventes du jour et bénéfice ;
- admin : avancement de l'installation ;
- Reportings :
  - indicateurs et marge pour le gérant ;
  - aperçu de commande fournisseur ;
  - pas de débordement sur téléphone ;
  - clôture de caisse ;
  - vendeur sans bouton d'action ni marge.

Les captures d'écran sont dans [`web/docs/captures/`](../web/docs/captures/).

## Données créées pendant les tests

Ce sont des documents de test, créés par les tests ou à la main, et ils figurent dans les chiffres de la période :

- **Ventes de test** DV260015 à DV260018, facturées FC260011 à FC260014 et payées. Deux factures brouillon en double ont été annulées.
- **Transfert demandé :** MI260003, 10 × VEL-002 de la Réserve vers la Boutique.
- **Transfert d'essai et son retour :** MI260004 (4 × GEM-003 vers la Boutique), puis MI260005 (retour en Réserve). Le stock est inchangé.

## Limites connues

- **Commandes fournisseur :** elles sont créées « demandées » et doivent être validées dans Axelor. Aucun article n'a de fournisseur par défaut, donc le chatbot demande « Fournisseur Chine » ou « Fournisseur local ».
- **Clôture de caisse :** elle n'est pas enregistrée dans Axelor ; elle est seulement partagée.
- **Modèle de langage :** la conversation dépend de son quota. Quand Groq est épuisé, Gemini prend le relais. L'écran Reportings n'est pas concerné.
- **Compte `vendeur2.demo` :** la connexion est refusée par Axelor. Le compte de test utilisé est `vendeur2`.

## Pistes pour la suite

- Enregistrer la clôture de caisse dans Axelor, une fois le circuit comptable choisi par DLEC.
- Renseigner un fournisseur par défaut sur les articles pour que « Commander » ne pose plus la question.
- Décider si les raccourcis Ventes, Stock, Factures et Bénéfice de l'ESPACE restent à côté de Reportings.

## Documents utiles

- [`DESIGN.md`](DESIGN.md) : règles de l'interface, dont l'écran Reportings.
- [`../web/README.md`](../web/README.md) : lancement, API du serveur, tests.
- [`releve_actions.md`](releve_actions.md) : actions Axelor utilisées par les outils.
