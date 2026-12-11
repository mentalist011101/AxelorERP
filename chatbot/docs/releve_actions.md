# Relevé des actions Axelor (AOS 9.0.20, plateforme 8.2.3)

Relevé fait le 9 décembre 2026 avec Playwright, dans l'interface web, avec les comptes DLEC :
vendeur2 pour les étapes 1 à 6 et 10, caisse pour les étapes 7 à 9, magasinier pour les étapes 11 à 15.
Pour chaque étape, on liste les appels `POST /ws/action` et les écritures `/ws/rest`, dans l'ordre.
Les appels d'affichage sont omis (ouverture de menu, `findFilters`, `moreAttrs`, recherches).
Aucun mot de passe ni jeton ne figure ici.

Documents de test créés : devis/commande **DV260006** (id 7), livraison **BL260006** (id 11),
facture **FC260003** (id 6, 4 174 FCFA TTC), paiement id 5, client **P0009** (id 13),
inventaire **INV260004** (id 6, validé, sans lignes).

## Mécanique commune

Corps d'un appel d'action :

```json
POST /ws/action
{"action": "<nom>", "model": "<modèle>",
 "data": {"context": {"_model": "<modèle>", "id": 7, "_signal": "<bouton>", "_source": "<bouton>", "...": "..."}}}
```

- Le contexte contient tout le formulaire. Les champs qui comptent sont `_model`, `id`, `statusSelect`, `_signal`/`_source` (nom du bouton) et les champs métier cités à chaque étape.
- Une réponse `{"save": true, "pending": "<action>[n]"}` veut dire : le client enregistre d'abord la fiche avec `POST /ws/rest/<modèle>` (`id` + `version` + champs modifiés), puis il rappelle `/ws/action` avec l'action `pending`. Il recommence tant que la réponse contient un `pending` non vide.
- `{"reload": true}` veut dire que le serveur a modifié la fiche : il faut la relire.
- Création d'une fiche : `POST /ws/rest/<modèle>` avec `{"data": {...}}` sans `id`. La réponse contient `id` et `version`.
- Les actions s'exécutent avec les droits de l'utilisateur connecté (session `/callback`, en-tête `X-CSRF-Token`). Une action refusée répond `status: -1` avec un message « not authorized ».

## 1. Devis avec une ligne (vendeur2)

1. `action-sale-order-method-set-client-partner-domain` (SaleOrder, `_source: clientPartner`) : filtre de la liste des clients.
2. `action-sale-order-method-client-partner-onchange` : contexte `clientPartner {id: 5}`, `company {id: 1}`, `stockLocation {id: 2, Boutique}`. Remplit le mode de paiement, les adresses et les taxes.
3. `action-sale-order-line-method-domain-product` (SaleOrderLine, `_source: product`).
4. `action-sale-order-line-method-get-product-information` (SaleOrderLine) : renvoie le prix, la taxe, l'unité et les totaux de la ligne.
5. `action-sale-order-method-on-line-change` (SaleOrder, `_source: saleOrderLineList`) : recalcule les totaux.
6. `action-budget-sale-order-group-on-save` → `save` + `pending [3]`.
7. **`POST /ws/rest/com.axelor.apps.sale.db.SaleOrder`** (création, réponse `id 7`). Corps minimal utile :

   ```json
   {"data": {"clientPartner": {"id": 5}, "company": {"id": 1}, "stockLocation": {"id": 2},
             "paymentMode": {"id": 3}, "currency": {"id": 157}, "statusSelect": 1,
             "saleOrderLineList": [{"product": {"id": 2}, "productName": "Chaîne de vélo",
                                    "qty": 1, "price": "3500.00", "unit": {"id": 1},
                                    "typeSelect": 0, "saleSupplySelect": 1,
                                    "exTaxTotal": "3500", "inTaxTotal": "4174"}]}}
   ```

   L'interface envoie aussi tous les totaux calculés (taxTotal, companyExTaxTotal, etc.). Sans l'interface, il faut faire ces calculs soi-même, ou rappeler les actions 4 et 5.
8. `action-budget-sale-order-group-on-save[3]`, puis un second `POST /ws/rest/.../SaleOrder` (`id`, `version`, `fullName`).

## 2. Finaliser le devis (vendeur2)

1. `action-group-sale-order-finalize-quotation` (`_signal: finalizeBtn`, `id: 7`, `statusSelect: 1`) → `save` + `pending [1]`.
2. `action-group-sale-order-finalize-quotation[1]` → `reload`. La fiche passe à `statusSelect 2` et reçoit le numéro DV260006.

## 3. Confirmer la commande (vendeur2)

Séquence relevée dans le journal serveur (la capture navigateur de cette étape est vide, car Chromium a planté) :

1. `action-sale-group-confirmed` (bouton « Confirm order »)
2. `action-sale-order-method-check-before-confirm`
3. `action-sale-order-method-fill-incoterm-if-required`. L'Incoterm est obligatoire si le pays de l'adresse du lieu de stock diffère du pays de livraison.
4. `save` (`POST /ws/rest/.../SaleOrder`)
5. `action-sale-group-confirmed[3]` → `action-sale-order-method-confirm`. Résultat : `statusSelect 3` et génération du bon de livraison BL260006.

## 4. Réserver tout (vendeur2)

1. `save,action-sale-order-method-reserve-all` (SaleOrder `id 7`, `statusSelect 3`, `_signal: reserveAllItem`) → `save` + `pending`.
2. `action-sale-order-method-reserve-all` → `reload`.

## 5. Réaliser la livraison (vendeur2, sur le StockMove)

1. `action-supplychain-stock-move-method-check-qty-greater-than-remaining-qty-to-receive,action-group-stock-stockmove-realize-click`. StockMove `id 11`, `typeSelect 2` (sortie), `statusSelect 2` (planifié), `_signal: realizeBtn`.
2. `action-group-stock-stockmove-realize-click[1]` → valeur `isValidWAP`, `reload` + `pending [5]`.
3. `action-group-stock-stockmove-realize-click[5]` : la fiche est à `statusSelect 3` (réalisée) → `save`.

## 6. Générer la facture depuis la commande (vendeur2)

1. `action-supplychain-sale-order-group-generate-invoice` (SaleOrder `id 7`) → `save` + `pending [1]`.
2. `action-supplychain-sale-order-group-generate-invoice[1]` → ouvre l'assistant `sale-order-invoicing-wizard-form`.
3. `action-group-sale-order-invoicing-wizard-generate`. Contexte : `id 7`, **`operationSelect 1`** (facture complète), `amountToInvoice 0`, `_signal: createInvoiceBtn`. Le serveur crée la facture brouillon (id 6) et répond `canClose` + la vue de la facture.

## 7. Valider la facture (caisse)

1. `action-invoice-group-on-validate`. Invoice `id 6`, `operationTypeSelect 3` (vente client), `statusSelect 1`, `_signal: validateBtn` → `save` + `pending`.
2. `action-invoice-group-before-validate[4],action-invoice-group-on-validate[1]` → valeurs `invoiceTermList` et `invoiceCategorySelect`, puis `save`.
3. `POST /ws/rest/com.axelor.apps.account.db.Invoice` (`id`, `version`, `invoiceTermList`, `invoiceCategorySelect`).
4. `action-invoice-group-before-validate[10],action-invoice-group-on-validate[1]` → `reload`. Résultat : `statusSelect 2` (validée).

## 8. Ventiler la facture (caisse)

1. `action-budget-invoice-group-ventilate-button` (Invoice `id 6`, `statusSelect 2`, `_signal: ventilateBtn`) → `invoiceTermList` + `save` + `pending [2]`.
2. `POST /ws/rest/.../Invoice` (`id`, `version`, `invoiceTermList`).
3. `action-invoice-group-ventilate-button[2]` → `reload`. Résultat : `statusSelect 3`, numéro **FC260003**, écriture VTE (411 D 4 174 / 701 C 3 500 / 4431 C 674).

La ventilation exige un modèle d'impression (`PrintingTemplate`) configuré.

## 9. Paiement en espèces (caisse)

1. `action-invoice-group-add-invoice-payment` (Invoice `id 6`, `statusSelect 3`, `_signal: addPaymentBtn`) → `save` + `pending [1]`.
2. `action-invoice-group-add-invoice-payment[1]` → ouvre le formulaire InvoicePayment.
3. `action-invoice-payment-method-check-and-save,save,close` (InvoicePayment, `amount "4174"`, `paymentMode {id 3, ESPECES}`, `typeSelect 2`, `_signal: saveBtn`) → `save` + `pending close`.
4. **`POST /ws/rest/com.axelor.apps.account.db.InvoicePayment`** (création, réponse `id 5`). Corps minimal utile :

   ```json
   {"data": {"invoice": {"id": 6}, "amount": "4174", "paymentDate": "2026-12-09",
             "paymentMode": {"id": 3}, "currency": {"id": 157},
             "typeSelect": 2, "statusSelect": 0}}
   ```

   Résultat : écriture CAI (571 D 4 174 / 411 C 4 174) et facture soldée.

## 10. Créer un client (vendeur2)

1. `action-group-base-partner-contact-name-onchange` (Partner, `_source: name`) → valeurs `fullName` et `simpleFullName`, plus une alerte en cas de doublon (`duplicatePartnerText`).
2. `crm-action-partner-group-onsave` → `partnerAddressList` et `mainAddress`, puis `save` + `pending`.
3. **`POST /ws/rest/com.axelor.apps.base.db.Partner`** (création, réponse `id 13`, code P0009). Corps minimal utile :

   ```json
   {"data": {"name": "Client test relevé", "partnerTypeSelect": 1, "isCustomer": true,
             "companySet": [{"id": 1}], "currency": {"id": 157},
             "inPaymentMode": {"id": 3}, "user": {"id": 38}}}
   ```

   `partnerTypeSelect` vaut 1 pour une société et 2 pour un particulier. Les autres valeurs (statut « To be processed », mode de paiement sortant, format d'envoi) viennent des valeurs par défaut.
4. `action-partner-group-onsave[6],crm-action-partner-group-onsave[2]`, puis `POST /ws/rest/.../Partner` (`id`, `version`).

## 11. Créer un inventaire (magasinier)

1. `action-inventory-attrs-set-location-domain` (Inventory, `_source: stockLocation`) : appelé deux fois, à vide puis avec Boutique.
2. **`POST /ws/rest/com.axelor.apps.stock.db.Inventory`** (création, réponse `id 6`). Corps minimal utile :

   ```json
   {"data": {"company": {"id": 1}, "stockLocation": {"id": 2}, "typeSelect": 1,
             "statusSelect": 1, "plannedStartDateT": "2026-12-09T08:00:00.000Z",
             "plannedEndDateT": "2026-12-09T18:00:00.000Z", "includeSubStockLocation": true,
             "formatSelect": "printingTemplate"}}
   ```

   `typeSelect` est obligatoire, avec 1 pour un inventaire annuel et 2 pour un comptage tournant. Si ce champ est vide, l'enregistrement est refusé sans message.

## 12 à 15. Planifier, démarrer, terminer, valider (magasinier)

Les quatre boutons suivent le même schéma : `action-group-stock-inventory-<x>-click`, puis `[1]` (`reload`), puis `[3]` (`save`).

| Étape | Action (bouton) | statusSelect avant → après |
|---|---|---|
| Planifier | `action-group-stock-inventory-plan-click` (`planBtn`) | 1 → 2, numéro INV260004 attribué (`POST /ws/rest/.../Inventory` avec `inventorySeq`) |
| Démarrer | `action-group-stock-inventory-start-click` (`startBtn`) | 2 → 3 |
| Terminer | `action-group-stock-inventory-complete-click` (`completeBtn`) | 3 → 4 |
| Valider | `action-group-stock-inventory-validate-click` (`validateBtn`) | 4 → 5, `validatedBy` = magasinier |

Contexte utile : `id`, `statusSelect`, `stockLocation`, `typeSelect`, `company`, `_signal`.
Dans ce relevé, l'inventaire n'avait aucune ligne : le bouton « Fill inventory » n'a pas été utilisé, donc la validation n'a créé aucun mouvement de stock. Pour un inventaire réel, les lignes (`inventoryLineList` avec `product`, `currentQty`, `realQty`) se remplissent entre le démarrage et la fin.

## Ajouts constatés en écrivant les outils (10/12)

Le relevé ne montre pas tout. Certains appels se font à l'ouverture d'un formulaire, et les omettre casse la suite :

- **Nouveau devis** : `action-sale-order-method-onnew` donne les valeurs par défaut (vendeur, devise, `printingSettings`…). Sans `printingSettings`, la facture qui en découle ne peut pas être ventilée (« Missing HeaderHeight, FooterHeight, AddressPositionSelect parameter(s) »), et l'erreur n'arrive que dans un message `info`.
- **Ligne de devis** : le contexte `_parent` doit contenir `_model`, sinon `get-product-information` ne renvoie ni prix, ni unité, ni taxe.
- **Assistant de facturation** : `action-group-sale-order-invoicing-wizard-onload` doit être appelé avant `…-wizard-generate`, sinon Axelor répond « Please enter amount to invoice ».
- **Paiement** : le formulaire s'ouvre avec la facture dans `_invoice`, et `action-invoice-payment-group-new` prépare `invoiceTermPaymentList`. Un InvoicePayment créé sans cette liste solde la facture **sans écriture de trésorerie**.
- **Enregistrement** : chaque objet lié doit être envoyé sous la forme `{id}`. Un objet complet, avec sa `version`, est traité comme une mise à jour de cet objet, et Axelor la refuse au rôle (« not authorized »).
- **Client** : le vendeur et la caisse n'ont pas le droit de créer une Address. Le client est donc créé sans adresse, et sa facture est bloquée (« Invoicing address missing »).
