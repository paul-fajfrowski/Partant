# Partant — contexte commun ChatGPT et Codex

Dernière mise à jour : 22 décembre 2026. Document de passage entre les discussions produit et le développement. Il ne crée ni synchronisation automatique des conversations ni connexion aux fichiers locaux depuis ChatGPT.

## Organisation souhaitée par Paul

- Projet nommé « Partant » dans les deux espaces.
- ChatGPT : réflexion produit, parcours, arbitrages, stratégie et préparation du lancement.
- Codex : code, tests, audit technique, application React Native et WebApp.
- Discussions séparées ; décisions validées et état du projet partagés par ce document et les comptes rendus versionnés.
- Une idée discutée n'est pas automatiquement une décision validée, et une décision validée n'est pas automatiquement une fonctionnalité livrée.

## Produit

Marketplace locale de coachs sportifs : découvrir une personne, comparer ses offres et prix, consulter ses disponibilités et réserver directement. Deux entrées coexistent : « trouver le bon coach » et « trouver un coach disponible au moment choisi ».

Client : découverte locale, filtres discipline/date/prix/format, profils, favoris, réservation individuelle/duo/groupe, gestion de séance, messages, notifications, avis.

Coach : dossier professionnel, offres/tarifs, lieux, plages choisies librement, cours en groupe avec capacité, agenda, gestion des clients et réservations, échanges et préférences. Espace équipe pour examiner les dossiers avec droits et MFA.

## Décisions à préserver

- React Native + TypeScript + Expo, avec source commune native et React Native Web. Aucun développement Swift séparé.
- Prototype HTML archivé comme référence ; évolutions dans le code partagé de l'application.
- DA monochrome, noir/blanc, Hanken Grotesk, boutons pilules, surfaces arrondies, photographie et sobriété. Pas de refonte implicite ni de copie de Planity/Doctolib.
- Horaires choisis par le coach ; pas de cadence ni pause/espacement imposés par la plateforme.
- Séparation des rôles client/coach réels ; les bascules de comptes de démonstration ne sont pas un parcours public.
- Exploration invité autorisée, connexion requise pour les actions importantes ; onboarding client court et facultatif.
- Dossier coach obligatoire avant publication ; pièces communes réutilisées, qualifications adaptées aux pratiques, validation humaine. Pas d'auto-validation ni de nouvelle discipline héritant automatiquement d'une validation.
- Messages dans leur espace dédié ; notifications métier séparées, catégories et actions à traiter distinctes de la lecture.
- Ne pas ajouter des fonctionnalités uniquement pour enrichir le catalogue. Priorité à la première réservation et à la gestion quotidienne du coach.

## État vérifié le 22 décembre 2026

Référence GitHub : https://github.com/paul-fajfrowski/Partant — corrections de décembre poussées sur main dans `3a25dc7` le 22 décembre, sur la base `3889bd8` du 13 octobre. Livraison produit 38 précédemment poussée ; corrections F01/F02 intégrées ensuite. Branche `feature/03-equipe-dossiers`, dernier commit `f121514`, encore séparée : tests et compte rendu de recette partielle du 15 octobre.

Le périmètre UI/métier est avancé. Le paiement et les remboursements restent simulés. Paul confirme ne pas avoir créé de compte Stripe, acheté de domaine ou préparé d'adresse e-mail Partant.

Serveur de développement contrôlé : 2 membres équipe, 4 configurations coach dont 0 publiée, 3 offres, 0 réservation, 0 groupe, 0 appareil push, 0 lien Calendar. Ces chiffres sont datés et ne décrivent pas nécessairement un autre environnement.

Audit du 22 décembre : TypeScript et export web réussis ; 12 suites navigateur réussies ; 20 états responsive/axe sans anomalie détectée sur les règles exécutées ; 40 états de navigation capturés sans débordement/exception. Le second audit a obtenu un passage complet 49/49 métier/DOM. De nouveaux avis de sécurité ont été relevés. Aucun nouveau test iPhone physique ni encaissement réel réalisé dans ces audits.

Après accord de Paul, corrections dans la source commune : [livraison 39](corrections-audit-39.md). Explorer plus compact, formules desktop lisibles, signal de non-lus client, dossier contextualisé, raisons de non-disponibilité des offres, titres/annonces/accès clavier, pagination du rendu et protection des scripts web préparée. Les versions compatibles des dépendances ont été actualisées ; plus d’avis critique remonté, mais huit avis racines restent ouverts et le contrôle de dépendances reste rouge. Les preuves et limites de la recette finale sont dans ce document. Code et preuves poussés sur GitHub `main` (`3a25dc7`) : le collègue doit récupérer cette branche et reconstruire. Aucun déploiement. Paul a précisé ensuite qu’il ne souhaite pas publier pour le moment : hébergement web et TestFlight reportés, aucun compte ni canal de distribution créé. Le premier contrôle GitHub a échoué avant les tests sur Ubuntu 26.04 non supporté par Playwright ; runner fixé sur Ubuntu 24.04, sans désactiver le contrôle des dépendances.

Recette finale des corrections : **50/50 suites métier/DOM, 13/13 suites navigateur**, suite 39 enrichie à 19 contrôles réussis, 20 états responsive/axe sans anomalie détectée sur les règles exécutées ; TypeScript, exports web/iOS Hermes et contrôle de séparation démo/production réussis. Cela ne remplace ni la recette physique ni la fermeture des prérequis publics.

## Objectif de lancement

Paul souhaite une **ouverture publique large dès le départ**, avant le 31 décembre 2026, avec un périmètre utilisable. Objectif conditionnel : la date d’acceptation Apple n’est pas garantie. Ne pas remplacer cette cible par une bêta sans son accord.

Blocages prioritaires :
1. Paiement marketplace réel, commission, remboursements et versements si lancement commercial payant.
2. Terminer l'examen des dossiers, publier de vrais coachs puis valider les réservations entre comptes/appareils.
3. Domaine, expéditeur e-mail et assistance joignable ; réception et retours de connexion testés.
4. Identité juridique/contact, information publique et conservation à finaliser ; suppression et révocation Apple à vérifier.
5. Dernier binaire iPhone signé, recette réelle et préparation Store/hébergement public.
6. Dépendances, sauvegarde/restauration, surveillance et responsable d'incident.
7. Tester les push/Calendar réellement si ces intégrations sont proposées au lancement.
8. Mesurer la capacité serveur, paginer les lectures chaudes et découpler les révisions selon les résultats. Le benchmark local synthétique et la pagination de rendu de décembre ne lèvent pas ce blocage.

Les améliorations UX ci-dessus sont maintenant codées et poussées dans la source partagée, sans refonte de la DA ni changement des règles de planning. La recette sur appareil et le déploiement de l’export public restent à faire ; ne pas assimiler « codé » à « disponible pour les utilisateurs ».

## Sources et façon de rester alignés

- `AGENTS.md` : décisions et contraintes de développement.
- `ETAT_DU_PROJET.md` : transfert historique du 6 octobre, à compléter avec les documents suivants.
- `docs/plan-reprise-features.md` : plan de recette par lot.
- `docs/f02-auth-sessions.md` et, sur sa branche, `docs/f03-equipe-dossiers.md`.
- `docs/audit-reprise-2026-12-22.md` : audit de reprise, désormais versionné sur main.
- `docs/audit-complet-partant-2026-12-22.md` et ses annexes : audit complémentaire, preuve de départ conservée.
- `docs/corrections-audit-39.md` : changements autorisés ensuite, preuves et blocages restants.

Dans ChatGPT, ajouter ce fichier et le dernier audit aux sources du projet. Dans Codex, lire ces documents depuis la copie du dépôt. Après une décision produit validée, transmettre son résumé à Codex ; après une livraison, actualiser ce contexte avec le commit, les tests et les limites, puis remplacer sa copie dans ChatGPT. Un même nom de projet ne synchronise pas ces copies.

Ne jamais joindre les clés privées Apple, JSON OAuth, fichiers `.env`, secrets serveur, dossiers personnels de coachs ou exports de données privées au contexte partagé.

## Instructions proposées pour le projet ChatGPT

« Tu m'accompagnes sur Partant pour les décisions produit, UX et lancement. Appuie-toi sur les documents datés du projet. Distingue toujours proposé, validé, codé, testé et déployé. Préserve la DA, la simplicité et les décisions ci-dessus. Ne considère pas les services simulés comme opérationnels. Lorsque nous validons une évolution, termine par un bref résumé transmissible à Codex : problème, décision, périmètre, critères d'acceptation et points à confirmer. N'annonce aucune modification du code sans preuve d'une livraison. »
