// Uso: node strumenti/test/calcolatore-spento.js <cartella del sito generato> [cartella per gli screenshot]
// Per uno studio con "finanza": {"calcolatore": false} (es. finché mancano le tabelle vere dell'istituto).
// Controlla che il calcolatore non si veda da nessuna parte: landing e calcolatore della segreteria mostrano solo
// l'avviso; report, messaggi, pagina /r/, presentazione e pagina /p/ non hanno link né QR della rata.
// Con il calcolatore acceso il test si ferma subito: per quegli studi valgono regole.js ed e2e.js.
// Senza rete verso cdnjs: QRLIB=<percorso di qrcode.js di qrcode-generator 1.4.4>. Paziente inventato.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(process.argv[2] || 'sito'), OUT = process.argv[3] || require('os').tmpdir(); const store = {}; let n = 0;
const SEG = fs.readdirSync(ROOT).find(d => /^segreteria-/.test(d));
if (!/const RATE = false/.test(fs.readFileSync(path.join(ROOT, SEG, 'presentazione/index.html'), 'utf8'))) { console.log('Calcolatore acceso in questo sito: test non applicabile.'); process.exit(0); }
fs.mkdirSync(OUT, { recursive: true });
const finto = { saluto: "Grazie per la fiducia.", prima_visita: "Vorrebbe tornare a masticare da entrambi i lati.", cosa_abbiamo_visto: "Manca il 36.", piano_intro: "Il percorso parte da gengive sane.",
  fasi: [{ titolo: "Igiene", cosa_facciamo: "Puliamo a fondo.", perche: "Gengive sane guariscono meglio.", durata: "" }], benefici: ["Masticare bene"], faq: [{ domanda: "Fa male?", risposta: "Si lavora in anestesia locale." }],
  prossimi_passi: "Ci chiami.", firma: "Il team", importo_totale: 2900, note_per_il_clinico: [] };
const errori = [], ok = (cond, cosa) => { if (!cond) errori.push(cosa); console.log((cond ? 'ok   ' : 'NO   ') + cosa); };
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); const errs = [];
  await ctx.route('https://sito.test/**', async r => {
    const u = new URL(r.request().url()); const p = u.pathname, h = r.request().headers();
    if (p === '/api/pagina') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ dati: finto }) });
    if (p === '/api/link') { if (r.request().method() === 'POST') { if (h['x-codice'] !== 'abc') return r.fulfill({ status: 401, contentType: 'application/json', body: '{}' });
        const id = ('abcdefghijk' + (n++)).slice(-12); store[id] = { ...JSON.parse(r.request().postData()), exp: '2027-01-01T00:00:00.000Z' }; return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ id, exp: store[id].exp }) }); }
      const d = store[u.searchParams.get('id')]; return r.fulfill({ status: d ? 200 : 404, contentType: 'application/json', body: JSON.stringify(d || {}) }); }
    let f = /^\/[pr]\/[^/]*$/.test(p) ? p.slice(0, 3) + 'index.html' : p.endsWith('/') ? p + 'index.html' : p;
    f = ROOT + f; if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ status: 200, contentType: f.endsWith('.png') ? 'image/png' : f.endsWith('.js') ? 'text/javascript' : 'text/html', body: fs.readFileSync(f) });
  });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.fulfill({ status: 200, body: '' }));
  if (process.env.QRLIB) await ctx.route('https://cdnjs.cloudflare.com/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: fs.readFileSync(process.env.QRLIB) }));
  const pagina = async (w = 1280) => { const pg = await ctx.newPage(); await pg.setViewportSize({ width: w, height: 844 }); pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); return pg; };

  // 1. landing per i pazienti (anche con ?importo=)
  const l = await pagina(390); await l.goto('https://sito.test/?importo=2900');
  ok(await l.isVisible('.spento-msg') && !(await l.isVisible('header.hero')) && !(await l.isVisible('main')), 'landing: solo l\'avviso, calcolatore nascosto');
  console.log('     ', (await l.textContent('.spento-msg p')).trim().slice(0, 140), '| tel:', await l.getAttribute('.spento-msg a', 'href'));
  await l.screenshot({ path: OUT + '/spento-landing-390.png', fullPage: true });
  // 2. calcolatore della segreteria
  const s = await pagina(); await s.goto(`https://sito.test/${SEG}/`);
  ok(await s.isVisible('.spento-msg') && !(await s.isVisible('.wrap')), 'segreteria: solo l\'avviso');
  ok(await s.locator('.spento-msg a[href="report/"]').count() === 1 && await s.locator('.spento-msg a[href="presentazione/"]').count() === 1, 'segreteria: link a report e presentazione');
  // 3. report del preventivo: nessun QR né testo del calcolatore, messaggi senza link alla rata
  const rp = await pagina(); await rp.goto(`https://sito.test/${SEG}/report/`); await rp.waitForTimeout(500);
  const pay = (await rp.textContent('.pay')).replace(/\s+/g, ' ');
  ok(/Modalità di pagamento/.test(pay) && !/Calcolatore della rata|Preferisce pagare a rate/.test(pay), 'report stampato: «Modalità di pagamento», nessun QR del calcolatore');
  const rUrl = await rp.evaluate(() => calcUrl()); ok(rUrl === '', 'report: nessun indirizzo del calcolatore');
  const testoFaq = await rp.evaluate(() => JSON.stringify(S.faq || [])); ok(!/calcolatore/i.test(testoFaq), 'report: FAQ di esempio senza calcolatore');
  await rp.screenshot({ path: OUT + '/spento-report.png', fullPage: true });
  // 4. pagina /r/ con un report cifrato come lo crea la segreteria (calc vuoto)
  const cifra = obj => rp.evaluate(async o => {
    const b64u = u => btoa(String.fromCharCode(...new Uint8Array(u))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const key = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const k = await crypto.subtle.importKey('raw', key, 'AES-GCM', false, ['encrypt']);
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(JSON.stringify(o)));
    return { key: b64u(key), iv: b64u(iv), ct: b64u(ct) };
  }, obj);
  const rep = await rp.evaluate(() => ({ v: 1, ...S, data: new Date().toISOString(), scadenza: new Date(Date.now() + 30 * 864e5).toISOString(), richiamo: new Date().toISOString(), calc: calcUrl() }));
  const c = await cifra(rep); store.rrrrrrrrrrrr = { iv: c.iv, ct: c.ct };
  const rr = await pagina(390); await rr.goto('https://sito.test/r/rrrrrrrrrrrr#' + c.key); await rr.waitForSelector('#investimento');
  const inv = (await rr.textContent('#investimento')).replace(/\s+/g, ' ');
  ok(/Modalità di pagamento/.test(inv) && !/Preferisce pagare a rate|Calcoli la Sua rata/.test(inv), 'pagina /r/: nessun invito alla rata');
  ok(!/rata/i.test(await rr.textContent('.bar')), 'pagina /r/: barra senza pulsante della rata');
  await rr.screenshot({ path: OUT + '/spento-r-390.png', fullPage: true });
  // 5. presentazione: nessun campo del calcolatore, pagina /p/ senza rata
  const pg = await pagina(); await pg.goto(`https://sito.test/${SEG}/presentazione/`);
  await pg.click('#b-imp'); ok(!(await pg.isVisible('#s-calc')), 'presentazione: impostazioni senza link del calcolatore');
  await pg.fill('#s-codice', 'abc'); await pg.click('#s-salva');
  await pg.click('#b-nuova'); await pg.fill('#f-nome', 'Giulia');
  ok(!(await pg.locator('text=Link calcolatore rata').count()), 'presentazione: editor senza campo del calcolatore');
  const aree = pg.locator('textarea[placeholder="…oppure incolli qui il testo"]');
  await aree.nth(0).fill('Preventivo: impianto con corona 2.900 €'); await aree.nth(1).fill('Prima visita: manca il 36.');
  await pg.click('#b-genera'); await pg.waitForSelector('#revisione'); await pg.check('#f-consenso'); await pg.click('#b-pub'); await pg.waitForSelector('#linkbox');
  const msg = await pg.evaluate(() => document.querySelector('a[href^="https://wa.me/"]').href); ok(!/importo|rata/i.test(decodeURIComponent(msg)), 'presentazione: messaggio WhatsApp senza rata');
  const pp = await pagina(390); await pp.goto(await pg.textContent('.linkbox')); await pp.waitForSelector('#rata');
  const sez = (await pp.textContent('#rata')).replace(/\s+/g, ' ');
  ok(/2\.900/.test(sez) && !/rata/i.test(sez) && await pp.locator('#rata a.btn').count() === 0, 'pagina /p/: «Investimento» con il totale, nessun pulsante della rata');
  await pp.screenshot({ path: OUT + '/spento-p-390.png', fullPage: true });
  ok(!errs.length, 'nessun errore nella console' + (errs.length ? ': ' + errs.join(' | ') : ''));
  console.log(errori.length ? `ERRORI: ${errori.length}` : 'ERRORI: nessuno');
  await b.close(); process.exit(errori.length ? 1 : 0);
})();
