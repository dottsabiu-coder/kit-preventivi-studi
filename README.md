# Kit preventivi e rate per studi odontoiatrici

Il sistema creato per lo Studio Sabiu e lo Studio Siragusa, reso replicabile: da una configurazione e dalle tabelle dei finanziamenti genera, per qualsiasi studio, il sito completo di presentazione dei preventivi.

| Per i pazienti | Per la segreteria |
|---|---|
| Landing con il calcolatore della rata (importo, anticipo, carta, cifra mensile sostenibile) | Calcolatore interno con contributo dello studio e netto erogato |
| Pagina personale del percorso di cura dal link WhatsApp, cifrata e con scadenza | Report A4 del percorso di cura: appunti della prima visita → testi con l'AI, preventivo PDF o foto → voci e totali, immagini, QR |
| | Messaggio dei 10 giorni scritto dall'AI, promemoria in calendario a 3, 10 e 25 giorni |
| | Flusso dopo la prima visita, da stampare |

## Contenuto

| Cartella | Cosa contiene |
|---|---|
| `manuale/` | Il know-how: metodo commerciale, conformità, raccolta dati, architettura, lezioni apprese, brief per una nuova sessione |
| `modello/` | Il sito con i segnaposti `{{…}}` (non si pubblica così) |
| `strumenti/` | `genera.py` (sito da configurazione), `codifica_listini.py`, `verifica_listini.js`, `testi.py` (testi predefiniti), `prepara_logo.js`, `listini_esempio.py`, test |
| `listini/` | Formato standard dei listini e adattatori per le tabelle degli istituti |
| `studi/esempio/` | Studio di fantasia con listini inventati, per provare il kit |
| `.claude/skills/` | Procedure per Claude: `nuovo-studio` e `aggiorna-studio` |

## Avvio rapido (studio di prova)

```bash
python3 strumenti/genera.py studi/esempio/studio.json prove/esempio/sito
node strumenti/test/regole.js prove/esempio/sito prove
```

Servono Python 3 e Node; per i test serve Playwright con Chromium.

## Nuovo studio

In una sessione di Claude Code con questo repository collegato, basta chiedere: «attiva il sistema dei preventivi per lo Studio …». La skill `nuovo-studio` guida tutti i passaggi. In sintesi:
1. raccolta dati (`manuale/03-raccolta-dati.md`);
2. repository privato dello studio;
3. `studio.json`, logo, listini;
4. testi;
5. generazione e test;
6. Vercel con le variabili;
7. consegna con la bozza di email per la segreteria.

Ogni studio ha il **suo** repository, progetto Vercel, archivio e chiave API. Il kit non contiene dati di studi reali.

## Studi attivi

| Studio | Repository | Note |
|---|---|---|
| Studio Odontoiatrico Siragusa (Palermo) | `dottsabiu-coder/siragusa-rate` | Fonte del modello. La configurazione è in `studio/` del suo repository e rigenera il sito identico byte per byte. |

## Garanzie

- Il generatore si ferma se resta un segnaposto non risolto, se una regola usa un prodotto inesistente o se i listini codificati non tornano identici riga per riga.
- Generato con la configurazione di Siragusa, il modello riproduce il sito in produzione byte per byte, esclusa la codifica compatta dei listini, che dà gli stessi valori con lo stesso codice di controllo.
