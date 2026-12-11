// Pagina personale del paziente (stesso schema della presentazione del piano di cura
// della Sabiu Clinical Suite): dai materiali della prima visita l'AI scrive i testi.
// Riservato alla segreteria: richiede il codice di accesso (REPORT_ACCESS_CODE).
// Non salva né registra i materiali ricevuti. Nessun collegamento al gestionale.
import Anthropic from "@anthropic-ai/sdk";

const MODEL = "claude-opus-5-5";
const MAX_TESTO = 40000;          // caratteri di testo in tutto
const MAX_FILE = 4200000;         // base64 in tutto (limite di Vercel: 4,5 MB per richiesta)
const MEDIA = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
const TAG = { piano: "piano di cura / preventivo", visita: "trascrizione o appunti della prima visita", rx: "immagine RX", analisi: "report di analisi della RX" };

const testo = { type: "string" };
const SCHEMA = {
  type: "object", additionalProperties: false,
  required: ["saluto", "prima_visita", "cosa_abbiamo_visto", "piano_intro", "fasi", "benefici", "faq", "prossimi_passi", "firma", "importo_totale", "note_per_il_clinico"],
  properties: {
    saluto: testo, prima_visita: testo, cosa_abbiamo_visto: testo, piano_intro: testo,
    fasi: { type: "array", items: { type: "object", additionalProperties: false, required: ["titolo", "cosa_facciamo", "perche", "durata"],
      properties: { titolo: testo, cosa_facciamo: testo, perche: testo, durata: testo } } },
    benefici: { type: "array", items: testo },
    faq: { type: "array", items: { type: "object", additionalProperties: false, required: ["domanda", "risposta"], properties: { domanda: testo, risposta: testo } } },
    prossimi_passi: testo, firma: testo,
    importo_totale: { anyOf: [{ type: "number" }, { type: "null" }] },
    note_per_il_clinico: { type: "array", items: testo }
  }
};

function system(cortesia) {
  const forma = cortesia === "tu"
    ? "Dai del TU al paziente (ti, tuo, puoi)."
    : "Dai del LEI al paziente, con maiuscole di cortesia (Le, Suo, può).";
  return `Sei l'assistente alla comunicazione {{calc.del_nome}} di {{studio.citta}}, studio odontoiatrico. Scrivi i testi della pagina personale che il paziente riceve dopo la prima visita: serve a ritrovare con calma quanto detto in studio e a capire il piano di cura.

Riceverai: il piano di cura (preventivo, esportato dal gestionale {{gestionale}} o copiato), la trascrizione o gli appunti della prima visita, eventualmente un'immagine RX e un report di analisi della RX, e indicazioni del clinico.

OBIETTIVO: il paziente deve sentirsi ascoltato, capire cosa abbiamo visto, cosa proponiamo e perché, e sapere qual è il prossimo passo. Non è una pagina pubblicitaria.

REGOLE DI CONTENUTO
1. Usa SOLO informazioni presenti nei materiali. Non inventare diagnosi, denti, sedute, tempi, materiali o prezzi. Se un dato manca, omettilo e segnalalo in note_per_il_clinico.
2. Se trascrizione e piano non coincidono (es. trattamento discusso ma non a preventivo, o viceversa), segui il piano e segnala la discrepanza in note_per_il_clinico.
3. Riprendi preoccupazioni, desideri, paure e parole del paziente emersi in visita e collega ogni fase del piano a ciò che gli sta a cuore. Puoi citare brevemente le sue parole tra virgolette quando aiutano. Riconosci le emozioni senza drammatizzarle.
4. Privacy: chiama il paziente solo con il nome indicato; mai cognome, età, indirizzo, lavoro, familiari o altri dati identificativi. Escludi dettagli imbarazzanti, informazioni su terze persone, situazione economica personale e informazioni sanitarie non dentali (altre patologie, farmaci, gravidanza…): restano fuori dalla pagina.
5. Linguaggio semplice, comprensibile a chiunque: niente sigle; se serve un termine tecnico spiegalo in parole semplici. Traduci la numerazione dei denti in parole ("il molare in basso a destra").
6. RX e report di analisi: spiega in modo semplice, onesto e rassicurante cosa si vede, senza allarmismo, e chiarisci che le immagini sono state valutate dal clinico. Non riportare reperti del report automatico che non trovano riscontro nel piano o nella trascrizione: mettili in note_per_il_clinico.
7. Deontologia: nessuna garanzia di risultato ("per sempre", "indolore", "garantito", "definitivo"), nessun confronto con altri studi, nessuna urgenza artificiale, nessuno sconto o promozione. Le conseguenze del rimandare puoi spiegarle solo se sono state dette in visita. Non nominare finanziarie, tassi o condizioni di finanziamento.
8. Non scrivere prezzi nei testi: l'importo è mostrato a parte. Estrai però il totale del preventivo in "importo_totale" (numero in euro) se presente, altrimenti null. Se il preventivo ha più alternative, usa il totale di quella consigliata dal clinico (o della prima) e segnala la scelta in note_per_il_clinico.
9. Validità del preventivo: se la citi, scrivi sempre {{preventivo.validita}} giorni.
10. ${forma} Scrivi come team dello studio in prima persona plurale ("abbiamo visto", "proponiamo").
11. Tono: caldo, umano, professionale, concreto. Frasi brevi. Nessuna emoji. Nessuna frase fatta da marketing. Nessun markdown (niente asterischi, niente elenchi puntati dentro i testi).

CAMPI
- saluto: 2-3 frasi: grazie per la fiducia e a cosa serve questa pagina.
- prima_visita: 120-220 parole in 2-3 paragrafi separati da una riga vuota: cosa ci ha raccontato, cosa gli stava a cuore, come si sentiva, cosa desidera ottenere. È la parte che crea fiducia.
- cosa_abbiamo_visto: 80-160 parole: esame clinico e RX in parole semplici.
- piano_intro: 2-3 frasi: la logica del percorso e come risponde ai suoi obiettivi. Se il preventivo ha alternative, nominale brevemente.
- fasi: da 2 a 6 fasi logiche (es. igiene e cure preliminari, chirurgia, protesi), non ogni singola voce. titolo breve; cosa_facciamo 2-4 frasi; perche 1-2 frasi che collegano la fase all'obiettivo del paziente; durata solo se presente nei materiali, altrimenti "".
- benefici: 3-5 benefici concreti per la vita quotidiana, senza promesse.
- faq: da 3 a 5, prima quelle emerse davvero in visita (dolore, tempi, costo, provvisori, estetica…), risposte di 2-4 frasi. Per il pagamento rimanda al calcolatore della rata e alla segreteria, senza cifre.
- prossimi_passi: cosa fare ora: come confermare e cosa succede al primo appuntamento.
- firma: firma del clinico e del team.
- note_per_il_clinico: punti da verificare prima dell'invio: discrepanze, dati mancanti, reperti non confermati. Non visibili al paziente.`;
}

function blocchi(body) {
  const out = [];
  let caratteri = 0, peso = 0;
  const nome = String(body.nome || "").trim().slice(0, 40);
  out.push({ type: "text", text: `Nome del paziente: ${nome}\nClinico che firma: ${String(body.clinico || "il team dello studio").slice(0, 80)}\nStudio: {{calc.nome_esteso}}` });
  for (const m of Array.isArray(body.materiali) ? body.materiali.slice(0, 6) : []) {
    const tag = TAG[m?.tag] ? m.tag : null;
    if (!tag) continue;
    if (typeof m.testo === "string" && m.testo.trim()) {
      const t = m.testo.trim(); caratteri += t.length;
      out.push({ type: "text", text: `<${tag}>\n${t}\n</${tag}>` });
    } else if (m.file) {
      const tipo = String(m.file.media_type || ""), data = String(m.file.data || "");
      if (!MEDIA.includes(tipo) || data.length < 100 || !/^[A-Za-z0-9+/=]+$/.test(data.slice(0, 2000))) throw new RichiestaErrata(`File non leggibile: ${TAG[tag]}. Usi un PDF o una foto (JPEG o PNG), oppure incolli il testo.`);
      peso += data.length;
      out.push({ type: "text", text: `${TAG[tag].toUpperCase()} (allegato qui sotto):` });
      out.push(tipo === "application/pdf"
        ? { type: "document", source: { type: "base64", media_type: tipo, data } }
        : { type: "image", source: { type: "base64", media_type: tipo, data } });
    }
  }
  if (caratteri > MAX_TESTO) throw new RichiestaErrata(`I testi superano ${MAX_TESTO} caratteri: li accorci.`);
  if (peso > MAX_FILE) throw new RichiestaErrata("I file sono troppo pesanti: per i PDF grandi incolli il testo, oppure carichi solo le pagine utili.");
  const note = String(body.note || "").trim().slice(0, 3000);
  if (note) out.push({ type: "text", text: `<indicazioni_del_clinico>\n${note}\n</indicazioni_del_clinico>` });
  out.push({ type: "text", text: "Scrivi ora i testi della pagina personale seguendo tutte le regole." });
  return { out, nome, haPiano: body.materiali?.some(m => m?.tag === "piano"), haVisita: body.materiali?.some(m => m?.tag === "visita") };
}
class RichiestaErrata extends Error {}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ errore: "Usare POST." });
  const codice = process.env.REPORT_ACCESS_CODE;
  if (!codice || !process.env.ANTHROPIC_API_KEY) return res.status(503).json({ errore: "Funzione AI non ancora configurata su Vercel (ANTHROPIC_API_KEY e REPORT_ACCESS_CODE)." });
  if (req.headers["x-codice"] !== codice) return res.status(401).json({ errore: "Codice di accesso non valido." });
  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
    const { out, nome, haPiano, haVisita } = blocchi(body);
    if (!nome) return res.status(400).json({ errore: "Manca il nome del paziente." });
    if (!haPiano || !haVisita) return res.status(400).json({ errore: "Servono il piano di cura e la trascrizione (o gli appunti) della prima visita." });
    const msg = await new Anthropic().beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "medium", format: { type: "json_schema", schema: SCHEMA } },
      system: system(body.cortesia),
      messages: [{ role: "user", content: out }]
    });
    if (msg.stop_reason === "refusal") return res.status(422).json({ errore: "Il modello non ha elaborato i materiali. Provi a riformularli o a togliere un file." });
    if (msg.stop_reason === "max_tokens") return res.status(422).json({ errore: "Risposta troppo lunga: provi con materiali più brevi." });
    const dati = JSON.parse(msg.content.filter(b => b.type === "text").map(b => b.text).join(""));
    dati.fasi = (dati.fasi || []).slice(0, 6);
    dati.faq = (dati.faq || []).slice(0, 5);
    return res.status(200).json({ dati });
  } catch (e) {
    if (e instanceof RichiestaErrata) return res.status(400).json({ errore: e.message });
    if (e instanceof Anthropic.RateLimitError) return res.status(429).json({ errore: "Troppe richieste: riprovi tra un minuto." });
    if (e instanceof Anthropic.AuthenticationError) return res.status(503).json({ errore: "Chiave API non valida: controlli ANTHROPIC_API_KEY su Vercel." });
    if (e instanceof Anthropic.APIError) return res.status(e.status === 400 ? 422 : 502).json({ errore: e.status === 400 ? "Un file non è leggibile dall'AI: provi con un altro PDF o una foto, oppure incolli il testo." : `Servizio AI non disponibile (${e.status ?? "errore"}). Riprovi.` });
    if (e instanceof SyntaxError) return res.status(502).json({ errore: "Risposta non leggibile. Riprovi." });
    return res.status(500).json({ errore: "Errore interno." });
  }
}
