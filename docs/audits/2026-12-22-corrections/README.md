# Preuves des corrections de décembre

Référence : [livraison 39](../../corrections-audit-39.md). Code local issu de `3889bd8`, non commité/poussé lors de l’intervention. Date : 22 décembre 2026. Node 24.24.0, Chrome installé sur le poste, React Native Web et fixtures locales. `.nvmrc` demande 24.19.0 : l’environnement exact CI n’est pas assimilé à ce poste.

- `browser.json` : les 13 suites navigateur passent, dont réservation, coach, dossiers, agenda, retours, équipe simulée, clavier et accessibilité.
- `unit-dom.json` : **50/50 suites réussies sur la passe finale complète**, après stabilisation de l’export et correction des assertions de pagination.
- `extended-browser.txt` : la suite 39 complétée passe 19 contrôles, dont catalogue de plus de 12 coachs, historique de 120 messages et lien ouvrant un nouvel onglet. Ce fichier complète le passage à 16 contrôles enregistré dans `browser.json`.
- `responsive.json` : 20 états à 320/390/820/1440 px, aucun débordement, exception applicative ou violation des règles axe exécutées. Les captures détaillées restent dans `output/playwright/corrections-decembre/responsive`.
- `release-check.txt` : export public local force le mode connecté et refuse les paramètres/données de démo. API interceptée avec une réponse vide fictive ; aucune connexion réelle testée par ce scénario.
- `dependencies-mobile.json` : résultat npm daté, huit avis racines restants. Le contrôle de dépendances reste en échec, aucune exception nouvellement ajoutée.
- `capacity-local.json` : référence CPU/taille de données synthétiques, sans réseau ni SQL ni concurrence. Aucune capacité de production démontrée.

Les suites unitaires/DOM ont été rejouées après stabilisation de l’export ; voir la synthèse finale de la livraison. Les tentatives précédentes sont conservées dans `output/playwright/corrections-decembre` : certains échecs provenaient d’un export reconstruit pendant leur lecture, et d’assertions devenues obsolètes (bouton devenu lien, titre de confirmation, lecture de deux conversations au lieu d’une). Ils n’ont pas été transformés en succès : les scénarios ont été corrigés puis relancés. Toujours terminer l’export avant de lancer les tests qui lisent `apps/mobile/dist`.

## Reproduction

1. Installer les dépendances verrouillées mobile/QA en conservant le postinstall, puis exécuter `npm --prefix apps/mobile run typecheck`.
2. Construire l’export web et iOS depuis `apps/mobile` avec les variables QA publiques fictives de `.github/workflows/qa.yml` ; attendre sa fin.
3. Exécuter `node scripts/qa-33.cjs`. Les dépendances QA sont résolues dans `tools/qa/node_modules` par le runner.
4. Servir `apps/mobile/dist` localement, puis exécuter `node scripts/qa-33.cjs --browser` avec `PARTANT_QA_URL` et `PARTANT_QA_CHROME` adaptés au poste. Aucun compte réel nécessaire.
5. Pour le contrôle responsive, utiliser `scripts/audit-ui-20260930.cjs` avec les chemins Playwright/axe et un dossier de preuves ; pour l’export public, `npm --prefix apps/web run build:production` puis `scripts/test-release-36.cjs` sur le serveur local de cet export.
6. Vérifier séparément `node scripts/check-dependencies-36.cjs` : son échec actuel est attendu et reste un point de sécurité ouvert, pas un test vert.

Les contextes de tests sont fermés, le stockage/cookies de la session interactive ont été nettoyés. Aucun compte ou réservation n’a été créé sur Supabase. L’ancien rapport historique de volume est restauré après les tests ; les nouvelles preuves restent dans le dossier de cette livraison.

Aucune archive Xcode signée, validation iPhone/Android physique, action équipe réelle, transaction monétaire, réception APNs, synchronisation Calendar ou restauration de serveur dans cette recette. Les exports QA utilisent une clé publique factice : ils ne constituent pas les artefacts configurés pour une publication.
