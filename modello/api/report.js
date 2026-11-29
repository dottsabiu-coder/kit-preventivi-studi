// Rielabora gli appunti della prima visita nei testi del report per il paziente.
// Riservato alla segreteria: richiede il codice di accesso (REPORT_ACCESS_CODE).
// Non salva né registra il testo ricevuto.
import Anthropic from "@anthropic-ai/sdk";

const MODEL = "claude-opus-5-5";
const MAX_INPUT = 20000; // caratteri

const testo = { type: "string" };
const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["intro", "quote", "richiesta", "visto", "buona", "problema", "obiettivo", "opzioni", "nota_opzioni", "percorso_intro", "fasi", "faq", "messaggio_10gg", "note_staff"],
  properties: {
    intro: testo,
    quote: testo,
    richiesta: testo,
    visto: testo,
    buona: testo,
    problema: testo,
    obiettivo: testo,
    opzioni: {
      type: "array",
      items: {
        type: "object", additionalProperties: false,
        required: ["titolo", "punti", "tempi", "importo"],
        properties: { titolo: testo, punti: { type: "array", items: testo }, tempi: testo, importo: { anyOf: [{ type: "number" }, { type: "null" }] } }
      }
    },
    nota_opzioni: testo,
    percorso_intro: testo,
    fasi: {
      type: "array",
      items: { type: "object", additionalProperties: false, required: ["titolo", "testo"], properties: { titolo: testo, testo: testo } }
    },
    faq: {
      type: "array",
      items: { type: "object", additionalProperties: false, required: ["domanda", "risposta"], properties: { domanda: testo, risposta: testo } }
    },
    messaggio_10gg: testo,
    note_staff: { type: "array", items: testo }
  }
};

const SYSTEM = `Sei l'assistente della segreteria dello {{calc.nome_esteso}} di {{studio.citta}}.
Ricevi gli appunti della prima visita (note del clinico, trascrizione o riassunto) e scrivi i testi del report che il paziente riceve con il preventivo.

Regole di contenuto:
- Usa solo i fatti presenti negli appunti. Non inventare diagnosi, denti, esami, tempi o prezzi.
- Se un'informazione manca, lascia il campo vuoto ("") e scrivi in note_staff cosa va completato.
- Gli importi: compila "importo" solo se negli appunti o nel preventivo economico c'è la cifra di quella opzione; altrimenti null. Se c'è il preventivo economico, opzioni e trattamenti devono corrispondere a quelli del preventivo.
- Nessuna promessa di risultato o di durata garantita. Niente confronti con altri studi.
- Non nominare finanziarie, tassi o condizioni di finanziamento.

Regole di stile:
- Italiano semplice, caldo e professionale. Forma di cortesia "Lei", con le maiuscole di cortesia (Le, La, Sua).
- Frasi brevi. Spiega i termini tecnici con parole comuni (per esempio "il primo molare in basso a sinistra").
- Niente elenchi puntati dentro i testi, salvo il campo "punti".

Campi:
- intro: 1-2 frasi di benvenuto rivolte al paziente. Non iniziare con un saluto né con il nome: il report si apre già con «Gentile» e il nome.
- quote: quello che il paziente ha raccontato, in prima persona e tra virgolette basse « », fedele alle sue parole.
- richiesta: 1 frase su cosa desidera il paziente.
- visto: cosa abbiamo visto con l'esame, la radiografia e la scansione, in 2-4 frasi.
- buona, problema, obiettivo: una frase ciascuno.
- opzioni: almeno 2 opzioni, se gli appunti le contengono (massimo 3). Per ciascuna: titolo breve, 2-3 punti (cosa comporta, vantaggi e limiti), tempi indicativi.
- nota_opzioni: 1 frase che ricorda al paziente che la scelta è sua e che può fare domande.
- percorso_intro e fasi: il percorso dell'opzione consigliata dal clinico (o della prima), da 3 a 6 fasi con titolo e 1-2 frasi.
- faq: esattamente 5 domande che questo paziente probabilmente farà su questo piano (dolore, tempi, cura a casa, durata del risultato, alternative, pagamento). Risposte di 2-3 frasi. Per il pagamento rimanda al calcolatore della rata e alla segreteria, senza cifre.
- messaggio_10gg: messaggio WhatsApp di 3-5 frasi che chi ha presentato il preventivo invia 10 giorni dopo, se il paziente non ha ancora deciso. Tono gentile e mai insistente. Riprendi un desiderio o una preoccupazione che il paziente ha espresso. Ricorda che può calcolare la rata e fare domande. Inizia con «Gentile» e il nome, firma con il nome di chi presenta (lo ricevi nel messaggio). Niente link, niente cifre e niente date: li aggiunge il sistema.
- note_staff: punti da verificare prima di consegnare il report. Non sono visibili al paziente.`;

// Modo "voci": legge il preventivo (PDF o foto) e ne estrae le voci. Il file non viene salvato.
const VOCI_SCHEMA = {
  type: "object", additionalProperties: false,
  required: ["numero", "titoli_opzioni", "voci", "note_staff"],
  properties: {
    numero: testo,
    titoli_opzioni: { type: "array", items: testo },
    voci: {
      type: "array",
      items: {
        type: "object", additionalProperties: false,
        required: ["descr", "opz", "qta", "prezzo"],
        properties: { descr: testo, opz: testo, qta: { type: "number" }, prezzo: { anyOf: [{ type: "number" }, { type: "null" }] } }
      }
    },
    note_staff: { type: "array", items: testo }
  }
};
const VOCI_SYSTEM = `Sei l'assistente della segreteria dello {{calc.nome_esteso}} di {{studio.citta}}.
Ricevi un preventivo odontoiatrico (PDF esportato dal gestionale {{gestionale}} o foto) e ne estrai le voci per il prospetto dell'investimento.

Regole:
- Trascrivi ogni riga con una prestazione e il suo importo. Non inventare voci, quantità o prezzi; non ricalcolare.
- descr: la prestazione in italiano chiaro, con l'elemento dentale se indicato (per esempio "Corona in zirconia · 3.6"). Togli codici interni del gestionale.
- qta: la quantità indicata, altrimenti 1. prezzo: il prezzo unitario in euro, come numero (1.250,00 → 1250). Se il preventivo indica solo il totale della riga, usa qta 1 e quel totale. Sconti come prezzo negativo. Se il prezzo non è leggibile: null.
- opz: se il preventivo presenta più alternative (piani, opzioni, soluzioni), assegna "A" alla prima, "B" alla seconda, "C" alla terza. Le voci che valgono per tutte le alternative (visita, igiene, esami) hanno "". Se c'è un solo piano, tutte le voci hanno "A".
- titoli_opzioni: il titolo breve di ogni alternativa, nell'ordine A, B, C (per esempio "Impianto e corona"). Vuoto se il preventivo non li indica.
- numero: il numero del preventivo, se c'è; altrimenti "".
- Non riportare dati del paziente (cognome, codice fiscale, indirizzo, telefono).
- note_staff: cosa non era leggibile o va controllato (righe dubbie, totale del preventivo diverso dalla somma delle voci). Non visibili al paziente.`;
const MEDIA = ["application/pdf", "image/jpeg", "image/png", "image/webp"];

async function estraiVoci(client, file, res) {
  const tipo = String(file?.media_type || ""), data = String(file?.data || "");
  if (!MEDIA.includes(tipo)) return res.status(400).json({ errore: "Formato non supportato: usi un PDF o una foto (JPEG o PNG)." });
  if (data.length < 100 || !/^[A-Za-z0-9+/=]+$/.test(data.slice(0, 2000))) return res.status(400).json({ errore: "File non leggibile." });
  if (data.length > 4000000) return res.status(413).json({ errore: "Il file è troppo pesante (oltre 3 MB)." });
  const blocco = tipo === "application/pdf"
    ? { type: "document", source: { type: "base64", media_type: tipo, data } }
    : { type: "image", source: { type: "base64", media_type: tipo, data } };
  const msg = await client.beta.messages.create({
    model: MODEL,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low", format: { type: "json_schema", schema: VOCI_SCHEMA } },
    system: VOCI_SYSTEM,
    messages: [{ role: "user", content: [blocco, { type: "text", text: "Estrai le voci di questo preventivo." }] }]
  });
  if (msg.stop_reason === "refusal") return res.status(422).json({ errore: "Il file non è stato elaborato. Provi con un PDF o una foto più nitida." });
  if (msg.stop_reason === "max_tokens") return res.status(422).json({ errore: "Preventivo troppo lungo: lo divida in due file." });
  const dati = JSON.parse(msg.content.filter(b => b.type === "text").map(b => b.text).join(""));
  dati.voci = (dati.voci || []).slice(0, 80);
  return res.status(200).json({ dati });
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ errore: "Usare POST." });
  const codice = process.env.REPORT_ACCESS_CODE;
  if (!codice || !process.env.ANTHROPIC_API_KEY) return res.status(503).json({ errore: "Funzione AI non ancora configurata su Vercel (ANTHROPIC_API_KEY e REPORT_ACCESS_CODE)." });
  if (req.headers["x-codice"] !== codice) return res.status(401).json({ errore: "Codice di accesso non valido." });

  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
  if (body.modo === "voci") {
    try { return await estraiVoci(new Anthropic(), body.file, res); }
    catch (e) { return errore(e, res, true); }
  }
  const appunti = String(body.appunti || "").trim();
  if (appunti.length < 40) return res.status(400).json({ errore: "Il testo della prima visita è troppo corto." });
  if (appunti.length > MAX_INPUT) return res.status(400).json({ errore: `Il testo supera ${MAX_INPUT} caratteri: lo accorci o lo divida.` });
  const nome = String(body.nome || "").slice(0, 40);
  const preventivo = String(body.preventivo || "").trim().slice(0, 8000);

  const client = new Anthropic();
  try {
    const msg = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "medium", format: { type: "json_schema", schema: SCHEMA } },
      system: SYSTEM,
      messages: [{ role: "user", content: `Nome del paziente: ${nome || "(non indicato)"}\nPresenta il preventivo: ${String(body.pres || "la segreteria").slice(0, 40)}\n\nAppunti della prima visita:\n<appunti>\n${appunti}\n</appunti>${preventivo ? `\n\nPreventivo economico (costi e trattamenti proposti):\n<preventivo>\n${preventivo}\n</preventivo>` : ""}` }]
    });
    if (msg.stop_reason === "refusal") return res.status(422).json({ errore: "Il modello non ha elaborato il testo. Provi a riformulare gli appunti." });
    if (msg.stop_reason === "max_tokens") return res.status(422).json({ errore: "Risposta troppo lunga: provi con appunti più brevi." });
    const txt = msg.content.filter(b => b.type === "text").map(b => b.text).join("");
    const dati = JSON.parse(txt);
    dati.faq = (dati.faq || []).slice(0, 5);
    return res.status(200).json({ dati });
  } catch (e) { return errore(e, res); }
}

function errore(e, res, file = false) {
  if (e instanceof Anthropic.RateLimitError) return res.status(429).json({ errore: "Troppe richieste: riprovi tra un minuto." });
  if (e instanceof Anthropic.AuthenticationError) return res.status(503).json({ errore: "Chiave API non valida: controlli ANTHROPIC_API_KEY su Vercel." });
  if (e instanceof Anthropic.APIError) return res.status(file && e.status === 400 ? 422 : 502).json({ errore: file && e.status === 400 ? "Il file non è leggibile dall'AI: provi con un altro PDF o una foto." : `Servizio AI non disponibile (${e.status ?? "errore"}). Riprovi.` });
  if (e instanceof SyntaxError) return res.status(502).json({ errore: "Risposta non leggibile. Riprovi." });
  return res.status(500).json({ errore: "Errore interno." });
}
