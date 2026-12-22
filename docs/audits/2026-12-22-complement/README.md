# Preuves du nouvel audit — 22 décembre 2026

Référence : `3889bd81504cbba1c48985393a3300048e5dd1ea`. Lire le [rapport principal](../../audit-complet-partant-2026-12-22.md), les [parcours et scénarios](parcours-et-recette.md) et le [modèle de menace](Partant-audit-decembre-threat-model.md).

## Résultats nouveaux

| Preuve | Contenu / portée |
|---|---|
| [unit-dom.json](unit-dom.json) | Un passage complet : 49 suites métier/DOM réussies. Les doubles de fournisseurs et données locales restent des simulations. |
| [browser.json](browser.json) | 12 suites navigateur réussies ; pas une recette native. |
| [ui-audit.json](ui-audit.json) | 20 états responsive, contrôles axe et débordements. Ne couvre pas toutes les règles d’accessibilité ni VoiceOver. |
| [dependencies.json](dependencies.json) | Synthèse des nouveaux audits npm mobile, QA et ancien service Calendar. Nombre de paquets affectés distinct du nombre d’avis. |
| [tokens.json](tokens.json) | Comptage de styles littéraux ; indicateurs de maintenance, pas nombre de défauts visuels. |
| [server-readonly.json](server-readonly.json) | Réponse agrégée Supabase en lecture seule : volumes, suppressions, version PostgreSQL et droits directs. Aucun contenu de compte ni justificatif. Les autres contrôles de configuration/RPC/buckets/conseillers sont consignés dans le rapport. |

TypeScript et détection de secrets ont également réussi ; leurs sorties terminal ne sont pas des preuves d’exécution d’un binaire signé. Les journaux détaillés de cette session restent localement dans `output/playwright/audit-complementaire/` ; ce dossier n’est pas requis pour lire le rapport.

## Manipulations complémentaires

- [Exploration mobile](explorer-390.png), [profil](profile-mobile.yml).
- [Confirmation fictive](confirmed.yml), [retour après confirmation](back-after-confirm.yml).
- [Jour coach](coach-day.yml), [plage invalide](invalid-range.yml), [abandon de modification](discard-range.yml).
- [Dossier coach validé — capture](coach-documents.png), [arbre accessible](coach-documents.yml).
- [Compte et accès aux échanges](account.yml).

Chrome visible, profil isolé, données fictives sous la clé `partant-native-recette-audit-complet-2212`. Paiement et authentification de ces captures sont simulés. Le stockage local, le stockage de session et les cookies de cette session ont été effacés, puis le navigateur de test fermé. Aucun compte de test distant n’a été créé ; aucune donnée réelle n’a été modifiée. Les autres suites utilisent leurs contextes isolés.

## Repères de sources

Les noms courts du rapport désignent les fichiers de `apps/mobile/src/product/`, sauf indication contraire :

- `ProductApp.tsx`, `ui.tsx`, `CoachVerification.tsx`, `CoachConfiguration.tsx`, `AvailabilityIntervals.tsx`, `MessagesScreen.tsx`, `workflows.ts`, `privacyContent.ts`, `connectedDomain.ts`.
- `web/DesktopShell.tsx`, `web-agenda/DesktopAgenda.tsx` sont des sous-dossiers de cette même source produit.
- `authStorage.ts`, `authStorage.native.ts`, `auth.ts`, `errors.ts` sont dans `apps/mobile/src/lib/`.
- `product-api/index.ts`, `push-dispatch/index.ts`, `_shared/accountDeletion.ts` sont dans `supabase/functions/`.
- Les migrations sont dans `supabase/migrations/` ; les entêtes d’hébergement dans `apps/web/production-headers.txt`.

Les numéros de ligne se rapportent uniquement au commit indiqué. Les captures de `docs/audits/2026-12-22/` appartiennent au premier audit du même jour : elles sont explicitement distinguées des nouvelles preuves.

## Limites

Aucune modification du code produit, aucun déploiement, achat, publication ni changement d’un compte réel. Aucun essai physique, paiement réel, test de charge distant, restauration, réception push, consentement OAuth personnel ou livraison e-mail réelle exécuté ici. Node utilisé : 24.24.0 ; version demandée par `.nvmrc` : 24.19.0. Export QA local du même commit, avec configuration fictive. Les résultats ne valent donc pas validation de production ou conformité juridique complète.
