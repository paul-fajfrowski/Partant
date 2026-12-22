# Partant — nouvel audit complet App et WebApp

22 décembre 2026 · référence `3889bd81504cbba1c48985393a3300048e5dd1ea` · ouverture publique large confirmée par Paul pendant cet audit.

## Décision

**Le produit a un périmètre MVP convaincant, mais il n’est pas encore prêt pour une ouverture commerciale large.** La découverte par personne ou par disponibilité, les offres, l’agenda, les dossiers, les échanges et les retours sont déjà structurés. Le chantier décisif est la fiabilité du service réellement exploité : encaissement, offre disponible, vérification humaine, assistance, confidentialité, distribution et capacité serveur.

Aucune refonte de la DA ni nouvelle grande fonctionnalité n’est recommandée. Conserver React Native/Web partagé, Hanken, monochrome, pilules, photographies, horaires décidés par les coachs, dossier obligatoire avant publication, exploration libre et authentification au moment nécessaire. Un lancement large ne signifie pas que tous les sports et secteurs doivent promettre une disponibilité s’ils n’ont pas d’offre.

**Aucun code produit, compte réel, paramètre serveur, achat, déploiement ou publication modifié.** Seuls ce rapport, ses annexes et les preuves locales sont ajoutés. Les essais interactifs ont utilisé des données fictives isolées. Les requêtes serveur étaient exclusivement des lectures agrégées/de configuration. Aucun justificatif réel ni secret lu ou copié dans les preuves.

## Périmètre et niveau de preuve

Documents initiaux : `AGENTS.md`, `docs/CONTEXTE_PARTAGE_PARTANT.md`, `docs/audit-reprise-2026-12-22.md`. Décisions examinées notamment : confidentialité 25, dossiers 26/28, WebApp 27, agenda 29/30, disponibilités 31, retours 32, sécurité 33/36/37, expérience 34, fonctionnalités 35/38, sessions F02 et état F03 rapporté dans l’audit de reprise. Les anciennes affirmations « aucun membre équipe » ne remplacent pas le constat actuel de deux membres.

Compétences appliquées : customer-journey-map, web-design-guidelines (référence locale), expo-design-system, vercel-react-native-skills, security-best-practices, security-threat-model, test-scenarios, playwright ; guide Supabase pour la lecture serveur. Les recommandations génériques des guides sont adaptées à la DA et à l’architecture existantes, sans imposer une nouvelle bibliothèque ou une nouvelle navigation.

| Vérification | Résultat et limites |
|---|---|
| Code partagé RN/TS/Web | Lecture ciblée des points d’entrée, primitives, parcours, domaine, transport, authentification, fichiers et migrations. Pas une preuve formelle de chaque ligne. |
| TypeScript | `npm --prefix apps/mobile run typecheck` réussi. |
| Suites métier/DOM | **49/49 réussies dans un même passage**, avec les dépendances QA réinstallées depuis le lockfile. Certaines simulent Auth/API/APNs : elles ne constituent pas une recette fournisseur. |
| Suites Chrome | **12/12 réussies** : agenda, disponibilités, retours, dossiers, clavier, notifications, réservation, équipe et règles produit. |
| Axe/responsive | **20 états** à 320/390/820/1440 px, aucune exception JS, aucun débordement horizontal et aucune violation des règles WCAG 2 A/AA et 2.1 AA exécutées. Six cibles sous 44 px dans l’agenda desktop : à vérifier sur tablette, pas une preuve automatique de non-conformité. |
| Manipulation supplémentaire | Chrome visible : invité → offre/heure → connexion fictive → récapitulatif → paiement fictif → confirmation → retour aux séances ; coach → semaine → jour → plage invalide → abandon confirmé ; dossier validé. Captures et arbres accessibles enregistrés. |
| Serveur réel, lecture seule | Projet `jhhsysjdeyqsuztjtgea` : 2 membres équipe, 4 configurations coach, 0 publiée, 3 offres, 0 réservation, 0 groupe, 0 lien Calendar, 0 appareil push. Deux tâches de suppression, toutes deux terminées. |
| Sécurité serveur | 14 tables privées avec RLS ; aucune lisible directement par `anon`/`authenticated`. `product_load`, `product_commit`, `product_team_access`, `product_team_queue` non exécutables par ces rôles. Bucket justificatifs privé, WebP autorisé, 10 Mo ; photos publiques, 5 Mo. Conseiller santé sans avis ; sécurité : 13 informations RLS sans politique et un avertissement mots de passe compromis. |
| Secrets | 621 fichiers suivis contrôlés, zéro motif de secret détecté par le script. Ni audit de tout l’historique Git ni preuve d’absence universelle de secret. |
| Dépendances | Avis npm toujours présents : mobile 24 paquets affectés selon npm, dont 1 critique ; 37 avis racines distincts. QA : 2 paquets/9 avis ; ancien service Calendar : 0. Le critique `cross-spawn` concerne une condition Windows/outillage : ce compteur ne prouve pas une faille distante iPhone. Tri par chemin réellement utilisé requis. |
| Appareil physique | **Non effectué** : iPhone/Android, VoiceOver/TalkBack, clavier système, mémoire/FPS, signature et push reçus restent non vérifiés sur ce commit. |
| Services et exploitation | Aucun OAuth personnel, e-mail réellement reçu, paiement, remboursement, versement, synchronisation Calendar, restauration ou charge distante exécuté. Aucun hébergement public contrôlé. |

Environnement de tests : Node 24.24.0 disponible, alors que `.nvmrc` demande 24.19.0 ; Chrome installé ; export QA local construit précédemment le même jour depuis ce commit. Clé publique fictive dans l’export : les vues testées ne sont pas connectées au serveur. L’environnement complet de CI propre et le binaire distribué restent à revalider. Le serveur local n’est pas une publication.

Preuves nouvelles : [dossier de preuves](audits/2026-12-22-complement/README.md). Les 40 captures de navigation du premier audit sont des preuves antérieures du même jour, consultées en complément ; elles ne sont pas comptées comme 40 nouvelles manipulations.

## Comparaison explicite avec le premier audit du 22 décembre

**Aucun défaut produit n’a été corrigé entre ces deux audits : le commit est identique.** Les statuts « clarifié » ou « incertitude levée » ci-dessous concernent la connaissance du produit.

| Référence précédente | État après réexamen |
|---|---|
| R01 paiement, R02 offre réelle, R03 confidentialité, R04 acquisition/e-mail | Connus, ouverts ; confirmés par sources, déclaration du propriétaire et lectures serveur. |
| R05 distribution/recette physique | Toujours non vérifiable dans cet audit ; aucun nouveau binaire testé. |
| R06 dépendances | Connu, confirmé par nouveau `npm audit`. Pas une preuve que chaque avis est exploitable en production. |
| R07 révocation Apple | Lacune de preuve maintenue : worker Storage/Auth présent, parcours explicite de révocation fournisseur non trouvé dans le périmètre examiné. |
| R08 exploitation/charge | Connu, renforcé par la cible publique large ; nécessité de mesurer et borner le stockage global. |
| R09 push/Calendar | Connu, zéro inscription/lien au contrôle ; pas une preuve que le code échoue. |
| U01 découverte mobile, U02 rail desktop | Confirmés visuellement ; recommandations P1, pas des blocages fonctionnels démontrés. |
| U03 partager/comparer | À nuancer : un accès « Votre prochain créneau » existe déjà juste sous la spécialité. Rendre les actions secondaires plus discrètes est P2 ; ne pas créer un second accès au même créneau. |
| U04 absence de résultats | **Recommandation partiellement retirée** : autres dates, suppression de texte/heure, filtres et alerte existent (`ProductApp.tsx:2446`). Reste l’absence réelle d’offre et la formulation adaptée au catalogue vide. |
| U05 messages client | Doute levé : badge dans Mon espace et sidebar desktop, mais pas dans la barre client mobile. Voir N01. |
| U06 cas négatifs | Tests automatisés réussis ; concurrence réelle/réseau inter-appareils et remboursements réels toujours non validés. |
| U07 dossier validé | Contradiction de texte confirmée dans la nouvelle simulation. |
| U08 résumé des plages | **À ne pas développer à nouveau** : noms d’offres/lieux déjà présents (`AvailabilityIntervals.tsx:149`). La synthèse semaine est plus courte intentionnellement. |
| U09 agenda vide, U10 offre active/réservable | Toujours présents. |
| U11 double navigation, U12 couleur switches | Finitions P2, sans justification pour une refonte avant sortie. |
| Passage 48/49 puis reprise F01 | **Incertitude levée : nouveau passage 49/49 complet** ; les nouvelles alertes npm ne sont pas pour autant résolues. |

## Blocages avant ouverture publique large

P0 = condition de lancement, pas forcément bug de code. P1 = correction prioritaire ou validation nécessaire avant d’exposer largement le parcours concerné. P2 = amélioration facultative. Chaque recommandation reste à approuver/mettre en œuvre après cet audit.

| ID / statut | Preuve précise | Impact utilisateur | Priorité et correction recommandée / critère de sortie |
|---|---|---|---|
| B01 — connu R01 | `apps/mobile/src/product/ProductApp.tsx:3140`, `:3202`, `:3583` ; `workflows.ts:663` ; capture `confirmed.yml` | Le client ne paie pas ; le coach ne reçoit aucun versement réel ; un remboursement affiché n’est pas un mouvement bancaire. | **P0 commercial**. Prestataire marketplace, onboarding coach, commission, état de paiement serveur, webhooks idempotents, remboursement et versement. Recette échec/abandon/doublon avant succès réel contrôlé. Ne pas simplement renommer les écrans. |
| B02 — connu R02 | Lecture serveur du 22/12 : 0 coach publié, 0 réservation ; `workflows.ts:504` conditionne publication au dossier et départ réservable | Une app accessible sans coach réservable ne délivre pas sa promesse. | **P0**. Valider de vrais dossiers avec l’équipe puis publier une offre réelle cohérente par secteur annoncé. Réserver entre deux personnes/appareils, modifier, annuler, communiquer ; vérifier les deux côtés. |
| B03 — connu R03 | `privacyContent.ts:5` et `:6` vides ; sections conservation/bases légales encore provisoires | Le client/coach ne sait pas précisément qui traite ses données, combien de temps ni qui contacter. | **P0 public**. Identité, contact, finalités/bases, durées par donnée, procédure de droits et politique publique finalisés. Revue adaptée avec un professionnel ; pas de case globale « accepter le RGPD ». |
| B04 — connu R04 | Paul confirme aucun domaine/expéditeur ; `src/lib/errors.ts:33` prévoit l’adresse non autorisée ; `docs/f02-auth-sessions.md` ne valide que les cas essayés | Inscription e-mail et assistance ne sont pas fiables pour le grand public. | **P0 acquisition**. Expéditeur accepté pour les destinataires publics, support joignable, retours OAuth autorisés sur les vraies URLs. Tester délai, spam, lien expiré, adresse Apple masquée et reprise mobile/web. Un code OTP n’est pas requis si le lien est clairement annoncé. |
| B05 — connu R05 | Archive du commit et recette physique absentes ; export QA seulement ; `apps/web/README.md` distingue export/publication | Clavier, permissions, liens, auth ou push peuvent différer du navigateur testé. | **P0 distribution**. Archive Release signée, installation du candidat, recette iPhone/Android si Android annoncé, version Web hébergée de test, compte de revue, fiches et politiques exactes. L’approbation Apple au 31/12 ne se garantit pas. |
| B06 — connu R06 | Nouveau `dependencies.json` ; F01 et hardening passent mais avis nouveaux non traités | Exposition potentielle de l’outillage ou du runtime, et CI de sécurité non verte. | **P0 de triage**. Qualifier chaque avis par dépendance/exécution/plateforme, corriger ou documenter une mitigation vérifiée. Aucune mise à jour forcée générale. Maintenance PG 17.6 à planifier avec sauvegarde ; aucune vulnérabilité PG particulière déduite de ce numéro seul. |
| B07 — connu R07 | `_shared/accountDeletion.ts:12–37` : Storage puis `deleteUser` ; pas d’étape Apple explicite dans ce worker | Effacement Partant et retrait du consentement Apple ne sont pas la même chose ; réinscription potentiellement incohérente. | **P0 de validation iOS**. Vérifier la responsabilité du fournisseur, couvrir la révocation ou le parcours applicable documenté par Apple, tester suppression/réinscription/erreur. Deux jobs terminés ne prouvent pas cette révocation. |
| B08 — connu R08 | Aucune restauration exécutée ; `apps/web/production-headers.txt` dépend de l’hébergeur ; absence d’environnement public désigné dans le contexte | Incident sans reprise maîtrisée, demandes non traitées, perte d’accès/données. | **P0 exploitation**. Désigner environnement/opérateur/support, sauvegarde DB **et objets Storage**, restauration isolée, alertes reçues, suivi erreurs/délais et procédure d’incident. Fixer RPO/RTO et durée de conservation ; pas seulement écrire un document. |
| B09 — connu, priorité renforcée | `product-api/index.ts:198–224` charge le store global et rejette une révision différente ; migration `20260921173312_backend_push_23.sql:180` verrouille une révision unique ; `connectedDomain.ts:967` livre tout l’historique autorisé | L’activité d’autres utilisateurs peut créer des conflits ; payloads et temps de calcul croissent avec le catalogue/historique. Aucun plafond fiable mesuré. | **P0 de capacité pour ouverture large**, sans preuve de panne actuelle. Charge représentative isolée, latence p95, taux de conflits, taille des réponses, SQL/CPU et budgets. Paginer les lectures chaudes et découpler les révisions/transactions par agrégat ; évolution progressive selon mesures, sans supprimer les garanties atomiques. |

## Corrections de parcours et d’accessibilité prioritaires

| ID / statut | Preuve précise | Impact | Priorité / recommandation testable |
|---|---|---|---|
| N01 — U05 confirmé | `ProductApp.tsx:3600` affiche les non-lus dans Mon espace ; barre mobile `:6281–6340` sans compteurs ; sidebar web `:6437` reçoit les compteurs | Un client manque une réponse ou une action s’il n’ouvre pas Mon espace. | **P1**. Ajouter un signal discret et accessible sur Mon espace, puis conserver Messages/Notifications séparés à l’intérieur. Tester retour arrière, lecture, changement de compte, push refusées. Aucun cinquième onglet nécessaire. |
| N02 — nouveau | `ui.tsx:86` et `:99` attribuent le même rôle sans niveau ; DOM inspecté : tous les titres de profil, y compris « 8 ans » et prix, sont H1 ; pas de lien de saut dans l’arbre web | Navigation par titres peu utile ; répétition de la sidebar au clavier. | **P1 accessibilité**. Définir les niveaux web sans changer la typographie, distinguer métrique et titre, ajouter un accès au contenu principal. Vérifier clavier et lecteur d’écran ; axe seul ne détecte pas ce problème éditorial. |
| N03 — nouveau | Toast partagé `ProductApp.tsx:6347` sans région live ; erreur de plage invalide annoncée comme simple texte dans `invalid-range.yml` | Sauvegarde/erreur perceptible visuellement mais pas nécessairement annoncée à une personne non voyante. | **P1**. Région de statut discrète et stable, erreurs reliées au champ ou annoncées. Conserver confirmations après serveur ; vérifier VoiceOver/TalkBack pour éviter répétitions. Absence de recette sonore, pas affirmation d’échec natif observé. |
| N04 — nouveau, lié B09 | `MessagesScreen.tsx:109` et `:292` rendent toutes les conversations/tous les messages ; `ProductApp.tsx:2443` rend tous les résultats dans le ScrollView `:6251` | Mémoire, temps d’ouverture et défilement risquent de se dégrader avec une clientèle régulière/catalogue large. | **P1 avant usage important**. Pagination serveur des conversations/messages et résultats, liste virtualisée, ancrage au dernier message/non-lu, chargement de l’ancien historique. Mesurer sur téléphone modeste. Ne pas virtualiser les sept jours ou tous les petits formulaires par principe. |
| N05 — nouveau, défense en profondeur | `apps/web/production-headers.txt:6` ne restreint pas les scripts ; `authStorage.ts:3` conserve la session web via AsyncStorage | Une éventuelle injection de script aurait accès à la session web. **Aucune injection exploitable démontrée.** | **P1 avant web public**. Définir/tester CSP script/connect/img adaptée (d’abord observation), limiter scripts externes, séparation d’origine et durée de session. Une architecture cookie HttpOnly nécessiterait un backend et CSRF : ne pas l’imposer comme petite correction RN. Voir modèle de menace. |
| U01 — connu | Nouvelle capture `explorer-390.png` à 390×844 : premiers horaires tout en bas de la zone visible ; retour coach ajoute encore de la hauteur dans les fixtures connectées | Valeur « réservable maintenant » tardivement visible. | **P1 UX**. Compacter en-tête et fidélisation, garder sport/temps/prix accessibles ; viser au moins un départ clairement visible avec nom/prix sur petit écran. Pas besoin d’une nouvelle page d’accueil. |
| U02 — connu | Capture antérieure même commit `client-1440-profile_coach_0.png` ; rail d’offres/jours dans une colonne étroite | Une formule ou date peut paraître absente à la souris. | **P1 UX**. Offres sur plusieurs lignes ou commande « Autres formules », débordement explicite et navigation clavier. Garder la colonne de réservation et le style pillule. |
| U07 — connu | `CoachVerification.tsx:204` toujours « Ajoutez vos pièces… » malgré « Vos pratiques sont validées », reproduit dans `coach-documents.yml` | Le coach validé doute de l’état de son dossier et redépose inutilement. | **P1 UX**. Introduction par état : à préparer, envoyé, complément, validé, expiré ; mettre la prochaine action/validité au premier plan. Garder bibliothèque commune et exigences par pratique. |
| U10 — connu | `CoachConfiguration.tsx:555` annonce « Active » sur le seul booléen ; lien global `:547` | Le coach confond offre activée et séance réellement réservable. | **P1 UX**. Indiquer « active mais sans créneau », « dossier en attente », « lieu manquant » d’après le même prédicat métier que publication, avec lien ciblé. Aucun calcul concurrent indépendant. |
| V01 — connu R09 | 0 appareil/0 lien serveur ; `push-dispatch/index.ts:76`, `pushDevice.ts:100` choisissent l’environnement APNs | Rendez-vous manqué ou conflit si rappel/agenda promis sans validation réelle. | **P1 conditionnel**. Tester consentement/refus, ouverture de notification, logout, Sandbox vs Production, Calendar occupé/déconnecté. Retirer provisoirement la promesse non validée plutôt que l’afficher fonctionnelle. |

## Finitions facultatives, sans retarder les prérequis

| ID | Preuve / impact | Recommandation |
|---|---|---|
| P2-01 — U09 | `web-agenda/DesktopAgenda.tsx:230` puis état vide des rendez-vous : répétition sur sept jours | Conserver les repères vides nécessaires, remplacer les phrases répétées par un état court et une action au niveau semaine. |
| P2-02 — U03/U11 | Profil : partager/comparer avant prochain créneau ; réglages desktop : deux navigations | Rendre le secondaire discret, réduire les espacements à 1080–1360 px ; ne pas changer les racines ni multiplier les sous-pages. |
| P2-03 — U12 | `AvailabilityIntervals.tsx:223` Switch sans couleurs de la DA ; valeurs hors tokens dans le rapport DS | Harmoniser les contrôles progressivement, contraste et état sélectionné conservés ; aucune palette décorative supplémentaire. |
| P2-04 — nouveau | `web/DesktopShell.tsx:132` navigation en boutons ; profils en Pressable | Proposer de vrais liens web pour les destinations partageables afin de permettre Cmd/Ctrl-clic, tout en gardant les handlers natifs et les protections de route. |
| P2-05 — nouveau | `ui.tsx:487` n’expose pas autocomplete/entrée adaptée générique ; `:474` défilement smooth inconditionnel | Autofill pertinent par champ, code unique si OTP réel activé, réduction du mouvement ; ne pas réactiver l’OTP fictif comme réel. |
| P2-06 — dette | `ProductApp.tsx` 6 636 lignes ; nombreux styles littéraux mais DA cohérente | Extraire par parcours lors des corrections, garder les tests. Pas de grand découpage avant recette finale ni changement visuel implicite. |

## Design system et mobile

Le système réel est `src/product/tokens.ts` + primitives `ui.tsx` + StyleSheet ; pas de NativeWind/Tamagui à imposer. Couleurs, polices, tailles principales et touch target 44 sont présents. Les états pressés/désactivés/chargement du bouton sont traités ; les champs possèdent labels accessibles et erreurs ; les modales sont testées au clavier. Les titres sémantiques et les annonces restent à corriger comme N02/N03.

Comptage reproductible hors `tokens.ts` sur 25 766 lignes du dossier produit : 108 couleurs littérales (0,42/100 lignes), 98 `fontSize` numériques (0,38), 757 espacements numériques (2,94), 57 rayons (0,22). Ce sont des **candidats**, pas 1 020 erreurs visuelles : les espacements comptés incluent des valeurs parfaitement conformes. Prioriser un petit vocabulaire d’espacement issu de la DA et des composants déjà répétés, plutôt qu’une conversion mécanique. Résultats dans `tokens.json`.

Composants : Button couvre pressé/désactivé/busy mais ses états de sauvegarde dépendent du texte français ; Field couvre label/erreur/focus mais pas toute la sémantique autofill ; H1/H2 partagent à tort le niveau web ; Dialog couvre fermeture, étapes et focus dans les scénarios testés. Aucun besoin prouvé de changer la pile de navigation. Safe areas et KeyboardAvoidingView existent : vérifier sur appareils au lieu de déclarer leur usage erroné à partir d’un guide générique.

Les tailles d’assets/bundle signalées précédemment restent un sujet de mesure à froid. Il n’y a ici ni profilage Hermes, ni mesure réseau mobile réelle, ni FPS natif. Un site servi localement sans compression n’est pas un benchmark d’hébergement public. Priorité : images redimensionnées/compressées, cache HTTP, listes bornées, puis optimisation guidée par des traces.

## Fonctionnalités présentes, simulées et non validées

- **Présentes en code et testées localement** : découverte temporelle/par coach, filtre de prix/format, reprise après Auth simulée, réservation et capacités, modification/annulation métier, agenda/date ponctuelle, dossier adaptatif, rôles, messages par personne, notifications paginées visuellement, confidentialité et suppression avec worker simulé.
- **Présentes côté serveur et contrôlées seulement en lecture ici** : stockage privé, RPC protégées, habilitations, jobs de suppression, buckets. Les intégrations Auth/Calendar/APNs existent en code ; aucun nouveau test externe complet n’est revendiqué.
- **Simulées** : débit, commission/versement effectif, remboursement ; fixtures de coachs, avis et diplômes de démonstration ; comptes et réponses d’API des suites UI.
- **Non démontrées pour lancement** : charge représentative, restauration, assistance tenue, encaissement, réception push de production, parcours natif actuel, Google public hors testeurs, politiques/contacts définitifs, hébergement et fiche Store.

L’alerte « mots de passe compromis » ne justifie pas d’imposer des mots de passe aux clients : les parcours publics actuels sont surtout Apple/Google/lien. Il faut qualifier les comptes utilisant effectivement un mot de passe, notamment équipe/outillage, puis traiter cette configuration. Les tables privées sans politique ne doivent pas être rendues accessibles pour faire disparaître un avertissement.

## Ordre de travail avant lancement

1. **Décisions et moyens réels** : périmètre des prestations vendues, exploitant/contact, paiement, domaine/expéditeur, rôles équipe et support, environnement public. Qualifier la visio collective payante séparément des séances physiques au regard des règles Store.
2. **Fermer B01–B08**, puis exécuter des transactions entre client mobile et coach web. Revoir la file F03 avec les deux reviewers existants : attribution, complément, approbation motivée, expiration, retrait de droits. Ne pas créer une nouvelle administration parallèle.
3. **Réduire les frictions utiles** : N01–N03, U01/U02/U07/U10. Réutiliser les contrôles/moteurs existants ; ne pas ajouter de nouvelles étapes d’inscription.
4. **Préparer le volume** : B09/N04, test de charge isolé avec catalogue et historiques représentatifs ; durcir l’hébergement N05 ; mesurer et fixer des seuils d’alerte/limites. Un lancement public large sans capacité testée reste sans feu vert.
5. **Recette du candidat distribué** : iPhone + coach desktop, Safari/Chrome, réseau perturbé, accessibilité et permissions, puis compte de revue et soumission. Ne pas appeler la recette du navigateur une validation iPhone.

Les 80/90 % souhaités doivent décrire un périmètre volontairement limité, pas un taux de réussite acceptable : réservation, accès privé, encaissement et remboursement doivent fonctionner sur tout le périmètre vendu. Pas de promesse de publication le 31/12 tant que ces portes de sortie ne sont pas fermées.

## Interventions nécessaires de Paul

- Créer/autoriser le compte de paiement et fournir les informations d’entreprise exigées ; valider commission, conditions d’annulation/remboursement et formats ouverts.
- Choisir domaine, expéditeur et contact support ; définir l’identité de l’exploitant et faire valider les textes/durées.
- Confirmer les responsables des dossiers, de l’assistance et des incidents ; réaliser les validations humaines de vrais coachs. Deux membres techniques ne prouvent pas une permanence opérationnelle.
- Fournir des appareils/comptes de test appropriés et valider les consentements Apple/Google/Calendar ; contrôler les push réellement reçus et les parcours du binaire signé.
- Choisir l’environnement d’ouverture, le volume visé et les objectifs de reprise/qualité ; autoriser ensuite les configurations et déploiements nécessaires. Aucun de ces changements n’a été fait pendant l’audit.

Les corrections d’UI, la pagination, les tests isolés, la préparation des configurations et la documentation peuvent être développés après accord sans acheter un service. Leur activation réelle et les décisions ci-dessus ne peuvent pas être remplacées par une simulation.

## Annexes et sources

- [Parcours et scénarios de recette](audits/2026-12-22-complement/parcours-et-recette.md).
- [Modèle de menace et revue sécurité](audits/2026-12-22-complement/Partant-audit-decembre-threat-model.md).
- [Preuves et limites](audits/2026-12-22-complement/README.md).
- Apple : [suppression de compte](https://developer.apple.com/help/app-review/guideline-reference/5-1-1-account-deletion), [TN3194 — révocation Sign in with Apple](https://developer.apple.com/documentation/technotes/tn3194-handling-account-deletions-and-revoking-tokens-for-sign-in-with-apple), [règles de revue](https://developer.apple.com/app-store/review/guidelines/). Vérification documentaire ciblée, pas promesse d’acceptation Store.
- Supabase : [sauvegardes, dont la limite sur les objets Storage](https://supabase.com/docs/guides/platform/backups), [avertissement RLS sans politique](https://supabase.com/docs/guides/database/database-linter?lint=0008_rls_enabled_no_policy), [protection mots de passe](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection).
- CNIL : [recommandations applications mobiles](https://www.cnil.fr/sites/default/files/2025-04/recommandation-applications-mobiles-modifiee.pdf). Conserver information contextuelle et choix facultatifs ; cet audit technique n’est pas une attestation de conformité juridique.
