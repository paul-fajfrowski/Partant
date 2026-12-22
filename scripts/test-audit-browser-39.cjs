// Real browser, isolated local fixtures. Never sends a mutation to Supabase.
const fs = require('node:fs'), assert = require('node:assert/strict');
const ts = require('../apps/mobile/node_modules/typescript');
require.extensions['.ts'] = (m, f) => m._compile(ts.transpileModule(fs.readFileSync(f, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true },
}).outputText, f);
const M = require('../apps/mobile/src/product/model.ts'), W = require('../apps/mobile/src/product/workflows.ts');
const { chromium } = require(process.env.PARTANT_QA_PLAYWRIGHT || '../tools/qa/node_modules/playwright');
const { webSecurityHeaders } = require('./web-security-headers.cjs');
const origin = process.env.PARTANT_QA_URL || 'http://127.0.0.1:8081';
const csp = webSecurityHeaders('apps/mobile/dist').match(/  Content-Security-Policy: (.*)/)[1];
let checks = 0;
function ok(value, label) { assert.ok(value, label); checks++; }
function clientFixture() {
  const s = W.loginDemo(M.newPreviewStore(), 'alex@example.test', 'Alex', 'client', false);
  const o = s.offers.find(o => o.coach === '0' && o.kind === 'Individuel');
  s.bookings = [{ id: 'qa39', coach: '0', clientId: s.account.id, clientName: 'Alex', day: M.addDays(M.today(), 1), time: '14:07', duration: 60, offerId: o.id, serviceName: o.name, kind: o.kind, format: 'Extérieur', seats: 1, price: o.price, paid: o.price, refunded: 0, goal: '', address: 'Parc fictif', status: 'confirmed', cancelHours: 24 }];
  s.messages = { qa39: Array.from({ length: 120 }, (_, i) => ({ id: `m${i}`, who: 'coach-0', text: `Échange ${i}`, createdAt: Date.now() - (120 - i) * 1000 })) };
  s.notices = [];
  return s;
}
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.PARTANT_QA_CHROME, headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await context.addInitScript(s => { if (window === window.top) localStorage.setItem('partant-native-preview-v1', JSON.stringify(s)); }, clientFixture());
    await context.route(`${origin}/**`, async route => {
      const response = await route.fetch();
      await route.fulfill({ response, headers: { ...response.headers(), ...(response.headers()['content-type']?.includes('text/html') ? { 'content-security-policy': csp } : {}) } });
    });
    const p = await context.newPage();
    const errors = [];
    p.on('pageerror', e => errors.push(e.message));
    await p.goto(`${origin}/?data=preview&view=explore`);
    await p.getByTestId('account-unread-badge').waitFor();
    ok(await p.getByRole('tab', { name: /Mon espace, 120 messages/ }).count(), 'Client unread badge');
    const first = p.getByRole('button', { name: /^\d{2}:\d{2}$/ }).first();
    await first.waitFor();
    const slot = await first.boundingBox(), nav = await p.getByRole('tablist').boundingBox();
    ok(slot.y + slot.height < nav.y, 'First available slot above nav, including returning-client shortcut');
    await p.getByRole('tab', { name: /Mon espace/ }).click();
    await p.getByRole('button', { name: 'Mes messages', exact: true }).click();
    await p.getByTestId('conversation-0-alex@example.test').click();
    await p.getByTestId('message-m119').waitFor();
    ok(await p.locator('[data-testid^="message-m"]').count() === 40, 'Only forty messages rendered');
    await p.waitForFunction(() => {
      const s = JSON.parse(localStorage.getItem('partant-native-preview-v1'));
      return s.messages.qa39[119].readBy?.includes(s.account.id);
    });
    ok(await p.evaluate(() => {
      const s = JSON.parse(localStorage.getItem('partant-native-preview-v1'));
      return !s.messages.qa39[0].readBy?.includes(s.account.id);
    }), 'Hidden history remains unread');
    await p.getByRole('button', { name: 'Voir les messages précédents', exact: true }).click();
    await p.getByTestId('message-m79').waitFor();
    ok(await p.getByTestId('message-m119').count() === 0, 'Historical window is bounded');
    await p.getByRole('button', { name: 'Revenir aux derniers messages', exact: true }).click();
    await p.getByTestId('message-m119').waitFor();
    ok(await p.locator('[data-testid^="message-m"]').count() === 40, 'Return to latest messages');
    await p.setViewportSize({ width: 1440, height: 950 });
    await p.getByTestId('desktop-nav-explore').click();
    ok(await p.getByTestId('desktop-nav-messages').getAttribute('href'), 'Real desktop navigation links');
    const newTab = context.waitForEvent('page');
    await p.getByTestId('desktop-nav-bookings').click({ modifiers: ['ControlOrMeta'] });
    const opened = await newTab;
    await opened.waitForURL(/view=bookings/);
    ok(new URL(opened.url()).searchParams.get('data') === 'preview', 'Modified click opens the intended route in the same isolated mode');
    await opened.close();
    const skip = p.getByRole('link', { name: 'Aller au contenu principal' });
    await skip.focus(); await p.keyboard.press('Enter');
    ok(await p.evaluate(() => document.activeElement?.id === 'partant-main'), 'Skip link moves keyboard focus');
    await p.getByRole('button', { name: 'Voir le profil de Thomas Martin', exact: true }).click();
    ok(await p.getByRole('heading', { name: 'Thomas Martin', level: 1 }).count() === 1, 'Profile title level');
    ok(await p.getByRole('heading', { name: /ans$/ }).count() === 0, 'Metrics are not headings');
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Desktop booking rail does not overflow');
    await p.getByTestId('desktop-nav-explore').click();
    await p.getByRole('button', { name: 'Voir la carte', exact: true }).click();
    await p.frameLocator('iframe[title="Coachs autour de vous"]').locator('.price').first().waitFor();
    checks++;
    await p.evaluate(() => { const s = document.createElement('script'); s.textContent = 'window.partantDisallowedScript = true'; document.body.append(s); });
    ok(await p.evaluate(() => window.partantDisallowedScript !== true), 'Unapproved inline script blocked by generated policy');
    ok(errors.length === 0, `No app errors: ${errors.join('; ')}`);
    await context.close();
    const coach = W.loginDemo(M.newPreviewStore(), 'thomas@example.test', '', 'coach', false);
    const cc = await browser.newContext({ viewport: { width: 1440, height: 950 } });
    await cc.addInitScript(s => { if (window === window.top) localStorage.setItem('partant-native-preview-v1', JSON.stringify(s)); }, coach);
    const q = await cc.newPage();
    await q.goto(`${origin}/?data=preview&surface=web&view=config&section=documents`);
    await q.getByText('Votre dossier est validé.', { exact: false }).waitFor();
    ok(await q.getByText('Ajoutez vos pièces, puis', { exact: false }).count() === 0, 'Approved dossier has state-specific copy');
    await cc.close();
    const catalogue = M.newPreviewStore();
    const referenceCoach = M.allCoaches(catalogue).find(c => c.id === '0');
    const referenceOffer = catalogue.offers.find(o => o.coach === '0' && o.kind === 'Individuel');
    catalogue.settings ??= {};
    for (let i = 0; i < 24; i++) {
      const id = `catalogue-${i}`;
      (catalogue.extraCoaches ??= []).push({ ...referenceCoach, id, name: `Coach catalogue ${i}` });
      catalogue.settings[id] = { ...M.configFor(catalogue, '0'), weeklyConfigured: true, published: true };
      catalogue.offers.push({ ...referenceOffer, id: `${id}:solo`, coach: id });
    }
    const dc = await browser.newContext({ viewport: { width: 1440, height: 950 } });
    await dc.addInitScript(s => { if (window === window.top) localStorage.setItem('partant-native-preview-v1', JSON.stringify(s)); }, catalogue);
    const d = await dc.newPage();
    await d.goto(`${origin}/?data=preview&surface=web&view=explore`);
    await d.getByRole('button', { name: 'Coachs : page suivante', exact: true }).waitFor();
    ok(await d.getByTestId('desktop-coach-card').count() === 12, 'Large catalogue first page bounded to twelve coaches');
    await d.getByRole('button', { name: 'Coachs : page suivante', exact: true }).click();
    ok(await d.getByTestId('desktop-coach-card').count() === 12, 'Large catalogue second page bounded');
    await d.getByRole('textbox', { name: 'Rechercher un sport, un coach ou un quartier' }).fill('catalogue 23');
    await d.getByRole('button', { name: 'Voir le profil de Coach catalogue 23', exact: true }).waitFor();
    ok(await d.getByTestId('desktop-coach-card').count() === 1, 'Search covers the whole catalogue and resets pagination');
    await dc.close();
    console.log(`PASS ${checks} client/coach UX, bounded history, accessible navigation and applied CSP checks.`);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
