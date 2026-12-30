# DC-10 — Recette de préproduction

La branche de travail est `v2/global-platform-preview`. Le déploiement Git automatique de cette branche est désactivé dans `vercel.json`. Conserver le projet V2 et la base V2 indépendants de la production.

## Infolettre

Le formulaire du pied de page appelle `POST /api/newsletter`. La configuration est exclusivement côté serveur. Ne jamais placer de clé dans Git, dans un nom NEXT_PUBLIC ou dans un rapport.

| Variable | Valeur attendue |
| --- | --- |
| ELI_BREVO_API_KEY | Clé de l’espace EDENLIFE |
| ELI_BREVO_LIST_FR, ELI_BREVO_LIST_EN, ELI_BREVO_LIST_ES | Identifiants numériques des listes de test, une par langue |
| ELI_BREVO_TEMPLATE_FR, ELI_BREVO_TEMPLATE_EN, ELI_BREVO_TEMPLATE_ES | Identifiants des modèles de double confirmation dans chaque langue |
| ELI_NEWSLETTER_ORIGIN | Origine HTTPS de la préproduction sans chemin ni barre finale |

Vérifier les [paramètres de double confirmation Brevo](https://developers.brevo.com/reference/create-doi-contact). Utiliser une adresse de test autorisée. Vérifier le lien de confirmation dans chaque modèle, le retour vers la page de la bonne langue, la présence dans la liste après confirmation, puis le désabonnement. Le code 202 signifie que le fournisseur a accepté la demande. Le code 503 indique un service indisponible. La limitation locale des répétitions ne couvre qu’une instance. Configurer une limite partagée avant ouverture au public.

## Propositions de partenariat

Les pages /fr/partenaires, /en/partenaires et /es/partenaires partagent le formulaire de contact. La table V2 contact_messages reçoit le pays dans country_iso et le nom de l’organisation et la catégorie dans subject avec le préfixe [PARTENARIAT]. Aucun rôle interne n’est créé. Vérifier la réception avec une proposition de test autorisée. Contrôler aussi la conservation des champs après un échec.

## Contrôles

Exécuter `node --test tests/dc10.mjs` sous Node 24, puis `npx tsc --noEmit` et `npx next build --webpack`. Tester le menu mobile, Échap, les cinq bannières, le choix de langue avec ancre et les formulaires. Vérifier la connexion, la récupération du compte et les espaces avec des comptes de recette. Pour les dons, utiliser uniquement Stripe en mode test. Vérifier les retours dans les trois langues. Les paramètres de retour seuls ne constituent pas une preuve de paiement.
