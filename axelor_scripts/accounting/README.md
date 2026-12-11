# Modèle de plan comptable SYSCOHADA pour DLEC

`SYSCOHADA_DLEC.zip` est un modèle de plan comptable importable par Axelor 9.0 (Comptabilité → Configuration → Modèles de plan comptable). Axelor attend une archive ZIP au format de `FRA_PCG.zip`, et non un CSV seul : c'est la cause de l'échec de l'import du 30/11.

## Contenu

| Élément | Détail |
| --- | --- |
| Plan de comptes | 225 comptes SYSCOHADA révisé (classes 1 à 8), plus une racine et 8 comptes de classe (vues) |
| TVA | `TVA_V_1925` collectée 19,25 % (4431), `TVA_A_1925` déductible 19,25 % (4452, immobilisations 4451), exonérations `TVA_V_EXO` et `TVA_A_EXO` |
| Journaux | VTE ventes, AVV avoirs clients, ACH achats, AVA avoirs fournisseurs, BNQ banque, CAI caisse, MOB mobile money, ODA, ODM, ANV ; chacun a sa séquence |
| Modes de paiement | ESPECES et DEC_ESP → 571 / CAI ; MTN MOMO et ORANGE MONEY → 551 / MOB ; ENC_VIR et DEC_VIR → 521 / BNQ |
| Séquences de gestion | devis et commandes clients DV, commandes fournisseurs CF, inventaires INV, mouvements internes MI, livraisons BL, réceptions BR |
| Configuration société | clients 411, fournisseurs 401, acomptes 4191 / 4091, douteux 416, personnel 422, résultat 131 / 139, change 776 / 676, virements internes 585, séquences de factures FC / AC / FF / AF |

## Régénérer l'archive

```bash
cd axelor_scripts/accounting
python build_syscohada_zip.py
```

Le script lit `source/FRA_PCG.zip` (structure et colonnes) et `source/plan_comptable_syscohada_axelor.csv` (comptes). Il vérifie toutes les références croisées (comptes, taxes, journaux, séquences, modes de paiement) avant d'écrire le ZIP. Il ne se connecte pas à Axelor.

## Limites connues

- Les comptes 701 et 601 ne se règlent pas dans la configuration de la société. Axelor les prend dans la famille comptable de l'article : il faut créer, après l'import, des familles comptables (par exemple Marchandises avec 701 / 601 et TVA 19,25 %) et les affecter aux articles.
- Les comptes d'ouverture et de clôture d'exercice, d'escomptes et d'affacturage restent vides : ils n'existent pas dans le plan source.
- Les données propres à la France sont vidées : DAS2, CFONB, positions fiscales UE, rapports comptables PCG, catégories d'immobilisations.
