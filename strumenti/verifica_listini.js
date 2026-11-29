// Decodifica dati.js e contributi.js come fa il browser e confronta ogni riga con listini.json.
// Uso: node strumenti/verifica_listini.js <cartella sito> <cartella segreteria> <listini.json>
const fs = require('fs'), vm = require('vm'); const [sito, seg, src] = process.argv.slice(2);
const ctx = { window: {}, document: { addEventListener() {} } }; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(sito + '/dati.js', 'utf8'), ctx); vm.runInContext(fs.readFileSync(`${sito}/${seg}/contributi.js`, 'utf8'), ctx);
if (!Object.keys(ctx.window.LISTINI).length) { console.log('ERRORE: codice di controllo non valido'); process.exit(1); }
const D = JSON.parse(fs.readFileSync(src, 'utf8')); let bad = 0, n = 0;
for (const k in D) for (const x of D[k]) {
  n++; const v = ctx.window.LISTINI[k][x.imp], rows = Array.isArray(v) ? v : v.r, r = rows.find(r => r[0] === x.n);
  const ok = Math.abs(r[1] - x.rata) < 1e-9 && Math.abs(r[3] - x.tan) < 1e-9 && (x.taeg === null ? r[2] === null : Math.abs(r[2] - x.taeg) < 1e-9)
    && Math.abs(r[4] - (x.contr || 0)) < 1e-9 && Math.abs(r[5] - x.liq) < 0.006 && ((v.ist || 0) === Math.round(x.ist || 0));
  if (!ok) { bad++; if (bad < 4) console.log('DIVERSA', k, x, r, v.ist); }
}
console.log(`righe ${n}, errori ${bad}`); process.exit(bad ? 1 : 0);
