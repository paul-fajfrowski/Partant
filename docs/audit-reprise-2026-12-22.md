# Partant — audit de reprise et décision de lancement

22 décembre 2026. Cible souhaitée : publication avant le 31 décembre. Audit sans modification produit, sans achat, sans déploiement et sans écriture sur les comptes réels.

## Avis et décision

Le produit dispose déjà du périmètre fonctionnel nécessaire à une première marketplace. Sa direction artistique est cohérente, l'agenda distingue les ouvertures des rendez-vous, les dossiers sont structurés et les sources native/web sont communes. Une nouvelle refonte ou de nouvelles fonctionnalités commerciales retarderaient la sortie sans résoudre les risques principaux.

**Décision à cette date : pas de feu vert pour un lancement commercial.** Le paiement est simulé, aucun coach n'est publié sur le serveur de développement contrôlé et le parcours opérationnel complet n'est pas validé. La maturité visuelle ne se traduit pas par un pourcentage fiable de préparation à la production. Une version réduite peut être excellente ; une réservation, un paiement ou une suppression de compte doivent néanmoins être fiables dans tout le périmètre ouvert.

Paul confirme le 22 décembre n'avoir créé ni compte Stripe, ni domaine, ni adresse e-mail Partant. Il reste neuf jours calendaires jusqu'au 31. Une soumission App Store peut être un objectif de travail conditionnel ; une acceptation Apple à date fixe ne peut pas être garantie. Prévoir une bêta limitée si les critères de sortie ne sont pas atteints, sans la présenter comme un lancement commercial.

## Périmètre et preuves

- Code contrôlé : dernier `origin/main`, `3889bd8` du 13 octobre, récupéré le 22 décembre. Copie isolée : `/Users/paulf/Developer/Partant-audit-decembre`. Les anciennes copies et modifications Xcode locales sont préservées.
- Branche distante F03 : `f121514`, deux commits non intégrés à main, essentiellement tests et compte rendu. Le compte rendu du 15 octobre décrit deux reviewers habilités, une MFA validée et une demande de complément ; la recette complète reste ouverte. Ne pas répéter l'ancien constat « aucun membre équipe ».
- Lecture des décisions, livraisons 33–38, plan de reprise, F02/F03 et sources communes. Inspection automatisée de 40 états client/coach à 390 et 1440 px, avec textes et captures ; inspection visuelle ciblée de l'exploration, profils, compte client, agenda mobile/desktop, offres, dossier et préférences. Des suites dédiées parcourent aussi les dialogues et transitions. **Ce n'est pas une manipulation exhaustive de chaque état possible.**
- TypeScript réussi ; reconstruction web depuis main réussie. 12/12 suites navigateur réussies. 20 états axe/responsive à 320/390/820/1440 : aucun débordement, exception JS ou violation des règles exécutées. Les 40 états de navigation n'ont pas présenté de débordement ni d'exception JS.
- Métier/DOM : 48/49 suites réussies au passage complet ; la dernière (régression dépendances F01) réussit ensuite, 15 contrôles, après installation propre de `tools/qa` depuis son lockfile. Il ne s’agit pas d’un second passage complet de 49 suites. Les fixtures simulent Auth/API : ce ne sont pas des transactions réelles.
- Lecture distante agrégée, sans adresses ni justificatifs : projet actif, PostgreSQL 17.6.1.166, 2 membres équipe, 4 configurations coach dont 0 publiée, 3 offres, 0 réservation, 0 groupe, 0 appareil push, 0 lien Calendar. C'est l'état de ce projet de développement, pas une preuve sur un éventuel autre environnement.
- Conseiller sécurité Supabase : avertissement protection des mots de passe compromis désactivée ; 13 informations RLS sans politique sur des tables privées. Ces dernières sont à interpréter avec leurs révocations d'accès et RPC, pas à « réparer » en ouvrant des politiques publiques. Pas de certification de sécurité complète.
- Contrôle dépendances : nouveaux avis non revus, garde-fou non vert. Les contrôles des mitigations existantes passent ; les nouveaux avis doivent être triés par exposition réelle, production/outillage et version corrigée. Ne pas lancer `audit fix --force` ni annoncer que tous les avis représentent des attaques exploitables.
- Pas de nouveau build Xcode signé, de manipulation sur iPhone, de connexion OAuth personnelle, de paiement, de push reçu ou de synchronisation réelle Calendar dans cet audit. Xcode 27 est installé ; aucun simulateur iOS n'était démarré. Les vues mobiles ci-dessus sont React Native Web, **pas** une preuve de rendu natif.
- Préparation : une première exécution a échoué faute de variables QA et à cause de dépendances anciennes réutilisées. Les dépendances mobile ont ensuite été installées depuis le lockfile et l'export reconstruit avec une clé fictive. Tests finaux sous Node 24.24.0, différent de 24.19.0 demandé par `.nvmrc` ; outils QA réutilisés pour le passage complet puis réinstallés pour le rejeu F01. Rejouer la CI propre avant livraison. L'outil navigateur intégré était indisponible ; Chrome automatisé a été utilisé.

## Blocages et critères d'acceptation

| ID | Priorité | Constat | Action et critère de sortie |
| --- | --- | --- | --- |
| R01 | P0 commercial | Checkout, paiements et remboursements explicitement simulés dans ProductApp/workflows | Intégrer le prestataire marketplace : compte coach, commission, encaissement, webhooks idempotents, remboursement et versement. Valider succès/échec/abandon/concurrence, puis activation réelle contrôlée. Ne pas simplement retirer le mot « simulé ». |
| R02 | P0 | Zéro coach publié et zéro réservation réelle dans l'environnement contrôlé | Finaliser F03 avec un examinateur humain, publier des coachs autorisés, puis réserver/modifier/annuler entre deux comptes et appareils. Aucun dossier réel auto-validé. |
| R03 | P0 public | `privacyContent.ts` : responsable/contact vides, durées et garanties encore à formaliser ; notice de test | Identité exacte, contact support, information publique, conditions applicables et règles de conservation validées. Vérifier suppression et traitement des demandes de bout en bout. Validation juridique adaptée, pas une case « accepter le RGPD ». |
| R04 | P0 acquisition | Absence de domaine/adresse dédiée confirmée ; réception e-mail limitée dans la recette F03 | Choisir le domaine et l'expéditeur, DNS et authentification d'envoi, retours OAuth web et natifs ; tester inscriptions/réinscriptions, délivrabilité et limites. Le lien e-mail peut rester si l'interface l'annonce : le code n'est pas une obligation MVP. |
| R05 | P0 distribution | Binaire natif actuel, environnement de production et fiche Store non validés | Archive signée du commit exact, test réel Apple/Google/e-mail, reprise après arrêt, déconnexion, photos, dossiers, clavier, retour et accessibilité ; politique/support accessibles et compte de revue utilisable. Dernière recette sur le binaire distribué. |
| R06 | P0 avant diffusion | Nouveaux avis de dépendances et maintenance serveur à réévaluer | Examiner/corriger les avis pertinents sans casser Expo/Pods ; tests et CI propre. Planifier maintenance avec sauvegarde. Aucun niveau de risque ne doit être déduit du seul compteur npm. |
| R07 | P0 à vérifier | Le worker d'effacement supprime Storage puis Auth ; aucune révocation explicite Apple trouvée dans la recherche ciblée des sources | Vérifier le comportement du fournisseur et couvrir la révocation Sign in with Apple dans le parcours d'effacement. Tester erreur/reprise. Ne pas assimiler suppression Auth à révocation Apple démontrée. |
| R08 | P0 exploitation | Sauvegarde/restauration complète, alertes et responsable d'incident non démontrés | Environnement de publication identifié, secrets séparés des fixtures, sauvegarde vérifiée, restauration en environnement isolé, alerte reçue et opérateur désigné. L'assistance doit être réellement traitée. |
| R09 | P1 / conditionnel | Aucun appareil push ni lien Calendar enregistré | Tester permission/refus, inscription APNs, ouverture vers la bonne séance, logout et Production/TestFlight. Calendar : consentement, occupation, modification, déconnexion. Si non validé, masquer/désactiver l'intégration non fiable et expliciter l'alternative ; ne pas promettre un rappel jamais reçu. |

La visio collective payante doit être qualifiée avant de choisir son encaissement iOS : Apple distingue service physique, personne-à-personne en temps réel et services numériques un-à-plusieurs. Pour tenir le délai, recommander un périmètre initial de coaching physique ; toute exclusion doit être assumée dans les offres et le produit, pas seulement dans le texte marketing.

## Parcours client : améliorations utiles

| ID | Priorité | Observation / proposition | Vérification attendue |
| --- | --- | --- | --- |
| U01 | P1 | À 390 × 900, en-tête, retour coach, sports, recherche et formats repoussent les premiers horaires sous la barre basse. Réduire la hauteur d'accueil et le bloc de fidélisation, mettre les premiers créneaux plus haut ; options secondaires dans Filtres. | Premier horaire et prix visibles sans long défilement, sur petit iPhone, sans cacher la recherche temporelle. |
| U02 | P1 | Sur le profil desktop, colonne de réservation étroite : l'offre suivante et certains jours sont coupés dans des rails horizontaux. Utiliser une grille/repli « autres formules » ou un débordement clairement annoncé. | Toutes les formules identifiables au clavier/souris sans deviner le geste horizontal. |
| U03 | P1 | Le profil mobile montre tôt « partager/comparer », avant le prochain créneau. Conserver comparaison mais la rendre secondaire ; rapprocher prochain départ et action. | Le premier choix reste coach → prestation → date/lieu, avec récapitulatif sans ambiguïté. |
| U04 | P1 lancement | Les beaux résultats de démonstration masquent le catalogue connecté vide. Préparer l'état sans offre localement, un élargissement de date/secteur explicite et une alerte utile. | Aucun coach fictif injecté dans la production, aucune promesse de disponibilité sans offre réelle. |
| U05 | P1 | Garder les quatre onglets mobiles existants. Messages dans Mon espace économise un onglet mais exige de vérifier le signal non lu visible depuis les racines. | Un utilisateur retrouve une réponse coach sans fouiller les réglages ; ne pas dupliquer Messages dans Notifications. |
| U06 | P0 recette | Tester le parcours complet avec ses cas négatifs, pas uniquement le happy path : créneau pris pendant checkout, réseau perdu, modification refusée, annulation et remboursement. | Une seule réservation, état serveur confirmé, message permettant de récupérer, prix/lieu/durée inchangés entre écrans. |

Conserver l'exploration invité, l'onboarding court et l'authentification au moment nécessaire. Ne pas ajouter questionnaire long, mot de passe imposé, programme d'entraînement, réseau social ou fidélité avant lancement. La recherche d'un coach ne doit pas devenir une configuration de compte.

## Parcours coach : améliorations utiles

| ID | Priorité | Observation / proposition | Vérification attendue |
| --- | --- | --- | --- |
| U07 | P1 | Le dossier est déjà mieux organisé : pièces communes puis qualifications. Mais l'état « validé » garde le texte « Ajoutez vos pièces, puis envoyez… ». Adapter l'introduction et privilégier validité/mises à jour après validation. | En préparation/en attente/à corriger/validé, une prochaine action pertinente, sans nouvelle obligation documentaire inventée. |
| U08 | P1 | Navigation semaine → jour → plage claire : la conserver. Donner au résumé le nom d'offre et le lieu quand plusieurs prestations sont associées, puis une synthèse avant sauvegarde. | Le coach sait ce qu'un client pourra réserver, sans heures imposées ni double sauvegarde ambiguë. |
| U09 | P1 | Sur agenda desktop vide, « Aucun RDV » et « Aucune réservation pour le moment » se répètent dans sept colonnes. Réduire ces répétitions et afficher une action contextuelle unique. | Les rendez-vous d'une semaine chargée restent prioritaires, disponibilité distinguée, accès à tous les créneaux sans rallonger chaque colonne. |
| U10 | P1 | Les offres sont simples mais le lien « Associer mes séances aux disponibilités » est générique. Montrer un état utile par offre : active, sans ouverture, discipline en attente. | Un coach comprend pourquoi une offre n'est pas réservable sans parcourir trois sections. Réutiliser le même calcul serveur que publication. |
| U11 | P2 | WebApp : la double navigation (application + rubriques de réglages) est pertinente pour un outil bureau mais occupe beaucoup de place. Garder les groupes ; réduire les textes répétitifs et les grands espaces dans formulaires simples. | Pas de refonte navigation avant sortie ; conservation du retour au contexte. |
| U12 | P2 | Switches des préférences web turquoise dans une DA monochrome. Harmoniser l'état actif et vérifier les rendus natifs/contrastes. | Cohérence esthétique sans compromettre l'identification activé/désactivé et les libellés accessibles. |

Ne pas retirer les indisponibilités, les conditions d'annulation ou la séparation date ponctuelle/semaine. Ces fonctions protègent l'activité du coach. Ne pas alourdir l'inscription : conserver le dossier obligatoire, les pièces réutilisables et les exigences adaptées par pratique.

## Exploitation et dette à contenir

- Un stockage métier JSON et une révision globale peuvent suffire à un pilote mesuré, pas à une promesse de montée en charge. Mesurer des écritures concurrentes, fixer un volume pilote et surveiller les conflits avant de réécrire le stockage.
- Les assets exportés comprennent une image coach d'environ 2 Mo et un bundle principal d'environ 1,6 Mo non compressé. Mesurer le chargement à froid sur réseau mobile ; compression HTTP, cache, image adaptée et chargement différé avant une optimisation générale.
- Mesurer sans nouveau tracking intrusif : recherche sans résultat, première offre publiée, première réservation, échecs, annulations, demandes d'assistance. Les données opérationnelles minimisées et quelques entretiens suffisent au début.
- Prévoir procédure de coach absent/client absent, litige, pièce expirée et suspension. Vérifier les mécanismes déjà présents avant d'ajouter un écran.
- La bêta doit être séparée des données réelles : ne pas transformer les identités et justificatifs historiques de recette en catalogue public.
- Les labels de confiance et photos doivent correspondre à de vraies vérifications et à des droits d'utilisation dans le catalogue ouvert.

## Plan recommandé jusqu'au 31 décembre

| Période | Livraison / décision |
| --- | --- |
| 22–23 décembre | Choisir explicitement lancement commercial ou bêta. Préparer domaine/e-mail/identité et compte de paiement si commercial. Reprendre F03 et désigner les responsables. Trier les dépendances. Geler toute nouvelle feature. |
| 23–26 décembre | Corriger les P0 et les quelques P1 bloquants ; habiliter/valider des coachs pilotes ; préparer le binaire et l'hébergement ; valider paiement test et exploitation. Intégrer F03 après revue, ne pas fusionner automatiquement son compte rendu. |
| 26–28 décembre | Recette croisée coach web/client iPhone : réserver, modifier, annuler, communiquer, supprimer le compte ; cas de concurrence et réseau. Tests des intégrations retenues. Faire essayer sans guidage à quelques utilisateurs. |
| Dès critères réunis | Soumettre l'archive et une fiche App Store cohérente, sans attendre le 31. Prévoir réponse à la revue. Aucun engagement sur la date d'acceptation. |
| 29–31 décembre | Corrections de revue/recette, gel du candidat, décision ouvrir ou différer. Si paiement/exploitation/recette manquent, bêta contrôlée et explicitement non commerciale, selon les conditions de distribution ; pas de paiement factice présenté comme réel. |

Ce calendrier est une cible très tendue et dépend des validations fournisseurs et du travail disponible. Il n'est pas une estimation garantie. Ne pas sacrifier l'intégrité d'une réservation, la confidentialité ou un vrai remboursement pour tenir une date.

## Conditions de feu vert

1. Au moins un parcours complet de chaque format effectivement ouvert réussi sur le binaire destiné au public et la WebApp déployée.
2. Des coachs vérifiés, publiés et disponibles dans une zone limitée ; pas un catalogue vide ou rempli de fixtures.
3. Paiement/remboursement/versement réels prêts si promesse commerciale payante ; sinon périmètre pilote explicitement redéfini.
4. Connexions, session, suppression, assistance et reprise réseau fiables ; aucun défaut critique ouvert.
5. Informations publiques exactes, opérateurs joignables, notifications promises vérifiées, environnement sauvegardé et surveillé.
6. CI propre et preuve de recette actuelle. Zéro violation axe ne remplace pas VoiceOver ; un bundle Hermes ne remplace pas une installation signée.

## Sources externes vérifiées le 22 décembre

- Apple, [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/) : complétude, paiements 3.1.3(d/e), confidentialité et compte.
- Apple, [suppression de compte](https://developer.apple.com/help/app-review/guideline-reference/5-1-1-account-deletion/) et [gestion des comptes](https://developer.apple.com/design/human-interface-guidelines/managing-accounts) : effacement et révocation Sign in with Apple à vérifier.
- CNIL, [recommandations applications mobiles](https://www.cnil.fr/sites/cnil/files/2025-04/recommandation-applications-mobiles-modifiee.pdf) et [durées de conservation](https://www.cnil.fr/fr/passer-laction/les-durees-de-conservation-des-donnees). Cette analyse technique ne vaut pas validation juridique.

Les détails de preuves sont dans `docs/audits/2026-12-22/`. Le contenu fictif des captures ne constitue pas un catalogue réel. Ce rapport n'est pas encore poussé sur GitHub.
