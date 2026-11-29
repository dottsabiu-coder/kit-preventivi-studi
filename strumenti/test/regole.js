// Uso: node strumenti/test/regole.js <cartella del sito generato> <cartella per gli screenshot>
// Prova le quattro combinazioni carta × soglia sui due calcolatori (un importo sotto e uno sopra la soglia letta dalla pagina).
const { chromium } = require('playwright'); const fs = require('fs'); const ROOT = process.argv[2]; const SEG = fs.readdirSync(ROOT).find(d => /^segreteria-/.test(d));
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1200, height: 900 } }); const errs = [];
  await ctx.route('https://sito.test/**', r => { const p = new URL(r.request().url()).pathname; const f = ROOT + (p.endsWith('/') ? p + 'index.html' : p);
    r.fulfill({ status: fs.existsSync(f) ? 200 : 404, contentType: f.endsWith('.js') ? 'text/javascript' : f.endsWith('.png') ? 'image/png' : 'text/html', body: fs.existsSync(f) ? fs.readFileSync(f) : '' }); });
  const pg = await ctx.newPage(); pg.on('pageerror', e => errs.push(e.message)); await pg.goto('https://sito.test/'); await pg.waitForTimeout(600);
  const SOGLIA = await pg.evaluate(() => SOGLIA), BASSO = Math.min(3000, Math.round(SOGLIA / 2)), ALTO = SOGLIA + 3000;
  for (const [carta, imp] of [['debito', BASSO], ['debito', ALTO], ['altro', BASSO], ['altro', ALTO]]) {
    await pg.check(`input[name=carta][value=${carta}]`); await pg.fill('#importo', String(imp)); await pg.dispatchEvent('#importo', 'input'); await pg.waitForTimeout(200);
    const t = (await pg.textContent('#results')).replace(/\s+/g, ' '); const d = await pg.locator('#results tbody tr td:first-child').allTextContents();
    console.log(`pazienti ${carta} ${imp}: ${t.slice(0, 70)}… | durate ${d.join(',')}`); }
  await pg.screenshot({ path: process.argv[3] + '/landing-esempio.png' });
  const sg = await ctx.newPage(); sg.on('pageerror', e => errs.push(e.message)); await sg.goto(`https://sito.test/${SEG}/`); await sg.waitForTimeout(600);
  for (const [bc, imp] of [['si', BASSO], ['si', ALTO], ['no', BASSO], ['no', ALTO]]) {
    await sg.check(`input[name=bc][value=${bc}]`); await sg.fill('#importo', String(imp)); await sg.dispatchEvent('#importo', 'input'); await sg.waitForTimeout(200);
    console.log(`segreteria bancomat ${bc} ${imp}: ${(await sg.textContent('#results')).replace(/\s+/g, ' ').slice(0, 150)}…`); }
  console.log('menu:', await sg.locator('#prodotto option').allTextContents(), '| errori:', errs.length ? errs : 'nessuno'); await b.close(); })();
