/*
  Raio-X SPFC · gerar-og.js
  Gera og-card.png (1200×630) na raiz do projeto a partir de ferramentas/og.html.
  É a imagem que aparece quando o link do site é compartilhado (WhatsApp, LinkedIn, X)
  e no topo do README. Lê só data/dados.js, então basta rodar depois do montar.py.
  Uso:  node ferramentas/gerar-og.js
  Fontes: igual ao gerar-card.js. Se as fontes do Google não carregarem, instale
  @fontsource-variable/anybody @fontsource-variable/instrument-sans three@0.160.0
  e passe FONTES=/caminho/node_modules.
*/
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const RAIZ = path.resolve(__dirname, '..');

function cssLocal(dir) {
  if (!dir) return null;
  const faces = [['Anybody', 'anybody', '100 900', '50% 150%'], ['Instrument Sans', 'instrument-sans', '400 700', '75% 100%']];
  let css = '';
  for (const [fam, pkg, w, st] of faces) {
    const p = path.join(dir, '@fontsource-variable', pkg, 'files', `${pkg}-latin-standard-normal.woff2`);
    if (fs.existsSync(p)) css += `@font-face{font-family:"${fam}";font-weight:${w};font-stretch:${st};src:url(data:font/woff2;base64,${fs.readFileSync(p).toString('base64')}) format("woff2")}\n`;
  }
  return css || null;
}

(async () => {
  const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'], executablePath: process.env.CHROME || undefined });
  const p = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  const css = cssLocal(process.env.FONTES);
  if (css) await p.route('**/fonts.googleapis.com/**', r => r.fulfill({ status: 200, contentType: 'text/css', body: css }));
  const tj = process.env.FONTES && path.join(process.env.FONTES, 'three', 'build', 'three.min.js');
  if (tj && fs.existsSync(tj)) await p.route('**/three.min.js', r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(tj, 'utf8') }));
  await p.goto('file://' + path.join(RAIZ, 'ferramentas', 'og.html'));
  await p.waitForSelector('body[data-pronto="1"]');
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(300);
  const out = path.join(RAIZ, 'og-card.png');
  await p.screenshot({ path: out, clip: { x: 0, y: 0, width: 1200, height: 630 } });
  await b.close();
  console.log('ok:', out);
})();
