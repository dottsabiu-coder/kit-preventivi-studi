// Uso: node strumenti/test/test-api.mjs <cartella del sito generato>  (serve npm install nella cartella del sito)
import { pathToFileURL } from "node:url"; import path from "node:path";
const SITO = path.resolve(process.argv[2] || "sito");
const { default: handler } = await import(pathToFileURL(SITO + "/api/report.js"));
const { default: link } = await import(pathToFileURL(SITO + "/api/link.js"));
const mkRes = () => { const r = { code: 0, body: null, h: {} }; r.setHeader = (k, v) => r.h[k] = v; r.status = c => { r.code = c; return r; }; r.json = b => { r.body = b; return r; }; return r; };
let sent = null;
const finto = { intro: "Benvenuto", quote: "«…»", richiesta: "r", visto: "v", buona: "b", problema: "p", obiettivo: "o",
  opzioni: [{ titolo: "A", punti: ["x"], tempi: "t", importo: null }, { titolo: "B", punti: ["y"], tempi: "t", importo: 1500 }],
  nota_opzioni: "n", percorso_intro: "pi", fasi: [{ titolo: "f", testo: "t" }], faq: Array.from({ length: 6 }, (_, i) => ({ domanda: "d" + i, risposta: "r" })), messaggio_10gg: "Gentile Marco…", note_staff: ["manca il tempo"] };
globalThis.fetch = async (url, init) => { sent = { url: String(url), headers: init.headers, body: JSON.parse(init.body) };
  return new Response(JSON.stringify({ id: "msg_1", type: "message", role: "assistant", model: "claude-opus-5-5", stop_reason: "end_turn", content: [{ type: "thinking", thinking: "", signature: "x" }, { type: "text", text: JSON.stringify(finto) }], usage: { input_tokens: 1, output_tokens: 1 } }), { status: 200, headers: { "content-type": "application/json" } }); };
const call = async (fn, req) => { const res = mkRes(); await fn({ headers: {}, query: {}, ...req }, res); return res; };
process.env.ANTHROPIC_API_KEY = "sk-test"; process.env.REPORT_ACCESS_CODE = "abc";
console.log("senza codice:", (await call(handler, { method: "POST", body: {} })).code);
console.log("testo corto:", (await call(handler, { method: "POST", headers: { "x-codice": "abc" }, body: { appunti: "corto" } })).body);
const ok = await call(handler, { method: "POST", headers: { "x-codice": "abc" }, body: { appunti: "Paziente Marco, 50 anni, lamenta dolore al 46. Proposte: impianto o ponte. Tempi 3 mesi.", nome: "Marco", pres: "Ivana" } });
console.log("ok:", ok.code, "faq", ok.body.dati.faq.length, "msg10", ok.body.dati.messaggio_10gg);
console.log("richiesta API:", sent.url, "anthropic-beta:", new Headers(sent.headers).get("anthropic-beta"), "versione:", new Headers(sent.headers).get("anthropic-version"));
console.log("corpo:", JSON.stringify({ model: sent.body.model, max_tokens: sent.body.max_tokens, fallbacks: sent.body.fallbacks, effort: sent.body.output_config.effort, fmt: sent.body.output_config.format.type, betas: sent.body.betas }));
console.log("user msg:", sent.body.messages[0].content.slice(0, 80).replace(/\n/g, " | "));
globalThis.fetch = async () => new Response(JSON.stringify({ type: "error", error: { type: "rate_limit_error", message: "x" } }), { status: 429, headers: { "content-type": "application/json", "x-should-retry": "false" } });
console.log("429:", (await call(handler, { method: "POST", headers: { "x-codice": "abc" }, body: { appunti: "x".repeat(60) } })).body);
console.log("link GET id non valido:", (await call(link, { method: "GET", query: { id: "../x" } })).code, "POST senza codice:", (await call(link, { method: "POST", body: {} })).code, "POST contenuto errato:", (await call(link, { method: "POST", headers: { "x-codice": "abc" }, body: { iv: 1 } })).code);
// presentazione del piano di cura (api/pagina.js)
const { default: pagina } = await import(pathToFileURL(SITO + "/api/pagina.js"));
const fintoP = { saluto: "s", prima_visita: "p", cosa_abbiamo_visto: "c", piano_intro: "i", fasi: Array.from({ length: 8 }, (_, i) => ({ titolo: "f" + i, cosa_facciamo: "x", perche: "y", durata: "" })), benefici: ["b"], faq: Array.from({ length: 7 }, (_, i) => ({ domanda: "d" + i, risposta: "r" })), prossimi_passi: "pp", firma: "f", importo_totale: 2900, note_per_il_clinico: ["n"] };
globalThis.fetch = async (url, init) => { sent = { url: String(url), headers: init.headers, body: JSON.parse(init.body) };
  return new Response(JSON.stringify({ id: "msg_2", type: "message", role: "assistant", model: "claude-opus-5-5", stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify(fintoP) }], usage: { input_tokens: 1, output_tokens: 1 } }), { status: 200, headers: { "content-type": "application/json" } }); };
console.log("pagina senza codice:", (await call(pagina, { method: "POST", body: {} })).code);
console.log("pagina senza visita:", (await call(pagina, { method: "POST", headers: { "x-codice": "abc" }, body: { nome: "Giulia", materiali: [{ tag: "piano", testo: "A 2900" }] } })).body);
console.log("pagina file errato:", (await call(pagina, { method: "POST", headers: { "x-codice": "abc" }, body: { nome: "Giulia", materiali: [{ tag: "piano", file: { media_type: "text/html", data: "x" } }, { tag: "visita", testo: "t" }] } })).body);
const okp = await call(pagina, { method: "POST", headers: { "x-codice": "abc" }, body: { nome: "Giulia", cortesia: "tu", materiali: [{ tag: "piano", testo: "A: impianto 2900" }, { tag: "visita", testo: "Mastica da un lato." }, { tag: "rx", file: { media_type: "image/jpeg", data: "A".repeat(200) } }], note: "teme il dolore" } });
console.log("pagina ok:", okp.code, "fasi", okp.body.dati.fasi.length, "faq", okp.body.dati.faq.length, "importo", okp.body.dati.importo_totale);
console.log("pagina richiesta:", JSON.stringify({ model: sent.body.model, fmt: sent.body.output_config.format.type, blocchi: sent.body.messages[0].content.map(b => b.type).join(","), tu: sent.body.system.includes("Dai del TU") }));
