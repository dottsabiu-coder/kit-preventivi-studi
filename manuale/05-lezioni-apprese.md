# Lezioni apprese (Studio Sabiu → Studio Siragusa)

Problemi incontrati costruendo il sistema e come sono stati risolti. Il modello del kit contiene già tutte le correzioni.

| Problema | Causa | Soluzione |
|---|---|---|
| Dati dei listini corrotti dopo un caricamento manuale su Vercel | File lunghi trascritti a mano con segmenti ripetuti persi | Codifica compatta con codice di controllo; pubblicazione **solo da Git** (Vercel collegato al repository, deploy a ogni push) |
| `/p/` restituiva 404 | Mancavano le riscritture per `/p` e `/p/` | Riscritture esplicite in `vercel.json` per ogni forma del percorso |
| Il testo dell'AI ripeteva «Gentile Marco,» sotto il titolo | Il titolo contiene già il saluto | Regola nel prompt: l'introduzione non inizia con un saluto |
| Foto e radiografie tagliate nel report | Ritaglio fisso | Impaginazione giustificata senza ritagli, didascalie modificabili, immagini ridotte a 1600 px |
| Immagini assenti nel link del paziente | Non erano nel contenuto cifrato | Immagini ridotte (1000 px, qualità 0,75) dentro il contenuto cifrato |
| «Maximum call stack size exceeded» creando il link | `String.fromCharCode(...array)` su dati grandi | Conversione in base64 a blocchi da 32 KB |
| Totale dell'opzione B gonfiato | Le voci «Comune» venivano sommate a opzioni senza voci proprie | Il totale si calcola solo per le opzioni con voci proprie; le voci nuove partono da «A» |
| Lo studio non voleva il PDF del preventivo allegato | Il file era impaginato come allegato | L'AI legge il file ed estrae le voci; il file non si allega né si salva |
| Pagina dell'investimento troppo piena con molte voci | Tabella e riepilogo nella stessa pagina | Controllo automatico dello spazio: se la pagina trabocca, le voci vanno in una pagina propria |
| La dilazione mostrava solo 3, 6, 9… 24 rate | Filtro sui multipli di 3 per accorciare la tabella | Tutte le durate dal minimo al massimo: le rate disponibili sono una scelta del paziente |
| Pagina paziente di Siragusa collegata al database di Sabiu | Riuso di un'infrastruttura esistente | Ogni studio ha la sua infrastruttura; il link cifrato `/r/` non richiede alcun database |
| `crypto.subtle` assente nei test | Pagina servita in HTTP | Test su `https://sito.test` con instradamento simulato |
| Layout che sborda a 390 px | Colonne della griglia e cursore senza limite | `grid-template-columns: minmax(0,1fr)` e `margin: 0` sul cursore |

## Abitudini di lavoro che hanno funzionato

- Esempi e prove **sempre con pazienti inventati**, solo nome di battesimo.
- Ogni modifica provata nel browser (Playwright) prima del push, poi verificata online con una chiamata reale.
- I testi per i pazienti in italiano semplice, con il «Lei» di cortesia, frasi brevi e nessun gergo finanziario non spiegato.
- Le decisioni commerciali (sconto, soglia, prodotti, tempi dei richiami) sono dello studio: il kit propone, lo studio conferma.
