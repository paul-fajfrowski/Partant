// Isolated presentation regressions: no server, accounts or real credentials.
const fs = require('node:fs'), assert = require('node:assert/strict');
const ts = require('../apps/mobile/node_modules/typescript');
require.extensions['.ts'] = (m, f) => m._compile(ts.transpileModule(fs.readFileSync(f, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true },
}).outputText, f);
const M = require('../apps/mobile/src/product/model.ts');
const W = require('../apps/mobile/src/product/workflows.ts');
const { offerReadiness } = require('../apps/mobile/src/product/offerReadiness.ts');
const { mapDocument, mapScripts } = require('../apps/mobile/src/components/mapDocument.ts');
const { webSecurityHeaders } = require('./web-security-headers.cjs');
let checks = 0;
function ok(value, label) { assert.ok(value, label); checks++; }
const s = W.loginDemo(M.newPreviewStore(), 'thomas@example.test', '', 'coach', false);
const c = M.allCoaches(s).find(c => c.id === '0');
const o = s.offers.find(o => o.coach === c.id && o.kind === 'Individuel');
s.settings ??= {};
s.settings[c.id] = { ...M.configFor(s, c.id), weeklyConfigured: true, week: [[], [], [], [], [], [], []], exceptions: {}, published: true };
ok(offerReadiness(s, c, o).section === 'schedule', 'Active does not mean bookable');
const day = M.addDays(M.today(), 1);
s.settings[c.id].exceptions[day] = [['10:07', '12:07', [o.id], c.formats]];
ok(offerReadiness(s, c, o).label === 'Réservable', 'Date-specific coach-chosen opening');
ok(W.hasBookableOpening(s, c.id), 'Same publication engine accepts this opening');
s.settings[c.id].published = false;
ok(offerReadiness(s, c, o).label.includes('non publié'), 'Not falsely announced live');
ok(offerReadiness(s, c, { ...o, active: false }).label === 'En pause', 'Paused offer');
ok(offerReadiness(s, c, { ...o, formats: [] }).section === 'places', 'Missing venue action');
s.settings[c.id].suspension = { active: true };
ok(offerReadiness(s, c, o).label === 'Profil suspendu', 'Suspension never bypassed');
delete s.settings[c.id].suspension;
s.settings[c.id].dossier = { ...s.settings[c.id].dossier, status: 'pending', verification: undefined };
ok(offerReadiness(s, c, o).section === 'documents', 'Dossier remains mandatory');

const points = [{ id: 'public', latitude: 48.8, longitude: 2.3, label: '<quartier>', name: 'Coach' }];
const html = mapDocument(points);
ok(html.includes('type="application/json"'), 'Map data remains inert JSON');
ok(!html.includes('<quartier>'), 'Data cannot become markup');
for (const script of mapScripts) ok(html.includes(`<script>${script}</script>`), 'Stable executable map script');
const headers = webSecurityHeaders('apps/mobile/dist');
ok(headers.includes("script-src 'self' 'sha256-"), 'Generated script policy');
ok(!headers.includes('unsafe-inline') && !headers.includes('unsafe-eval'), 'No broad script execution exception');
ok(headers.includes("script-src-attr 'none'"), 'Inline handlers disabled');
console.log(`PASS ${checks} readiness, date-specific opening and web-policy checks.`);
