# Architettura tecnica

## Componenti (cartella `sito/` generata)

| Percorso | Pubblico | Cosa fa |
|---|---|---|
| `/` (`index.html`) | Pazienti | Landing con il calcolatore. Accetta `?importo=1200` (dal QR e dal link). Domanda sulla carta, regole carta × soglia, righe USURA escluse, esempi rappresentativi, FAQ. |
| `/dati.js` | Pazienti | Listini compressi (rate, TAN, TAEG, spese di istruttoria) con codice di controllo: se il file è alterato il calcolatore si spegne con un messaggio. |
| `/segreteria-xxxxxxxx/` | Staff | Calcolatore interno con contributo dello studio e netto erogato, menu prodotti, sconto. |
| `/segreteria-xxxxxxxx/contributi.js` | Staff | Contributi dello studio, caricati solo dalla segreteria. |
| `/segreteria-xxxxxxxx/report/` | Staff | Generatore del report A4: appunti → AI, preventivo → voci, immagini, QR, link WhatsApp, messaggio dei 10 giorni, promemoria .ics. |
| `/segreteria-xxxxxxxx/report/flusso.html` | Staff | Flusso dopo la prima visita, A4 orizzontale da stampare. |
| `/segreteria-xxxxxxxx/presentazione/` | Staff | Presentazione del piano di cura (stesso schema della Sabiu Clinical Suite, senza gestionale collegato): materiali della prima visita (preventivo PDF/foto/testo, trascrizione o appunti, RX, report di analisi) → AI → revisione → link `/p/`. Elenco, bozze e impostazioni restano nel browser della segreteria; i materiali non vengono salvati. |
| `/r/<id>#<chiave>` | Paziente | Pagina personale: decifra il report nel browser, mostra percorso, immagini con zoom, investimento, FAQ, prossimi passi. Tema scuro automatico. |
| `/p/<id>#<chiave>` | Paziente | Pagina personale nello stile della Clinical Suite: saluto, quello che ci siamo detti, cosa abbiamo visto con RX e zoom, percorso a fasi con «Perché Le serve», 3D, video YouTube/Vimeo, investimento e rata, domande, prossimi passi, barra Chiami / Ci scriva. Cifrata come `/r/`. `#anteprima` mostra l'anteprima salvata nel browser della segreteria. |
| `/api/pagina` | Staff (con codice) | Claude: testi della pagina `/p/` dai materiali (testo, PDF, immagini), con schema JSON e note per il clinico. Limite di Vercel: 4,5 MB per richiesta. |
| `/api/report` | Staff (con codice) | Claude: modo «appunti» (testi del report, 5 FAQ, messaggio dei 10 giorni) e modo «voci» (lettura del preventivo PDF o foto). Output con schema JSON. |
| `/api/link` | Staff (POST con codice) / paziente (GET) | Salva e legge il report cifrato in Vercel Blob privato, con scadenza (`ttlDays`). |

## Variabili d'ambiente (progetto Vercel dello studio)

| Nome | Come si crea |
|---|---|
| `ANTHROPIC_API_KEY` | La inserisce lo studio nelle impostazioni del progetto Vercel (Environment Variables), mai in chat |
| `REPORT_ACCESS_CODE` | Codice casuale (es. `SMALTO-1234-ABCD`), variabile *sensitive*; la segreteria lo inserisce una volta nel report e il browser lo ricorda |
| `BLOB_READ_WRITE_TOKEN` | Creato da Vercel quando si collega un archivio Blob **privato** al progetto |

`vercel.json` imposta: durata massima delle funzioni (report e pagina 300 s, link 30 s), riscrittura di `/r/:id` e `/p/:id`, intestazioni `noindex` e `no-store` su segreteria, `/r/` e `/p/`.

## Cifratura dei link

1. Il browser della segreteria genera una chiave AES-GCM a 128 bit e cifra il report, immagini ridotte comprese (1000 px, qualità 0,75).
2. Invia a `/api/link` solo `{iv, ct, scade}` con il codice di accesso. Il server salva `r/<id>.json` privato, con un id casuale di 12 caratteri.
3. Il link è `/r/<id>#<chiave>`. La parte dopo `#` non viene mai inviata al server.
4. La pagina `/r/` scarica il testo cifrato e lo decifra nel browser. Se il link è scaduto risponde 410, con chiave errata mostra «Link non leggibile».

## AI (Claude)

- SDK `@anthropic-ai/sdk`, chiamata `client.beta.messages.create` con il modello indicato in `api/report.js`, `output_config.format` di tipo `json_schema` e ripiego automatico (`fallbacks`).
- **Appunti**: effort medio, circa 30 secondi. **Voci del preventivo**: effort basso, circa 5 secondi; il PDF va come blocco `document`, la foto come blocco `image`.
- Errori gestiti: rifiuto (422), risposta troncata (422), troppe richieste (429), chiave non valida (503), servizio non disponibile (502).
- Per cambiare modello: modificare `MODEL` in `modello/api/report.js` e rigenerare gli studi.

## Codifica dei listini

`strumenti/codifica_listini.py` riduce circa 900 KB di tabelle a circa 15 KB:
- differenze successive di ordine 1 o 2 per ogni durata lungo gli importi;
- alfabeto di 88 caratteri, poi compressione LZ (`!distanza,lunghezza;`);
- codice di controllo calcolato in Python e ricalcolato nel browser.

`strumenti/verifica_listini.js` decodifica come il browser e confronta ogni riga con `listini.json`. Il generatore la esegue sempre.

## Generatore

`strumenti/genera.py studio.json <uscita>`:
1. legge `studio.json` e `listini.json`, controlla che le regole usino prodotti esistenti;
2. completa i testi mancanti (`strumenti/testi.py`) e i colori mancanti (varianti ricavate dal colore principale), poi controlla il contrasto;
3. copia `modello/` sostituendo i segnaposti `{{…}}` (`{{x|js}}` per le stringhe JavaScript). Si ferma se ne resta uno non risolto;
4. scrive `dati.js` e `contributi.js`, li verifica, scrive la tabella CSV interna in `<uscita>/../interno/`.

**Calcolatore spento.** Con `"finanza": {"calcolatore": false}` (ad esempio finché lo studio non ha consegnato le tabelle vere) il sito resta completo ma senza rata: la landing `/` e il calcolatore della segreteria mostrano solo un avviso con il telefono o i link alle altre pagine; report stampato, messaggi WhatsApp, pagine `/r/` e `/p/` e presentazione non contengono link né QR del calcolatore; i testi dell'AI rimandano alla segreteria per il pagamento. I listini restano obbligatori (anche provvisori) perché il generatore li verifica. Per riaccenderlo: togliere la voce (o metterla a `true`), rigenerare, pubblicare.

Garanzia di non regressione: generato con la configurazione di Siragusa, il modello riproduce **byte per byte** il sito in produzione (dati.js escluso, che decodifica agli stessi valori con lo stesso codice di controllo).

## Test

| Comando | Cosa prova |
|---|---|
| `node strumenti/test/e2e.js <sito> <cartella>` | Report, AI simulata, codice errato, link cifrato, pagina del paziente a 390 px, chiave errata, id inesistente, landing con importo. Con `FOTO=<cartella con rx-test.jpg e foto-test.jpg>` prova anche le immagini. |
| `node strumenti/test/preventivo.js <sito> <cartella>` | Lettura del preventivo simulata, voci nel prospetto, totali con voci comuni, impaginazione con 6 e 20 voci, link senza allegati. |
| `node strumenti/test/presentazione.js <sito> <cartella>` | Presentazione del piano di cura: materiali, AI simulata, link cifrato, pagina `/p/` a 390 px. |
| `node strumenti/test/calcolatore-spento.js <sito> <cartella>` | Solo per gli studi con `"finanza": {"calcolatore": false}`: landing e calcolatore della segreteria mostrano solo l'avviso; report, messaggi, `/r/`, presentazione e `/p/` senza link né QR della rata. Per questi studi `regole.js`, `e2e.js` e `presentazione.js` si fermano dove cercano il calcolatore: è atteso. |
| `node strumenti/test/test-api.mjs <sito>` | Funzioni del server con l'API simulata (serve `npm install` nella cartella del sito). |
| `node strumenti/test/regole.js <sito> <cartella>` | Le quattro combinazioni carta × soglia sui due calcolatori e il menu dei prodotti. |

Per i test nel browser: Playwright con instradamento simulato su `https://sito.test`. Serve HTTPS, altrimenti `crypto.subtle` non esiste.
