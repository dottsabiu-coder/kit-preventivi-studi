// Uso: node strumenti/test/preventivo.js <cartella del sito generato> <cartella per i file di prova>
const { chromium } = require('playwright'); const fs = require('fs');
const ROOT = process.argv[2], S = process.argv[3]; const store = {}; let n = 0, ultimoAI = null, ultimoFile = null, molte = false;
const VOCI = [{ descr: 'Prima visita e radiografie', opz: '', qta: 1, prezzo: 80 }, { descr: 'Devitalizzazione · 4.6', opz: 'A', qta: 1, prezzo: 350 }, { descr: 'Ricostruzione in fibra · 4.6', opz: 'A', qta: 1, prezzo: 200 }, { descr: 'Corona in zirconia · 4.6', opz: 'A', qta: 1, prezzo: 650 }, { descr: 'Estrazione · 4.6', opz: 'B', qta: 1, prezzo: 150 }, { descr: 'Impianto e corona · 4.6', opz: 'B', qta: 1, prezzo: 2750 }];
(async () => {
  const b = await chromium.launch();
  const mk = await b.newPage(); await mk.setContent('<h1>Preventivo n. 2026/0123</h1><p>Paziente: Marco (prova)</p><table border=1><tr><td>Devitalizzazione 46</td><td>350,00 €</td></tr><tr><td>Ricostruzione in fibra 46</td><td>200,00 €</td></tr><tr><td>Corona in zirconio 46</td><td>650,00 €</td></tr><tr><td><b>Totale</b></td><td><b>1.200,00 €</b></td></tr></table>');
  await mk.pdf({ path: S + '/preventivo-prova.pdf', format: 'A4' }); await mk.close();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true }); const errs = [];
  await ctx.route('https://sito.test/**', async r => { const u = new URL(r.request().url()), p = u.pathname;
    if (p === '/api/report') { const bd = JSON.parse(r.request().postData());
      if (bd.modo === 'voci') { ultimoFile = bd.file; const v = molte ? Array.from({ length: 20 }, (_, i) => ({ descr: 'Voce ' + (i + 1), opz: i % 2 ? 'B' : 'A', qta: 1, prezzo: 100 })) : VOCI; return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ dati: { numero: '2026/0123', titoli_opzioni: ['Devitalizzazione e corona', 'Impianto'], voci: v, note_staff: ['Controllare il totale'] } }) }); }
      ultimoAI = bd; return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ dati: { intro: 'i', quote: 'q', richiesta: 'r', visto: 'v', buona: 'b', problema: 'p', obiettivo: 'o', opzioni: [{ titolo: 'Devitalizzazione e corona', punti: ['x'], tempi: '3 settimane', importo: 1200 }, { titolo: 'Impianto', punti: ['y'], tempi: '3 mesi', importo: null }], nota_opzioni: 'n', percorso_intro: 'pi', fasi: [{ titolo: 'f', testo: 't' }], faq: [{ domanda: 'd', risposta: 'r' }], messaggio_10gg: 'm', note_staff: [] } }) }); }
    if (p === '/api/link') { if (r.request().method() === 'POST') { const id = ('abcdefghijk' + (n++)).slice(-12); store[id] = { ...JSON.parse(r.request().postData()), exp: '2027-01-01' }; return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ id }) }); }
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(store[u.searchParams.get('id')]) }); }
    let f = p.startsWith('/r/') ? '/r/index.html' : p.endsWith('/') ? p + 'index.html' : p; f = ROOT + f;
    r.fulfill({ status: fs.existsSync(f) ? 200 : 404, contentType: f.endsWith('.png') ? 'image/png' : 'text/html', body: fs.existsSync(f) ? fs.readFileSync(f) : '' }); });
  const pg = await ctx.newPage(); pg.on('pageerror', e => errs.push(e.message));
  await pg.goto(`https://sito.test/${fs.readdirSync(ROOT).find(d => /^segreteria-/.test(d))}/report/`); await pg.waitForTimeout(800);
  await pg.fill('#f-codice', 'x');
  await pg.setInputFiles('#f-prev-file', S + '/preventivo-prova.pdf'); await pg.waitForTimeout(1500);
  console.log('PDF:', await pg.textContent('#stato-prev'), '| inviato:', ultimoFile.media_type, ultimoFile.data.length, 'caratteri | n. prev:', await pg.inputValue('#f-prev'));
  console.log('pagine:', await pg.locator('.page').count(), '| ALLEGATO presente:', /ALLEGATO/.test(await pg.textContent('#desk')), '| troppo piene:', await pg.locator('.page.troppo').count(), '| righe voci:', await pg.locator('.voci tbody tr').count());
  console.log('importi investimento:', await pg.locator('input[data-imp]').evaluateAll(es => es.map(e => e.value)));
  await pg.fill('#appunti', 'Appunti di prova abbastanza lunghi per la verifica della funzione AI con preventivo allegato.'); await pg.click('#b-ai'); await pg.waitForTimeout(600);
  console.log('testo del preventivo inviato all\'AI:', (ultimoAI.preventivo || '').split('\n').length, 'righe:', (ultimoAI.preventivo || '').slice(0, 90));
  console.log('dopo AI, importi:', await pg.locator('input[data-imp]').evaluateAll(es => es.map(e => e.value)), '| righe voci:', await pg.locator('.voci tbody tr').count());
  await pg.click('#b-voce'); const d = pg.locator('[data-f=descr]'); await d.last().click(); await pg.keyboard.type('Igiene professionale');
  await pg.selectOption('select[data-voce="6"]', ''); await pg.fill('input[data-voce="6"][data-f="prezzo"]', '90'); await pg.dispatchEvent('input[data-voce="6"][data-f="prezzo"]', 'change');
  console.log('con voce comune, importi:', await pg.locator('input[data-imp]').evaluateAll(es => es.map(e => e.value)));
  console.log('pagine:', await pg.locator('.page').count(), 'troppo piene:', await pg.locator('.page.troppo').count(), '| numerazione:', await pg.locator('.page .pg').allTextContents());
  await pg.locator('.page').nth(3).screenshot({ path: S + '/investimento-report.png' });
  await pg.emulateMedia({ media: 'print' }); await pg.pdf({ path: S + '/report-con-preventivo.pdf', preferCSSPageSize: true, printBackground: true }); await pg.emulateMedia({ media: 'screen' });
  await pg.fill('#f-nome', 'Marco'); await pg.click('#b-link'); await pg.waitForTimeout(2000); console.log('link:', await pg.textContent('#stato-link'));
  const link = (await pg.inputValue('#msg')).match(/https:\/\/sito\.test\/r\/\S+/)[0];
  const pv = await ctx.newPage(); await pv.setViewportSize({ width: 390, height: 850 }); pv.on('pageerror', e => errs.push(e.message)); await pv.goto(link); await pv.waitForTimeout(1500);
  console.log('paziente - investimento:', (await pv.locator('#investimento').innerText()).replace(/\s+/g, ' ').slice(0, 330));
  console.log('dimensione link cifrato:', Object.values(store)[0].ct.length, 'caratteri', '| immagini nell\'investimento:', await pv.locator('#investimento img').count(), '| righe voci:', await pv.locator('#investimento tbody tr').count());
  molte = true; await pg.setInputFiles('#f-prev-file', S + '/preventivo-prova.pdf'); await pg.waitForTimeout(1500);
  console.log('20 voci → pagine:', await pg.locator('.page').count(), '| titoli:', await pg.locator('.page h2').allTextContents(), '| troppo piene:', await pg.locator('.page.troppo').count(), '| importi:', await pg.locator('input[data-imp]').evaluateAll(es => es.map(e => e.value)));
  await pv.locator('#investimento').screenshot({ path: S + '/inv-paziente.png' });
  console.log('ERRORI:', errs.length ? errs : 'nessuno'); await b.close();
})();
