# Partant — parcours et recette, 22 décembre 2026

Complément à [l’audit principal](../../audit-complet-partant-2026-12-22.md). Cible confirmée : ouverture publique large. Les émotions et risques d’abandon ci-dessous sont des hypothèses de conception, **pas des résultats d’entretiens ou des taux de conversion mesurés**.

## Parcours client

Persona de travail : Léa, active urbaine, souhaite reprendre le sport avec un coach près de son travail ; elle est disponible mardi à 19 h et veut connaître le prix total avant de réserver. JTBD : trouver une personne adaptée à sa disponibilité sans multiplier les demandes de contact.

| Étape / point de contact | Action et question | Émotion supposée | Friction / preuve | Opportunité priorisée |
|---|---|---|---|---|
| Découverte, Store/lien web | Comprendre « coach disponible près de moi » ; est-ce réellement disponible ? | Curiosité → doute si catalogue vide | Aucun catalogue public contrôlé ; 0 coach publié sur le serveur examiné | B02 : alimenter les secteurs annoncés ; ne pas créer un onboarding commercial supplémentaire. |
| Explorer, sans compte | Choisir pratique ou date/heure, voir prix et distance | Intérêt, puis effort de lecture | U01 : horaires bas sur petit écran ; alternatives de recherche déjà présentes | Remonter le premier départ, garder les filtres secondaires à portée. |
| Profil/comparaison | Évaluer approche, diplôme vérifié, avis, lieu, formules | Confiance à confirmer | U02 : formules desktop partiellement hors champ ; avis de démo fictifs | Rendre toutes les formules repérables ; ne pas augmenter le nombre de champs. |
| Première réservation | Choisir offre/heure/lieu et vérifier le total | Engagement puis crainte de perdre sa saisie | Reprise après connexion simulée réussie ; auth réelle du candidat non testée | Conserver l’intention et la connexion tardive. Aucun compte requis pour simplement comprendre l’offre. |
| Paiement/confirmation | Savoir si la séance est réellement confirmée | Soulagement si preuve claire | B01 : paiement simulé ; un départ reste libre avant validation | Confirmation sur accusé serveur/prestataire ; concurrence/doublon/reprise à tester réellement. |
| Préparation de séance | Retrouver adresse, consignes, contact, conditions | Sérénité ou inquiétude sans réponse | N01 : non-lus non visibles aux racines mobiles ; push non validés | Signal discret Mon espace, messages à la bonne personne, rappel réellement fiable. |
| Imprévu | Modifier/annuler/comprendre remboursement | Stress | Règles et simulations testées, opérations bancaires absentes | Une proposition claire avec état final côté coach et client ; pas de remboursement fictif présenté comme réel. |
| Retour/fidélisation | Retrouver le coach, réserver à nouveau, laisser avis | Familiarité | Fonctions existantes ; performance historique non mesurée | Conserver favoris/rebooking ; N04 pagination. Pas de points, réseau social ou abonnement à ajouter. |
| Recommandation/départ | Partager ou supprimer compte | Confiance si contrôle de ses données | Effacement présent ; révocation Apple à vérifier | B03/B07 ; lien public correct et procédure de droits réellement traitée. |

**Moment de valeur** : voir immédiatement une offre pertinente avec un départ réservable et son prix. **Moments de vérité** : connexion sans perte de sélection, confirmation définitive, gestion d’un imprévu. **Déclencheurs d’abandon hypothétiques** : catalogue vide, coût/lieu changeant, horaire perdu, réponse invisible, remboursement ambigu. Aucun taux d’abandon établi.

## Parcours coach

Persona de travail : Karim, coach indépendant, 15–25 séances/semaine entre salle et extérieur, paramètre sur ordinateur et consulte son agenda sur téléphone. JTBD : rendre ses offres réservables et gérer ses clients sans ressaisie ni conflit d’agenda.

| Étape / point de contact | Action et question | Émotion supposée | Friction / preuve | Opportunité priorisée |
|---|---|---|---|---|
| Découverte du service | Comprendre coût, responsabilité, nouveaux clients | Intérêt prudent | Commission/versement réels non opérationnels | B01 : proposition et conditions explicites avant promesse commerciale. |
| Inscription et dossier | Déposer les pièces adaptées à sa pratique ; pourquoi cette pièce ? | Effort acceptable si guidé | Bibliothèque commune, réutilisation et état par pratique présents | Garder dossier premier ; ne demander que le nécessaire, sans auto-validation. |
| Examen humain | Savoir qui agit et ce qu’il doit corriger | Attente | Équipe/MFA/file existent ; recette F03 complète encore ouverte | Opérateur, attribution, motif concret, délai annoncé seulement s’il est tenu. Pas de nouveau portail parallèle. |
| Offres et lieux | Définir prestation, tarif, durée, capacité et adresse | Maîtrise puis doute sur la publication | U10 « Active » ne signifie pas réservable | État opérationnel par offre et lien vers la correction précise. |
| Disponibilités | Choisir ses plages, offres/lieux, semaine ou date | Contrôle | Semaine → jour → plage et résumés existants ; distinction brouillon/enregistré explicite | Garder l’éditeur ; pas de cadence ni pauses imposées. Tester copie, chevauchement, retrait avec réservation. |
| Première publication | Vérifier ce que voit le client | Motivation ou blocage | Checklist métier existante ; aucun coach réel publié au contrôle | B02 : publication vérifiée et réservation croisée ; prévisualisation cohérente sans perdre le travail. |
| Journée de travail | Lire agenda, nouvelles réservations, annulations, répondre | Calme si priorités visibles | Agenda priorise RDV ; U09 répétitions vides ; N04 historique messages illimité | Actions en attente avant archives ; pagination. Conserver catégories et messages séparés. |
| Gestion longue durée | Disponibilité exceptionnelle, pièce expirée, revenu, litige | Charge mentale | Règles présentes, banques simulées, exploitation non prouvée | B01/B08 ; renouvellement ciblé, procédure d’absence/litige, limites mesurées. |
| Fidélisation | Centraliser sans surveiller constamment le système | Confiance ou lassitude | Synchronisation par polling, révision globale | B09 : fiabilité et volume avant fonctions commerciales supplémentaires. |

**Moment de valeur** : première offre validée réellement visible et réservée dans les horaires choisis. **Moments de vérité** : demande de pièce compréhensible, publication, conflit/annulation, premier versement. **Déclencheurs d’abandon hypothétiques** : dossier opaque, configuration sans résultat, conflit d’agenda, commission/versement incertains.

## Matrice de recette

Statuts : **LOCAL** = fixtures et/ou navigateur, sans preuve serveur ; **LECTURE** = état serveur lu sans transaction ; **À FAIRE** = non exécuté dans cet audit. Les scénarios ci-dessous complètent les assertions des 49+12 suites, ils ne prétendent pas couvrir chaque combinaison possible.

| ID / objectif | Rôle et conditions initiales | Étapes et résultats attendus | Statut / preuve |
|---|---|---|---|
| T01 première réservation | Invité, catalogue fictif isolé, créneau futur | Explorer → profil → 16 h → lieu → connexion fictive → récapitulatif : même offre/date/prix ; valider paiement fictif → confirmation unique | LOCAL exécuté manuellement Chrome ; `profile-mobile.yml`, `confirmed.yml`. |
| T02 retour après confirmation | Client, réservation T01 | Retour → liste des séances ; aucun retour au paiement confirmé | LOCAL réussi ; `back-after-confirm.yml`, suites retours. |
| T03 recherche stricte et prix | Client, offres mixtes/date explicite/duo/groupe | Filtrer discipline/date/lieu → seuls résultats admissibles ; offre et prix cohérents au profil/checkout | LOCAL suites `test-product-38`, `test-product-browser-38`, `test-experience-34`. |
| T04 aucun résultat | Visiteur, critères sans offre | Montrer état vide ; proposer autres dates/heures ou filtres sans changer silencieusement les critères ; alerte protégée | Code examiné `ProductApp.tsx:2446`, couverture locale produit ; catalogue réel vide lu, navigation connectée non exécutée. |
| T05 disponibilité invalide | Coach démo, lundi 09–21 h | Ouvrir plage → fin 08 h → erreur et application désactivée ; Échap → confirmation d’abandon ; abandon → original conservé | LOCAL manipulation réussie ; `invalid-range.yml`, `discard-range.yml`. |
| T06 plusieurs plages/retours | Coach fictif, semaine réaliste, 390/1440 px | Ouvrir jour/plage/offres → retours locaux ; copier journée avec confirmation ; chevauchement refusé ; sauvegarde explicite | LOCAL suites availability-editor/back-layers ; responsive 20 états. |
| T07 capacités collectives | Coach/client, cours daté et capacité | Dernière place, réservation multiple, annulation et réouverture ; ne pas vendre au-delà du maximum | LOCAL suites domaine ; **À FAIRE** concurrence serveur avec deux comptes. |
| T08 concurrence / réponse perdue | Deux clients autorisés, même dernier départ, réseau contrôlé | Réserver simultanément ; un seul succès ; rejouer même requête après réponse perdue → pas de double réservation/débit | Contrôles métier/idempotence locaux ; **À FAIRE** serveur et prestataire. |
| T09 dossiers adaptatifs | Coach, pratiques différentes, pièces fictives | Pièce commune déposée une fois ; qualification par pratique ; changement non auto-approuvé ; expiration/correction visibles | LOCAL suites verification/documents ; état validé contradictoire U07 reproduit. |
| T10 examen équipe complet | Deux reviewers réels explicitement désignés, MFA | Prise en charge exclusive → complément → nouvel envoi → décision ; second reviewer et rôle support refusés hors périmètre ; révocation bloque accès | LOCAL contrôle d’accès/tests UI, LECTURE droits SQL ; **À FAIRE** recette F03 complète actuelle sans toucher des dossiers non autorisés. |
| T11 messagerie fiable | Client/coach, réservation commune | Envoyer → état en attente avant accusé ; perdre réponse → renvoi même ID ; lecture exacte et séparation des personnes | LOCAL suites messaging ; **À FAIRE** deux appareils et réseau réel. N01/N04 restent ouverts. |
| T12 notifications | Coach, nombreux événements anciens/récents | Ouvrir catégorie → 10 éléments, suivants ; À traiter dépend du métier, pas de lu ; retour conserve contexte ; messages exclus | LOCAL volume/paging/notifications ; pas de push externe envoyé. |
| T13 Auth et session | Binaire candidat/web public, comptes de test | Apple/Google/lien → bon rôle ; interruption/reprise/expiration ; logout immédiat et autre appareil ; jamais ancien profil réaffiché | LOCAL fixtures auth F02 et transitions passent ; **À FAIRE** actuel physique/public. |
| T14 confidentialité/effacement | Compte dédié avec fichiers et intégrations de test | Export limité ; suppression confirmée → compte bloqué, données anonymisées, fichiers puis Auth nettoyés ; erreurs reprises ; révocation Apple contrôlée | LOCAL suites privacy/deletion ; LECTURE 2 jobs terminés ; **À FAIRE** cycle réel complet, sans supprimer compte personnel. |
| T15 push et Calendar | Téléphone signé, APNs correct, agenda dédié | Autoriser/refuser ; changement séance → notification reçue/bonne route ; logout → plus de push ancien compte ; événement Calendar bloque départ et déconnexion respecte consentement | **À FAIRE** ; 0 appareil/lien au contrôle. Fournisseurs seulement simulés localement. |
| T16 accessibilité | Client/coach, clavier, lecteur écran, grands textes | Formulaires labellisés, erreurs annoncées, titres utiles, focus modal/retour, 200 % zoom, sélection mobile sans geste exclusif | LOCAL axe/clavier ; N02/N03 trouvés hors couverture axe ; **À FAIRE** VoiceOver/TalkBack et Dynamic Type. |
| T17 capacité réelle | Environnement isolé, dataset synthétique représentatif | Fixer catalogue/historique/concurrence ; lire/écrire/chercher ; relever p50/p95/erreurs/conflits/mémoire ; vérifier indépendance des comptes | **À FAIRE**, pas de charge sur serveur réel. Proposition de paliers 10/50/100 utilisateurs simultanés à ajuster aux objectifs ; aucun résultat inventé. |
| T18 exploitation | Projet de test et opérateur désigné | Restaurer DB + Storage vers environnement isolé ; vérifier Auth/config/réservations ; déclencher incident synthétique → alerte reçue et réponse | **À FAIRE** ; RPO/RTO et responsable à décider. |
| T19 argent réel | PSP sandbox puis activation autorisée | Paiement/commission, échec/abandon/3DS, webhook doublonné, remboursement partiel/total, versement coach et rapprochement | **À FAIRE**, prestataire absent. Ne pas utiliser les boutons fictifs comme preuve. |
| T20 distribution | Archive exacte et hébergement candidat | Installation propre/mise à jour, mauvais réseau, fond/reprise, photos/fichiers, ouverture liens, permissions et candidature coach entière | **À FAIRE** sur appareils ; compilation TypeScript et navigateur ne suffisent pas. |

## Nettoyage et reproduction

Les suites créent leurs contextes locaux et ferment leurs navigateurs ; aucune fixture n’a été envoyée à Supabase. La session interactive utilise `recette=audit-complet-2212` et un profil Chrome dédié ; stockage local de cette session supprimé en fin d’audit. Le changement de plage a été abandonné avant enregistrement. La réservation T01 était uniquement locale et disparaît avec ce stockage.

Les commandes exécutées et résultats agrégés sont dans le README des preuves. Les nouveaux tests distants, paiements et configurations de production restent des opérations séparées à autoriser/préparer ; ce document n’en constitue pas une exécution.
