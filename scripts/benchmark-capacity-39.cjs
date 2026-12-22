// Local synthetic baseline only: no HTTP, SQL, accounts or real data.
// This does NOT measure database contention or establish production capacity.
const fs = require('node:fs'), path = require('node:path'), { performance } = require('node:perf_hooks');
const ts = require('../apps/mobile/node_modules/typescript');
require.extensions['.ts'] = (m, f) => m._compile(ts.transpileModule(fs.readFileSync(f, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true },
}).outputText, f);
const M = require('../apps/mobile/src/product/model.ts'), D = require('../apps/mobile/src/product/connectedDomain.ts');
const base = M.newPreviewStore(), coach = M.allCoaches(base)[0], cfg = M.configFor(base, coach.id), offer = base.offers.find(o => o.coach === coach.id);
const results = [];
for (const count of [10, 100, 500]) {
  const s = D.emptyConnected();
  const actor = { id: 'synthetic-client', email: 'synthetic@example.invalid' };
  s.identities = [{ ...actor, name: 'Client fictif', role: 'client', coachId: null }];
  for (let i = 0; i < count; i++) {
    const id = `synthetic-coach-${i}`;
    s.extraCoaches.push({ ...coach, id, name: `Coach fictif ${i}` });
    s.settings[id] = { ...cfg, published: true };
    s.offers.push({ ...offer, id: `offer-${i}`, coach: id });
    for (let j = 0; j < 10; j++) {
      const booking = `booking-${i}-${j}`;
      s.bookings.push({ id: booking, coach: id, clientId: i === 0 ? actor.id : `client-${i}`, clientName: 'Fictif', day: '2026-12-01', time: '10:00', duration: 60, offerId: `offer-${i}`, serviceName: 'Séance fictive', kind: 'Individuel', format: 'Extérieur', seats: 1, price: 50, paid: 0, refunded: 0, goal: '', address: 'Lieu fictif', status: 'completed' });
      s.messages[booking] = Array.from({ length: 20 }, (_, k) => ({ id: `${booking}-${k}`, who: id, text: 'Message de mesure fictif.', createdAt: 1796112000000 + k * 1000 }));
    }
  }
  const encoded = JSON.stringify(s), samples = [];
  let payload;
  for (let i = 0; i < 10; i++) {
    const start = performance.now();
    payload = JSON.stringify(D.project(JSON.parse(encoded), actor));
    samples.push(performance.now() - start);
  }
  samples.sort((a, b) => a - b);
  results.push({ coaches: count, bookings: s.bookings.length, messages: count * 200, globalBytes: Buffer.byteLength(encoded), projectedBytes: Buffer.byteLength(payload), localParseProjectSerializeP50ms: +samples[4].toFixed(2), localParseProjectSerializeP95ms: +samples[9].toFixed(2) });
}
const report = { date: new Date().toISOString(), node: process.version, scope: 'Synthetic local CPU/payload baseline; no network, SQL, concurrency or capacity validation', results };
const target = process.argv[2];
if (target) { fs.mkdirSync(path.dirname(target), { recursive: true }); fs.writeFileSync(target, JSON.stringify(report, null, 2)); }
console.log(JSON.stringify(report, null, 2));
