// Generate hashes from the shipped executable snippets, never from user data.
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const root = path.resolve(__dirname, '..');
function webSecurityHeaders(directory) {
  const ts = require('../apps/mobile/node_modules/typescript');
  const previous = require.extensions['.ts'];
  let mapScripts;
  try {
    require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, esModuleInterop: true },
    }).outputText, filename);
    ({ mapScripts } = require('../apps/mobile/src/components/mapDocument.ts'));
  } finally {
    if (previous) require.extensions['.ts'] = previous;
    else delete require.extensions['.ts'];
  }
  const html = fs.readFileSync(path.join(directory, 'index.html'), 'utf8');
  const inline = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
    .filter(([, attrs]) => !/\bsrc\s*=/i.test(attrs) && !/application\/json/i.test(attrs))
    .map(([, , body]) => body);
  const hashes = [...new Set([...inline, ...mapScripts].map(body => `'sha256-${createHash('sha256').update(body).digest('base64')}'`))];
  // Keep the sandboxed map: its data is inert JSON, its two scripts are static.
  const policy = `object-src 'none'; base-uri 'self'; frame-ancestors 'self'; script-src 'self' ${hashes.join(' ')}; script-src-attr 'none'; form-action 'self'`;
  const template = fs.readFileSync(path.join(root, 'apps/web/production-headers.txt'), 'utf8');
  return template.replace(/  Content-Security-Policy: .*/, `  Content-Security-Policy: ${policy}`);
}
module.exports = { webSecurityHeaders };
if (require.main === module) {
  const directory = path.resolve(process.argv[2] || path.join(root, 'apps/web/dist-production'));
  fs.writeFileSync(path.join(directory, '_headers'), webSecurityHeaders(directory));
  console.log('Production script policy generated for this export. Host application still required.');
}
