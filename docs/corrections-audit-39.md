# Partant — corrections de l’audit de décembre

22 décembre 2026. Changements sur la base `3889bd8`, après autorisation de Paul de mettre en œuvre les recommandations. Source produit commune : `apps/mobile`. Le prototype HTML archivé, les comptes réels et les données du serveur n’ont pas été modifiés. Corrections et preuves poussées sur GitHub `main` dans le commit `3a25dc7e433610b46c185e59d6af1a0d787f3d12`. Aucun achat ni déploiement. Paul a ensuite précisé qu’il ne souhaite pas publier pour le moment : WebApp en ligne et TestFlight sont reportés.

## Résultat et périmètre

Le premier créneau est plus visible dans Explorer, les formules desktop se répartissent sur plusieurs lignes, le coach voit pourquoi une offre n’est pas encore réservable, et le texte du dossier correspond à son état. Les titres, annonces d’erreur et liens web ont été améliorés sans changer la DA monochrome, la typographie, les boutons pilules ni les règles de réservation.

Les listes de résultats et les conversations ont un rendu borné. Cela réduit le nombre d’éléments affichés, **mais ne constitue pas encore une pagination serveur** : les historiques autorisés sont toujours chargés par le store existant. L’ouverture publique large n’est pas validée par ces corrections.

Les parcours et scénarios du [complément d’audit](audits/2026-12-22-complement/parcours-et-recette.md) ont servi de critères ; les frontières de sécurité du [modèle de menace](audits/2026-12-22-complement/Partant-audit-decembre-threat-model.md) restent applicables. Aucune nouvelle fonction commerciale ou étape d’inscription n’a été ajoutée.

## Suivi des constats

| Audit | Changement / état | Preuve et limite |
|---|---|---|
| N01 | Signal de non-lus sur Mon espace mobile, avec libellé distinguant messages et notifications | `ProductApp.tsx`, test navigateur 39. Les messages restent exclus du centre de notifications. |
| N02 | H1/H2 avec niveaux distincts ; métriques du profil sans rôle de titre ; lien clavier vers le contenu principal | `ui.tsx`, `DesktopShell.tsx`. Navigation clavier testée ; VoiceOver/TalkBack à essayer sur appareils. |
| N03 | Région stable pour les confirmations ; annonce native iOS ; erreurs de champ reliées ; erreur de plage annoncée | `LiveMessage`, `Field`, `AvailabilityIntervals`. L’annonce sonore native n’est pas une validation physique réalisée. |
| N04 | Résultats : 12/page ; conversations : 20/page ; historique : fenêtres de 40 messages, retour aux derniers messages, anciennes pages accessibles | `PagingControls`, `MessagesScreen`, tests volume et 39. Seuls les IDs de la fenêtre chargée sont acquittés. Les messages masqués restent non lus. **Partiel** : réseau, projection globale et virtualisation serveur restent à traiter. |
| N05 | CSP de scripts générée pour chaque export public, avec empreintes des scripts intégrés ; pas d’exception générale `unsafe-inline`/`unsafe-eval` | `web-security-headers.cjs`, `build-webapp.mjs`. Carte conservée dans son iframe isolée ; données inertes JSON. Politique testée localement par en-tête HTTP ; **non déployée**. Restrictions connect/img et origine publique à finaliser avec l’hébergement. |
| U01 | En-tête et raccourci de retour compacts ; choix individuel/duo/groupe dans Filtres sur mobile, sélection active toujours visible | Créneau visible à 390×844, y compris avec une réservation à venir ; pas de suppression des filtres. |
| U02 | Formules et jours sur plusieurs lignes dans la colonne desktop ; rail conservé sur mobile | `OptionsRail`, profil à 1440 px, absence de débordement testée. |
| U07 | Introduction du dossier adaptée : validé, expiré, complément/rejet, en examen, à préparer | `CoachVerification.tsx`, test coach validé. Bibliothèque commune, exigences par pratique et dossier obligatoire inchangés. |
| U10 | État par offre : en pause, pratique en attente, lieux manquants, agenda à vérifier, absence de départ/place, prête non publiée, réservable ; raccourci ciblé | `offerReadiness.ts` réutilise `slotsFor`, `canOffer`, `locationsReady`, sans modifier le domaine serveur. Test d’une date ponctuelle à 10:07. |
| P2-01 | Agenda vide abrégé, description accessible conservée | `DesktopAgenda.tsx`. Disponibilité et rendez-vous restent distincts. |
| P2-02 | Partager/comparer après le prochain créneau ; espacement de sidebar réduit | Profil et shell desktop ; aucune nouvelle racine de navigation. |
| P2-03 | Interrupteurs des plages alignés sur le noir/blanc existant | `AvailabilityIntervals.tsx`. États sélectionnés/désactivés conservés. |
| P2-04 | Destinations de sidebar avec vrais liens ; clic simple conserve la navigation interne, clic modifié garde le comportement du lien | `DesktopShell.tsx`. La route équipe conserve son contrôle existant ; pas de données de formulaire dans l’URL. Les cartes de profil restent une amélioration ultérieure. |
| P2-05 | Autocomplétion e-mail/code réel, correction orthographique désactivée pour l’e-mail, défilement de champ respectant la réduction des animations web | `Field`. Aucun code OTP promis avant activation du fournisseur ; démo explicitement séparée. |
| P2-06 | Extraction limitée des contrôles de pagination, des rails de choix et de la présentation de disponibilité | Pas de grand découpage de `ProductApp` ni de remplacement de navigation. Dette restante explicite. |
| B06 | Mises à jour compatibles des dépendances, sans `--force` ni rétrogradation d’Expo | Voir triage ci-dessous. **Partiellement corrigé, contrôle de sécurité encore en échec.** |
| B09 | Mesure locale synthétique reproductible du coût de projection | `benchmark-capacity-39.cjs`. **Pas une recette de charge serveur ni un feu vert de capacité.** |

## Dépendances : correction compatible et risque restant

Les fichiers de verrouillage mobile et QA ont été actualisés dans leurs contraintes existantes. Aucune version majeure Expo/React Native imposée. Le postinstall reste actif ; correctifs RNWeb des modales et limitation de profondeur `braces` conservés. `node-forge` passe à 1.4.5 : l’ancien remplacement de source destiné à 1.4.0 a été retiré au profit de la correction amont, avec vérifications fonctionnelles conservées.

Au contrôle final des dépendances :

- Mobile : **19 paquets signalés (13 élevés, 6 modérés), correspondant à 8 avis racines ; aucun critique**. Avant actualisation : 24 paquets et 37 avis racines, dont un niveau critique.
- Outillage QA : **aucun avis restant** (deux paquets / neuf avis racines avant actualisation).
- Service Calendar : aucun avis remonté ; dépendances inchangées.
- Le contrôle `check-dependencies-36.cjs` reste volontairement rouge. Aucun nouvel avis ajouté à sa liste d’exceptions.

| Dépendance restante / chaîne | Portée observée | Suite nécessaire |
|---|---|---|
| `css-what@6.2.2` via `react-native-svg → css-select` ; trois avis | Runtime SVG. Les appels observés utilisent les icônes embarquées et le QR de MFA fourni par Auth ; aucune fonction d’import SVG client trouvée. Cela ne vaut pas preuve générale d’inexploitabilité. | Actualisation compatible de la chaîne SVG ; vérifier QR MFA et icônes sur iOS/Android/web. Ne pas rétrograder RN SVG vers 10 proposé par `audit fix --force`. |
| `glob@13.0.7` via Expo CLI ; un avis direct | Outillage local de construction ; pas une API de recherche publique Partant | Mettre à jour la chaîne CLI avec validation des exports et de la génération native. Les autres instances passent déjà à 14.0.9. |
| `minimatch@10.2.6` via CLI/fingerprint ; deux avis | Outillage de fichiers/configuration | Mise à jour amont ou override ciblé après tests de compatibilité. Les autres instances passent déjà à 11.0.21. |
| `plist@3.1.1` via xcode/simple-plist ; un avis élevé | Outillage iOS ; les justificatifs ne passent pas par ce parseur | Mise à jour de la chaîne et vraie construction Xcode avant validation. Pas d’override majeur 5.x aveugle. |
| `zod@3.25.76` via Expo CLI ; un avis élevé | Validation de configuration/outillage | Évolution compatible de CLI ; remplacer 3.x par 4.x sans revue peut casser ses schémas. |

Les URL exactes des avis et leurs plages de versions sont dans le rapport `npm audit` conservé avec les preuves locales. La portée ci-dessus est une qualification du code examiné, pas une exception acceptée pour la production.

## Capacité : preuve de travail, pas promesse de volume

Le script synthétique utilise 10 réservations et 200 messages par coach ; le client mesuré ne participe qu’aux dix premières réservations. Aucun accès réseau/SQL, aucune écriture Supabase. Dix mesures par palier, JSON chargé puis projection autorisée et sérialisation.

| Coachs / réservations / messages | Store global | Réponse projetée | p50 / p95 local |
|---|---:|---:|---:|
| 10 / 100 / 2 000 | 279 496 octets | 45 124 octets | 4,42 / 7,80 ms |
| 100 / 1 000 / 20 000 | 2 830 906 octets | 212 704 octets | 38,81 / 93,44 ms |
| 500 / 5 000 / 100 000 | 14 352 506 octets | 959 504 octets | 147,36 / 232,95 ms |

Ces résultats sont ceux du poste local et du jeu indiqué. Ils n’incluent ni latence réseau, ni verrou SQL, ni concurrence, ni CPU Edge, ni chiffrement TLS. Ils confirment l’intérêt de lectures paginées et de révisions par agrégat ; ils ne fixent pas un nombre d’utilisateurs supporté. Conserver les protections atomiques pendant cette évolution. La normalisation et la migration serveur constituent encore un chantier, non effectué ici.

## Vérification

Résultats consolidés à la fin de la recette dans `output/playwright/corrections-decembre/`. Les comptes, réservations, messages et justificatifs des scénarios sont fictifs et locaux ; les contextes navigateur sont fermés après exécution. Aucun compte de test serveur créé.

| Vérification finale | Résultat et portée |
|---|---|
| TypeScript | Réussi après les dernières modifications de source. |
| Métier / DOM | **50/50 suites réussies sur la passe finale complète**, voir [unit-dom.json](audits/2026-12-22-corrections/unit-dom.json). |
| Navigateur Chrome | **13/13 suites réussies**, puis suite 39 enrichie relancée : **19 contrôles réussis**. |
| Responsive / axe | **20 états contrôlés**, aucun débordement/exception/violation des règles exécutées. Ce n’est pas une validation VoiceOver. |
| Exports | Web et iOS Hermes réussis ; export public local réussi et paramètres de démo ignorés. Clé QA fictive, aucun déploiement. |
| Hygiène | Diff sans erreur d’espacement ; 621 fichiers suivis et 33 fichiers modifiés/créés examinés, aucun marqueur de secret détecté par les contrôles exécutés. Ce n’est pas un scan intégral de l’historique Git. |
| Dépendances | **Échec conservé : huit avis racines ouverts**, malgré les mises à jour compatibles. Aucun « tout vert » global. |
| Serveur / appareil physique | Aucun nouvel essai distant, aucune archive native signée ni recette physique. |

Synthèses légères conservées dans [le dossier de preuves](audits/2026-12-22-corrections/README.md). Les échecs intermédiaires sont documentés et les sorties originales conservées ; la passe finale ne les efface pas.

Le test navigateur 39 passe **19 contrôles** : client avec 120 messages (badge, ouverture du dernier historique, 40 messages rendus, non-lecture des messages masqués, pages précédentes et retour), dossier coach validé, titres, accès clavier et ouverture d’un nouvel onglet, carte sous CSP et blocage d’un script inline non approuvé. Un catalogue enrichi de 24 coachs vérifie les pages de 12 résultats et une recherche portant sur tout le catalogue. Le test de volume couvre 36 conversations sur deux pages et le retour à la seconde page ; 25 contrôles passent.

TypeScript, exports web/iOS Hermes, suites métier/DOM, navigateur, responsive/axe et export public sont distingués. **Un bundle Hermes n’est ni une archive Xcode signée ni un essai sur iPhone.** Les fournisseurs Auth, push et Calendar des suites locales sont simulés. Aucun paiement, notification APNs réelle ou consentement Google n’a été effectué pendant cette correction.

## Prérequis non levés pour l’ouverture publique

Les B01–B05, B07–B09 et V01 de l’audit restent ouverts, avec B06/N04/N05 partiellement traités :

1. Paiement marketplace réel, commission, remboursement et versement : compte prestataire et règles commerciales à confirmer par Paul ; aucun IBAN collecté ni service facturé activé ici.
2. De vrais coachs approuvés et publiés ; recette entre client mobile et coach web avec les responsables équipe explicitement désignés. Ne pas auto-valider les dossiers pour remplir la plateforme.
3. Exploitant, contact, durées et procédures de confidentialité : informations réelles et validation adaptée nécessaires. Aucun domaine ou contact inventé.
4. Domaine, expéditeur et support ; Google public et retours OAuth/connexion à tester sur les véritables URL. Le lien e-mail reste annoncé comme tel.
5. Dernier candidat signé, installation propre/mise à jour, réseau perturbé, clavier, grands textes, VoiceOver/TalkBack, liens et permissions. Push de production et Calendar réel à valider s’ils sont proposés.
6. Cycle de suppression/révocation Apple et réinscription réel à vérifier ; ne pas assimiler l’effacement Auth à la révocation fournisseur.
7. Exploitation : hébergement/environnement, observabilité, alertes reçues, restauration DB **et Storage**, opérateur et objectifs de reprise. Aucune restauration distante exécutée.
8. Capacité et dépendances restantes : mesures serveur isolées, pagination des lectures chaudes, révisions/transactions découplées et compatibilité native avant feu vert.

## Reprise par le collègue

Lire ce document, le [contexte partagé](CONTEXTE_PARTAGE_PARTANT.md), puis l’[audit de référence](audit-complet-partant-2026-12-22.md). Le code et les preuves de cette livraison sont sur GitHub `main`, commit `3a25dc7`. Récupérer `main` dans une copie propre, puis reconstruire l’application : un push ne met pas à jour un binaire iPhone déjà installé.

Le premier contrôle GitHub de ce commit ([exécution 29](https://github.com/paul-fajfrowski/Partant/actions/runs/51045058517)) a échoué avant les tests : `ubuntu-latest` sélectionnait Ubuntu 26.04, non pris en charge par Playwright 1.58.2. Le workflow est maintenant fixé sur Ubuntu 24.04, pris en charge par cette version. Les résultats locaux ci-dessus restent distincts des résultats CI ; le contrôle des huit avis racines de dépendances reste bloquant et n’est pas désactivé. Aucun hébergement, certificat de distribution ou canal TestFlight n’a été créé.

Utiliser Node selon `.nvmrc`, `npm --prefix apps/mobile ci` et `npm --prefix tools/qa ci` ; laisser le postinstall appliquer les correctifs. Environnement de cette recette : Node 24.24.0 disponible, alors que `.nvmrc` indique 24.19.0. Ne pas afficher ni versionner les `.env`, clés Apple et fichiers OAuth.

Pour l’hébergement, déployer les `_headers` **générés par l’export production**, ou leur équivalent sur l’hébergeur retenu, pas le gabarit source. La politique de scripts dépend du contenu exact de l’export. Vérifier les réponses HTTP finales, les redirections Auth, la carte et les ressources privées après configuration autorisée.

Références : [CSP et scripts, MDN](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/script-src), [mise en œuvre CSP](https://developer.mozilla.org/en-US/docs/Web/Security/Practical_implementation_guides/CSP), [iframe srcdoc](https://developer.mozilla.org/en-US/docs/Web/API/HTMLIFrameElement/srcdoc). Les constats de l’audit initial restent conservés comme historique, sans les réécrire en réussites a posteriori.
