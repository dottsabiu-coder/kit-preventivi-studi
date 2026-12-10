// Uso: node strumenti/test/e2e.js <cartella del sito generato> [cartella per i file di prova]
const { chromium } = require('playwright'); const fs = require('fs');
const ROOT = require('path').resolve(process.argv[2] || 'sito'), OUT = process.argv[3] || require('os').tmpdir(); const store = {}; let n = 0;
const SEG = fs.readdirSync(ROOT).find(d => /^segreteria-/.test(d));
const finto = { intro: "Grazie per la fiducia, Marco.", quote: "«Mi fa male quando mastico a destra.»", richiesta: "Vorrebbe tornare a masticare senza dolore.", visto: "La radiografia mostra una carie profonda sul primo molare in basso a destra.", buona: "Il dente si può salvare.", problema: "La carie è vicina al nervo.", obiettivo: "Salvare il dente.",
  opzioni: [{ titolo: "Devitalizzazione e corona", punti: ["Salva il dente naturale.", "Richiede tre appuntamenti."], tempi: "Circa 3 settimane.", importo: 1200 }, { titolo: "Estrazione e impianto", punti: ["Soluzione definitiva se il dente non regge."], tempi: "3-4 mesi.", importo: null }],
  nota_opzioni: "La scelta è Sua.", percorso_intro: "Con la prima opzione:", fasi: [{ titolo: "Devitalizzazione", testo: "In anestesia locale." }, { titolo: "Ricostruzione", testo: "Prepariamo il dente." }, { titolo: "Corona", testo: "Corona su misura." }],
  faq: Array.from({ length: 5 }, (_, i) => ({ domanda: "Domanda " + (i + 1) + "?", risposta: "Risposta " + (i + 1) + "." })), messaggio_10gg: "Gentile Marco, sono la segreteria dello studio. Come va il dente? Se vuole rivediamo insieme la rata.", note_staff: ["Confermare l'importo dell'opzione B"] };
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true }); const errs = [];
  await ctx.route('https://sito.test/**', async r => {
    const u = new URL(r.request().url()); const p = u.pathname;
    if (p === '/api/report') { const h = r.request().headers(); if (h['x-codice'] !== 'abc') return r.fulfill({ status: 401, contentType: 'application/json', body: '{"errore":"Codice di accesso non valido."}' }); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ dati: finto }) }); }
    if (p === '/api/link') { if (r.request().method() === 'POST') { const id = ('abcdefghijk' + (n++)).slice(-12); store[id] = { ...JSON.parse(r.request().postData()), exp: '2027-01-01' }; return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ id }) }); }
      const d = store[u.searchParams.get('id')]; return r.fulfill({ status: d ? 200 : 404, contentType: 'application/json', body: JSON.stringify(d || {}) }); }
    let f = p.startsWith('/r/') ? '/r/index.html' : p.endsWith('/') ? p + 'index.html' : p;
    f = ROOT + f; if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ status: 200, contentType: f.endsWith('.png') ? 'image/png' : f.endsWith('.js') ? 'text/javascript' : 'text/html', body: fs.readFileSync(f) });
  });
  // senza rete verso cdnjs: QRLIB=<percorso di qrcode.js> serve la libreria dei QR in locale
  if (process.env.QRLIB) await ctx.route('https://cdnjs.cloudflare.com/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: fs.readFileSync(process.env.QRLIB) }));
  const pg = await ctx.newPage(); pg.on('pageerror', e => errs.push('report: ' + e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push('report: ' + m.text()); });
  await pg.goto(`https://sito.test/${SEG}/report/`); await pg.waitForTimeout(800);
  console.log('esempio: pagine', await pg.locator('.page').count(), 'troppo piene', await pg.locator('.page.troppo').count());
  await pg.fill('#f-nome', 'Marco'); await pg.fill('#appunti', 'Paziente con dolore al 46 da due settimane, carie profonda in rx. Proposte: endo + corona 1200 euro oppure estrazione e impianto.');
  await pg.fill('#f-codice', 'sbagliato'); await pg.click('#b-ai'); await pg.waitForTimeout(300); console.log('codice errato ->', await pg.textContent('#stato-ai'));
  await pg.fill('#f-codice', 'abc'); await pg.click('#b-ai'); await pg.waitForTimeout(500);
  console.log('AI ->', await pg.textContent('#stato-ai'), '| note staff:', (await pg.textContent('#note-staff')).slice(0, 80));
  console.log('pagine', await pg.locator('.page').count(), 'faq', await pg.locator('.faq').count(), 'righe prezzo', await pg.locator('tbody tr').count(), 'troppo piene', await pg.locator('.page.troppo').count());
  const tit = pg.locator('[data-k="opzioni.1.titolo"]'); await tit.click(); await pg.keyboard.press('End'); await pg.keyboard.type(' (alternativa)');
  console.log('titolo nel prezzo aggiornato:', await pg.textContent('[data-tit="1"]'));
  if (process.env.FOTO) { await pg.setInputFiles('#f-rx', process.env.FOTO + '/rx-test.jpg'); await pg.setInputFiles('#f-scan', process.env.FOTO + '/foto-test.jpg'); await pg.waitForTimeout(1000); }
  await pg.fill('#f-r3d', 'https://progetto3d.test/caso-prova');
  await pg.click('#b-link'); await pg.waitForTimeout(1500);
  console.log('link ->', await pg.textContent('#stato-link'));
  const msg = await pg.inputValue('#msg'); console.log('--- messaggio ---\n' + msg + '\n---');
  console.log('--- 10 giorni (' + await pg.textContent('#quando10') + ') ---\n' + await pg.inputValue('#msg10') + '\n---');
  console.log('QR nel report (calcolatore, pagina, 3D):', await pg.locator('.qr svg').count(), '| 3D nel messaggio:', msg.includes('https://progetto3d.test/caso-prova'), '| wa:', (await pg.getAttribute('#b-wa', 'href')).slice(0, 40));
  await pg.fill('#f-cell', '333 1234567'); console.log('wa con numero:', (await pg.getAttribute('#b-wa10', 'href')).slice(0, 32));
  const [dl] = await Promise.all([pg.waitForEvent('download'), pg.click('#b-ics')]); const ics = fs.readFileSync(await dl.path(), 'utf8');
  console.log('ics:', dl.suggestedFilename(), (ics.match(/SUMMARY:.*/g) || []).join(' | '));
  await pg.emulateMedia({ media: 'print' }); await pg.pdf({ path: OUT + '/esempio-report-ai.pdf', preferCSSPageSize: true, printBackground: true }); await pg.emulateMedia({ media: 'screen' });
  const link = msg.match(/https:\/\/sito\.test\/r\/\S+/)[0];
  const pv = await ctx.newPage(); await pv.setViewportSize({ width: 390, height: 850 }); pv.on('pageerror', e => errs.push('paziente: ' + e.message));
  await pv.goto(link); await pv.waitForTimeout(800);
  console.log('pagina paziente:', (await pv.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 300));
  console.log('immagini nella pagina paziente:', await pv.locator('figure img').count(), '| peso dati cifrati KB:', Math.round(Object.values(store).pop().ct.length / 1024));
  await pv.click('figure img'); console.log('ingrandimento aperto:', await pv.locator('.lb.on').count()); await pv.click('.lb');
  console.log('progetto 3D:', await pv.locator('#progetto3d').count(), await pv.getAttribute('#progetto3d a', 'href'));
  console.log('rata link:', await pv.getAttribute('.bar .btn.pri', 'href'), '| scrollWidth', await pv.evaluate(() => document.documentElement.scrollWidth));
  await pv.screenshot({ path: OUT + '/link-paziente-390.png', fullPage: true });
  const pk = await ctx.newPage(); await pk.goto(link.replace(/#.*/, '#AAAAAAAAAAAAAAAAAAAAAA')); await pk.waitForTimeout(500); console.log('chiave errata (pagina nuova):', await pk.locator('h1').innerText()); await pv.waitForTimeout(500); console.log('chiave errata:', (await pv.locator('h1').innerText()));
  await pv.goto('https://sito.test/r/zzzzzzzzzzzz#x'); await pv.waitForTimeout(500); console.log('id inesistente:', (await pv.locator('h1').innerText()));
  await pv.goto('https://sito.test/?importo=1200'); await pv.waitForTimeout(800); console.log('landing importo:', await pv.inputValue('#importo'), (await pv.textContent('#results')).replace(/\s+/g, ' ').slice(0, 80));
  console.log('ERRORI:', errs.length ? errs : 'nessuno'); await b.close();
})();
