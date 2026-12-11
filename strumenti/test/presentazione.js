// Uso: node strumenti/test/presentazione.js <cartella del sito generato> [cartella per gli screenshot]
// Prova la presentazione del piano di cura: segreteria (materiali → AI simulata → revisione → link cifrato)
// e pagina del paziente /p/<id>#<chiave> (anche a 390 px). Paziente inventato.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(process.argv[2] || 'sito'), OUT = process.argv[3] || require('os').tmpdir(); const store = {}; let n = 0, inviato = null;
const SEG = fs.readdirSync(ROOT).find(d => /^segreteria-/.test(d));
const finto = { saluto: "Grazie per la fiducia che ci ha dato.", prima_visita: "Ci ha raccontato che da tempo mastica da un solo lato.\n\nVorrebbe tornare a sorridere senza pensarci.",
  cosa_abbiamo_visto: "Manca il primo molare in basso a sinistra e l'osso è sufficiente.", piano_intro: "Il percorso parte da gengive sane.",
  fasi: [{ titolo: "Igiene", cosa_facciamo: "Puliamo a fondo.", perche: "Gengive sane guariscono meglio.", durata: "45 minuti" }, { titolo: "Impianto", cosa_facciamo: "In anestesia locale.", perche: "Sostituisce solo il dente mancante.", durata: "" }],
  benefici: ["Masticare da entrambi i lati", "Denti vicini intatti"], faq: [{ domanda: "Fa male?", risposta: "Si lavora in anestesia locale." }],
  prossimi_passi: "Ci chiami per fissare il primo appuntamento.", firma: "Il team dello studio", importo_totale: 2900, note_per_il_clinico: ["Confermare il totale dell'opzione A"] };
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); const errs = [];
  await ctx.route('https://sito.test/**', async r => {
    const u = new URL(r.request().url()); const p = u.pathname, h = r.request().headers();
    if (p === '/api/pagina') { if (h['x-codice'] !== 'abc') return r.fulfill({ status: 401, contentType: 'application/json', body: '{"errore":"Codice di accesso non valido."}' });
      inviato = JSON.parse(r.request().postData()); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ dati: finto }) }); }
    if (p === '/api/link') { if (r.request().method() === 'POST') { if (h['x-codice'] !== 'abc') return r.fulfill({ status: 401, contentType: 'application/json', body: '{"errore":"Codice di accesso non valido."}' });
        const id = ('abcdefghijk' + (n++)).slice(-12); store[id] = { ...JSON.parse(r.request().postData()), exp: '2027-01-01T00:00:00.000Z' }; return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ id, exp: store[id].exp }) }); }
      const d = store[u.searchParams.get('id')]; return r.fulfill({ status: d ? 200 : 404, contentType: 'application/json', body: JSON.stringify(d || {}) }); }
    let f = /^\/p\/[^/]*$/.test(p) ? '/p/index.html' : p.endsWith('/') ? p + 'index.html' : p;
    f = ROOT + f; if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ status: 200, contentType: f.endsWith('.png') ? 'image/png' : f.endsWith('.js') ? 'text/javascript' : 'text/html', body: fs.readFileSync(f) });
  });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.fulfill({ status: 200, body: '' }));
  const pg = await ctx.newPage(); pg.on('pageerror', e => errs.push('segreteria: ' + e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push('segreteria: ' + m.text()); });
  await pg.goto(`https://sito.test/${SEG}/presentazione/`);
  console.log('avviso codice:', await pg.locator('.warn').count());
  // impostazioni: codice e WhatsApp
  await pg.click('#b-imp'); await pg.fill('#s-codice', 'abc'); await pg.fill('#s-whatsapp', '333 0000000'); await pg.click('#s-salva');
  await pg.click('#b-nuova'); await pg.fill('#f-nome', 'Giulia Rossi'); console.log('avviso cognome visibile:', await pg.isVisible('#w-nome')); await pg.fill('#f-nome', 'Giulia');
  await pg.click('#b-genera'); console.log('senza materiali ->', await pg.textContent('.err'));
  const aree = pg.locator('textarea[placeholder="…oppure incolli qui il testo"]');
  await aree.nth(0).fill('Preventivo 2026/0001\nA: Impianto 3.6 con corona 2.900 €\nB: Ponte 35-37 2.400 €');
  await aree.nth(1).fill('Prima visita. La paziente racconta che mastica solo a destra da due anni. Ha paura dei costi. Manca il 36, osso sufficiente.');
  // RX: immagine creata al volo
  const png = await pg.evaluate(() => { const c = document.createElement('canvas'); c.width = 800; c.height = 400; const x = c.getContext('2d'); x.fillStyle = '#223'; x.fillRect(0, 0, 800, 400); x.fillStyle = '#ddd'; x.fillRect(100, 150, 600, 100); return c.toDataURL('image/png').split(',')[1]; });
  await pg.locator('input[type=file][accept="image/*"]').setInputFiles({ name: 'rx.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') }); await pg.waitForTimeout(400);
  await pg.click('#b-genera'); await pg.waitForSelector('#revisione');
  console.log('AI ->', await pg.textContent('.ok'), '| materiali inviati:', inviato.materiali.map(m => m.tag + (m.file ? ':' + m.file.media_type : ':testo')).join(', '), '| nome:', inviato.nome);
  console.log('note per il clinico:', await pg.locator('.notes li').count(), '| fasi:', await pg.locator('.fase').count(), '| importo:', await pg.inputValue('#f-importo'));
  await pg.screenshot({ path: OUT + '/presentazione-segreteria.png', fullPage: true });
  console.log('pubblica senza consenso disabilitato:', await pg.isDisabled('#b-pub'));
  await pg.check('#f-consenso'); await pg.click('#b-pub'); await pg.waitForSelector('#linkbox');
  const link = await pg.textContent('.linkbox'); console.log('link ->', link.replace(/#.*/, '#…'));
  console.log('cifrato sul server (nessun nome in chiaro):', !JSON.stringify(Object.values(store)).includes('Giulia'));
  // elenco
  await pg.click('text=← Tutte le presentazioni'); console.log('elenco:', (await pg.textContent('.list')).replace(/\s+/g, ' ').slice(0, 120));
  // pagina del paziente
  const pp = await ctx.newPage(); pp.on('pageerror', e => errs.push('paziente: ' + e.message)); pp.on('console', m => { if (m.type() === 'error') errs.push('paziente: ' + m.text()); });
  await pp.setViewportSize({ width: 390, height: 844 }); await pp.goto(link.replace('https://sito.test', 'https://sito.test')); await pp.waitForSelector('.top');
  console.log('paziente:', await pp.textContent('h1'), '| sezioni:', await pp.locator('section').count(), '| RX:', await pp.locator('.rx img').count(), '| prezzo:', (await pp.textContent('.price')).slice(0, 9));
  console.log('rata ->', await pp.getAttribute('#rata a.btn', 'href'), '| barra:', (await pp.textContent('.bar')).replace(/\s+/g, ' ').trim(), '| larghezza', await pp.evaluate(() => document.documentElement.scrollWidth));
  await pp.screenshot({ path: OUT + '/presentazione-paziente-390.png', fullPage: true });
  console.log('errori:', errs.length ? errs : 'nessuno');
  await pp.goto('https://sito.test/p/zzzzzzzzzzzz#abc'); await pp.waitForTimeout(300); console.log('link inesistente ->', await pp.textContent('h1'));
  await b.close();
})();
