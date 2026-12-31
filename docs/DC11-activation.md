# EDENLIFE V2 — Adhésions et courriels

## Parcours

- Le bouton **Agir** ouvre les actions rapides à côté d’ELI. L’infolettre figure juste avant le pied de page sur l’accueil et dans le pied de page des autres pages.
- Le formulaire /fr/register crée une demande, sans mot de passe. Remplacer fr par en ou es pour les deux autres langues. Les 11 coordinations proposées correspondent aux unités de niveau 1 d’Haïti. Les autres territoires disposent du lien de contact.
- Le CD ou le SDRH disposant d’un mandat actif pour la même unité, d’un compte actif, d’un courriel confirmé et de la double authentification peut traiter les demandes dans /fr/dashboard/adhesions. Une seule décision est requise et la première décision clôt la demande. Le système conserve le mandat, la date et l’auteur. L’accord concerne le dossier. Il ne crée pas automatiquement un compte ni un accès institutionnel.
- Sans mandat, la demande reste en attente. Attribuer uniquement les mandats approuvés par la Direction dans le circuit institutionnel existant.

## Mise en service

1. Déployer la branche v2/global-platform-preview dans le projet Vercel edenlife-global-v2-preview en mode Preview. Conserver la liaison avec la base V2. Les deux migrations DC11 ont déjà été appliquées sur cette base.
2. Vérifier les sept boîtes de src/lib/mailboxes.json et les enregistrements MX chez le fournisseur de messagerie choisi. Conserver les enregistrements existants lors du transfert. Ne changer les MX qu’après préparation des boîtes.
3. Authentifier le domaine et l’expéditeur infolettre@edenlifeintl.org auprès de Brevo. Les messages généraux vont à contact@edenlifeintl.org, les partenariats à partenaires@edenlifeintl.org et les notifications et réponses d’adhésion à adhesion@edenlifeintl.org. Dans les messages internes de contact et partenariat, le champ de réponse vise le demandeur.
4. Renseigner les variables serveur indiquées dans DC10-preproduction.md. Utiliser le même expéditeur et la même adresse de réponse dans les trois modèles de double confirmation. Activer ELI_MAIL_ENABLED=true uniquement pour le test autorisé. Ce réglage concerne les messages transactionnels de l’application.
5. Configurer le SMTP de Supabase Auth séparément pour la récupération des comptes et les invitations, avec l’expéditeur vérifié, puis vérifier les URL de retour. Les clés API et identifiants SMTP restent hors Git.
6. Sans configuration d’infolettre ou en cas d’échec du prestataire, le formulaire enregistre une demande dans edenlife_private.dc11_newsletter. Le champ requested_at reste vide. Reprendre les demandes en attente par double confirmation avant toute campagne. Aucune inscription marketing ne doit être présumée. La reprise des demandes antérieures est manuelle.
7. Tester avec deux mandats de recette départementaux et des boîtes contrôlées. Contrôler réception, réponses, validation, refus et désabonnement. Les notifications transactionnelles sont tentées lors de l’action. En cas d’échec les dossiers restent enregistrés, sans réexpédition automatique.
