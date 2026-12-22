## Executive summary

Partant possède des contrôles défensifs utiles : acteur obtenu auprès d’Auth, projections publiques explicites, tables privées, autorisation équipe avec MFA/session vérifiée, attribution de dossier, requêtes idempotentes, uploads bornés et worker de suppression. Aucun accès inter-compte exploitable nouveau n’a été démontré dans cet audit. L’ouverture publique large confirmée par Paul augmente surtout le risque de disponibilité du store global, d’exposition de session web en cas de script compromis et de traitement opérationnel incomplet des données. Les scénarios ci-dessous sont un modèle de menace, pas une liste de vulnérabilités exploitées.

## Scope and assumptions

Référence `3889bd8`, 22/12/2026. Dans le périmètre : `apps/mobile/src` (React Native/Web), `apps/web`, `supabase/functions`, migrations, configuration de build et dépendances. Les contrôles serveur réels sont des lectures seulement ; pas de test d’intrusion, charge, écriture de compte ou lecture de justificatif réel. Hors preuve : hébergement public non fourni, système du téléphone, infrastructure interne des fournisseurs, historique Git complet et paiement réel absent.

Hypothèses communiquées puis cible confirmée : application/API Internet, données privées d’identité/adresses/messages, rôles client/coach/équipe séparés, serveur actuel de développement et paiements simulés. Paul a confirmé **ouverture publique large dès le départ**. Volumes, budgets, hébergeur, exploitant légal et objectifs de reprise restent à fixer ; ils influencent TM-003/005/007. L’absence de renseignement n’est pas assimilée à absence de protection chez un fournisseur.

## System model

### Primary components

- Clients RN/Web : routes/UI, sessions, brouillons. Sources communes, pas un backend de confiance (`ProductApp.tsx`, `useMarketplace.ts`, `lib/authStorage.*`).
- API Deno `product-api/index.ts` : vérifie Auth, rôles/MFA, charge le domaine, exécute commandes et persiste par RPC privilégiées.
- PostgreSQL : documents métier JSON, révision globale, demandes idempotentes, habilitations/claims, outbox, suppression ; tables privées.
- Supabase Auth et Storage : identité, sessions, photos publiques et documents privés. SDK serveur privilégié uniquement dans les fonctions.
- Workers Google Calendar/APNs/suppression : consentement, occupations, livraison et nettoyage. Paiement : simulation, aucun PSP opérationnel modélisé comme existant.
- Outillage local/CI : Expo/Metro, scripts QA et paquets npm ; distinct du code réellement exécuté dans iOS et de l’API Deno.

### Data flows and trust boundaries

- Internet → UI web/native : formulaires, recherches, fichiers ; entrées non fiables. React texte échappé, routes connues ; contrôles UI seuls insuffisants.
- UI → Auth : identités Apple/Google/e-mail, session par HTTPS. Apple natif SDK avec nonce ; session native SecureStore, web AsyncStorage (`lib/auth.ts:149`, `authStorage.native.ts:5`, `authStorage.ts:3`).
- UI → product-api : bearer, commandes, requestId et version par HTTPS. `getUser` puis autorisation métier ; JSON borné à 400 000 octets, 30 commandes maximum, contrôle de fréquence par acteur (`index.ts:33–54`, `:129`, `_shared/http.ts:10`). CORS large ne vaut pas accès aux données sans droits.
- API → DB privée : SDK privilégié/RPC, révision et commit transactionnel. Le serveur lit l’ensemble des documents puis projette (`index.ts:198`, `connectedDomain.ts:782`). Droits SQL `anon`/`authenticated` refusés au contrôle réel sur les RPC sensibles.
- Coach/équipe → Storage : HTTPS/session, bucket privé, accès propriétaire ou équipe autorisée, URL signée 60 s ; formats/tailles bornés (`deviceFiles.ts:52`, `:100`, migrations équipe37). Une URL déjà émise reste temporairement utilisable : ce n’est pas un accès illimité.
- Scheduler → workers → fournisseurs : secret de tâche, Google OAuth state et propriétaire, APNs ; secrets côté serveur (`push-dispatch/index.ts:17`, `google-calendar/index.ts:39`, `:111`). Livraison externe non testée ici.
- UI carte → iframe/tuiles : Leaflet local, données sérialisées avec échappement de `<`, labels textContent ; iframe sandbox, source du message et ID validés (`components/mapDocument.ts:11`, `CoachMap.web.tsx:14`). Le `postMessage('*')` de cette iframe opaque n’est pas, seul, une faille d’authentification ; le message contient un ID de coach public.
- Registry/Git → CI/build → artefact public : lockfiles et garde-fous présents ; avis nouveaux npm à trier ; aucun secret détecté dans les 621 fichiers suivis examinés.

#### Diagram

```mermaid
flowchart LR
  subgraph Clients
    U[Client ou coach]
    T[Equipe MFA]
  end
  subgraph Services
    A[Auth]
    P[API domaine]
    S[Storage]
    D[DB privee]
    W[Workers]
  end
  U --> A
  T --> A
  U --> P
  T --> P
  U --> S
  T --> S
  P --> D
  W --> D
  W --> G[Google Calendar]
  W --> N[APNs]
  U --> M[Tuiles carte]
  C[CI et dependances] --> U
```

## Assets and security objectives

| Asset | Why it matters | Security objective (C/I/A) |
|---|---|---|
| Pièces d’identité et qualifications | Usurpation, divulgation, décision injustifiée | C/I |
| Adresses privées et messages | Vie privée, exposition du domicile | C/I |
| Disponibilités, places, réservations | Double réservation, rendez-vous manqué | I/A |
| Sessions, rôles et secrets fournisseur | Accès au compte/équipe et intégrations | C/I |
| Journaux de décision et suppression | Traçabilité, recours et traitement des droits | I/A/C |
| Artefact distribué et dépendances | Compromission de plusieurs utilisateurs | I |
| Backups, DB et fichiers | Capacité de reprendre après incident | A/C/I |

## Attacker model

### Capabilities

Visiteur Internet envoyant des requêtes non fiables ; membre authentifié modifiant ses paramètres/IDs ou téléversant des fichiers ; détenteur d’une session volée ; compte équipe compromis ; dépendance de build compromise. L’attaquant peut connaître des identifiants publics et tenter de rejouer des commandes. Des utilisateurs légitimes simultanés peuvent aussi déclencher un incident de disponibilité sans attaque.

### Non-capabilities

Aucun accès supposé au service_role, au téléphone déverrouillé d’un tiers, aux clés Apple ou à l’infrastructure Supabase interne. Pas de contournement cryptographique, pas de faille XSS présumée démontrée, pas de modification directe du rôle depuis le frontend. Aucun flux bancaire réel à attaquer dans l’état actuel.

## Entry points and attack surfaces

| Surface | How reached | Trust boundary | Notes | Evidence (repo path / symbol) |
|---|---|---|---|---|
| Lecture/commande métier | POST Internet | Client → API/DB | Auth, propriétaire, idempotence, révision | `supabase/functions/product-api/index.ts:43`, `:198` |
| Dossier/assistance équipe | API + Storage | Compte → privilège | Rôle, MFA, attribution exclusive | `supabase/migrations/20261004172311_team_access_37.sql:90`, `connectedDomain.ts:787` |
| Upload/URL document | SDK Storage | Client → objets privés | Type/taille/chemin ; preuve serveur à préserver | `apps/mobile/src/product/deviceFiles.ts:52`, `:100` |
| OAuth/session | Auth/callbacks | Fournisseur → session | Google consentement distinct ; Apple natif | `apps/mobile/src/lib/auth.ts:149`, `supabase/functions/google-calendar/index.ts:39` |
| Tâches planifiées | Endpoint worker | Scheduler → serveur | Secret dédié, outbox/reprise | `supabase/functions/push-dispatch/index.ts:17` |
| Carte/HTML auxiliaire | Iframe/WebView | Contenu → application | Source + ID, sandbox, texte échappé | `apps/mobile/src/components/CoachMap.web.tsx:14` |
| Build/hébergement | npm/CI/export | Dépendance → code distribué | Avis ouverts ; CSP partielle | `apps/web/production-headers.txt:6`, preuves `dependencies.json` |

## Top abuse paths

1. Un client tente de remplacer un ID de réservation/document pour lire les données d’un autre → traverse API/Storage → divulgation si une future régression oublie l’autorisation. Contrôles existants ; aucun succès observé.
2. Un script malveillant parvient à s’exécuter sur l’origine web → lit la session accessible à JavaScript → agit sous le compte. L’injection initiale n’a pas été démontrée ; CSP actuelle peu restrictive sur les scripts.
3. Activité ou requêtes nombreuses → chargements/commits du store global → contention et conflits → échecs de réservation pour des utilisateurs sans lien entre eux. Risque architectural, débit de saturation non mesuré.
4. Un membre équipe compromis tente une décision injustifiée ou garde un accès après révocation → pièces et publication affectées. MFA/session/claim réduisent ce risque ; exploitation et revues de droits à confirmer.
5. Incident base ou suppression de fichiers → restauration de DB seule → métadonnées présentes mais justificatifs absents → activité et recours bloqués. Aucun exercice complet disponible.
6. Compte supprimé dans Partant mais lien fournisseur non révoqué → autorisation Apple subsiste/réinscription confuse → cycle de vie incomplet. Ce n’est pas une preuve d’accès conservé à la DB Partant.
7. Fichiers/historiques accumulés par comptes valides → coût ou charge croissante → ralentissement/indisponibilité. Plafond par fichier présent ; quotas cumulés et nettoyage des orphelins non démontrés dans le périmètre examiné.

## Threat model table

| Threat ID | Threat source | Prerequisites | Threat action | Impact | Impacted assets | Existing controls (evidence) | Gaps | Recommended mitigations | Detection ideas | Likelihood | Impact severity | Priority |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| TM-001 | Compte ordinaire | Session valide | Tenter ID hors périmètre | Données d’un tiers | Documents/messages | Projection `connectedDomain.ts:782`, `:967`, droits DB refusés, tests | Pas de nouvelle recette adversariale serveur actuelle | Garder tests refus inter-compte dans CI et recette isolée Storage/API | Refus 403 anormaux, URLs signées auditées sans contenu | low : contrôles examinés | high : identité/adresse | medium |
| TM-002 | Script compromis | Exécution JS sur origine, non démontrée | Lire session puis usurper | Prise de compte | Session/messages | React échappement ; SecureStore natif ; sandbox carte | Session web lisible JS, CSP sans script-src ; avis build non triés | CSP adaptée/testée, limiter tiers, revue dépendances ; séparer origines si nécessaire | Rapports CSP, anomalies session | medium conditionnel, pas XSS trouvée | high | high |
| TM-003 | Volume public/bot | Accès public ou compte valide | Accumuler lectures/écritures | Saturation/conflits | Réservations/disponibilité | Corps borné, 120 appels/min acteur, idempotence, checkpoint | Révision/load globaux ; recherche/listes sans pagination générale | Charge isolée, budgets, pagination, transactions ciblées et métriques | p95, erreurs409/429/5xx, mémoire/CPU | medium : large ouverture, charge inconnue | high | high |
| TM-004 | Compte équipe compromis | Session équipe et MFA | Abuser des décisions/justificatifs | Validation injustifiée/fuite | Dossiers/publication | AAL2/facteur/session/claim et rôle SQL37 | Processus humain et cycle de retrait à revalider | Droits nominatifs minimaux, revue périodique, alerte décision sensible et recette retrait | Logs acteur/dossier, volume d’accès | low avec contrôles actuels | high | medium |
| TM-005 | Incident/opérateur | Panne ou perte de fichier | Restauration incomplète | Perte de service/preuve | DB/Storage | Worker reprise suppression, source/migrations versionnées | Aucune restauration complète exécutée | Backup DB+objets+config, restauration isolée, RPO/RTO et responsable | Alerte backup, contrôle intégrité échantillonné | medium, opérations non validées | high | high |
| TM-006 | Cycle de vie incomplet | Compte Apple supprimé | Autorisation fournisseur reste active | Réinscription/confidentialité incomplètes | Identité/consentement | Effacement métier, Storage/Auth, jobs terminés | Révocation fournisseur non démontrée | Implémenter/vérifier parcours applicable Apple sans bloquer abusivement l’effacement | Échec/reprise suppression sans données sensibles | medium : étape absente du worker examiné | medium | medium |
| TM-007 | Compte abusif ou usage normal | Peut uploader/échanger | Accumuler objets/historiques | Coût et lenteur | Storage/quotas/service | MIME/5–10 Mo, droits propriétaire, message4000caractères | Quotas cumulés et cycle orphelins non prouvés | Mesurer, quotas raisonnables, purge orphelins sûre, pagination | Volume par compte, objets non référencés, taille store | medium | medium | medium |

## Criticality calibration

- **critical** : lecture anonyme massive des pièces privées ; promotion administrative sans contrôle serveur. Aucun de ces cas démontré ici.
- **high** : session web compromise permettant d’agir pour un compte ; indisponibilité générale des réservations ; perte de fichiers sans reprise. Priorité conditionnée aux prérequis, pas à un score npm isolé.
- **medium** : abus ciblé soumis à une session/attribution ; cycle de révocation fournisseur incomplet ; quota individuel insuffisant.
- **low** : incohérence d’étiquette sans donnée privée ; détail public redondant sans impact sur droits/transactions.

La priorité de menace n’est pas la priorité produit P0 : un parcours commercial simulé est un P0 de lancement même sans attaque. Les avis npm sont un travail de maintenance défensive ; aucun algorithme cryptographique ni exploitation n’a été analysé. Le critique `cross-spawn` remonté concerne Windows/outillage : revue des chemins d’exécution avant conclusion runtime.

## Focus paths for security review

| Path | Why it matters | Related Threat IDs |
|---|---|---|
| `supabase/functions/product-api/index.ts` | Acteur, fréquences, projection, conflits et permissions | TM-001/003/004 |
| `apps/mobile/src/product/connectedDomain.ts` | Projection publique/privée et autorisation métier | TM-001/004 |
| `supabase/migrations/20261004172311_team_access_37.sql` | MFA, session, rôles et attribution en transaction | TM-004 |
| `supabase/migrations/20260921173312_backend_push_23.sql` | Révision globale, outbox et purge technique | TM-003/007 |
| `apps/mobile/src/product/deviceFiles.ts` | Upload, prévisualisation et URL signée | TM-001/007 |
| `apps/mobile/src/lib/authStorage.ts` | Session web accessible JS | TM-002 |
| `apps/web/production-headers.txt` | Protection réellement servie à vérifier | TM-002 |
| `supabase/functions/_shared/accountDeletion.ts` | Reprise d’effacement et étape fournisseur | TM-005/006 |
| `supabase/functions/google-calendar/index.ts` | Consentement séparé, state, identité | TM-001/002 |
| `supabase/functions/push-dispatch/index.ts` | Secret scheduler, destinataire, environnement | TM-001/005 |
| `apps/mobile/src/components/CoachMap.web.tsx` | Frontière iframe et messages | TM-002 |
| Lockfiles + `.github/workflows` | Dépendances/outillage/artefact distribué | TM-002 |

Contrôle qualité : surfaces découvertes et frontières décrites ; natif/web/serveur distingués ; outillage séparé du runtime ; cible publique confirmée ; données réelles non modifiées ; menaces non présentées comme exploits prouvés. Restent non vérifiés : protection à l’hébergeur, configuration finale fournisseurs, charge, restauration et recette appareil.

Références : [Apple TN3194](https://developer.apple.com/documentation/technotes/tn3194-handling-account-deletions-and-revoking-tokens-for-sign-in-with-apple), [sauvegardes Supabase](https://supabase.com/docs/guides/platform/backups). Le corps du rapport principal porte les recommandations produit B01–B09/N01–N05 et leurs critères de sortie.
