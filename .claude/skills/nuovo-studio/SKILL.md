---
name: nuovo-studio
description: Crea per un nuovo studio odontoiatrico il sistema completo di presentazione dei preventivi e delle rate (landing con calcolatore, calcolatore della segreteria, report del percorso di cura con AI, link WhatsApp cifrati, flusso dei richiami) partendo dal modello di questo kit. Usala quando l'utente chiede di "esportare", "replicare", "attivare per un altro studio" il sistema dei preventivi, delle rate o del report, anche senza nominare il kit.
---

# Nuovo studio dal kit

Lavori nel repository `kit-preventivi-studi`. Leggi prima `manuale/01-metodo.md` (cosa fa il sistema e perché) e `manuale/02-conformita.md` (cosa controllare prima di pubblicare). Parla con l'utente in italiano, con risposte complete e chiare.

## Regole che non si derogano

- **Ogni studio è separato.** Ha il suo repository GitHub, il suo progetto Vercel, il suo archivio Blob e la sua chiave Anthropic. Mai riusare l'infrastruttura, i dati, i nomi, gli sconti o le condizioni di un altro studio (Sabiu, Siragusa, …).
- I dati dello studio (`studio.json`, listini, logo) vivono nel repository **dello studio**, non nel kit. Nel kit resta solo `studi/esempio` (inventato).
- Il contributo dello studio non deve mai comparire nelle pagine dei pazienti.
- Pazienti di prova sempre inventati, solo nome di battesimo.
- Niente segreti in chat: la chiave API la inserisce lo studio in Vercel; il codice di accesso lo generi tu e lo salvi come variabile *sensitive*.
- Si pubblica per i pazienti solo dopo l'OK esplicito dell'utente. Le email si preparano come bozze, non si inviano.

## Procedura

### 1. Raccolta dati
Usa `manuale/03-raccolta-dati.md` come lista. Chiedi all'utente solo ciò che manca. Dove c'è un'impostazione predefinita sensata (validità 30 giorni, richiamo a 3 giorni), proponila e vai avanti. Senza tabelle dei finanziamenti non si genera il calcolatore: chiedile.

### 2. Repository dello studio
Chiedi all'utente di creare un repository **privato** vuoto (es. `rate-studio-rossi`) e collegalo alla sessione. Struttura:
```
studio/        studio.json, listini.json, logo.png, icon.png, PDF originali dei listini
sito/          generato dal kit (Root Directory del progetto Vercel)
interno/       tabella CSV con il contributo (uso interno)
README.md      indirizzi, variabili, regole, come rigenerare
```

### 3. Configurazione
- Copia `studi/esempio/studio.json` in `studio/studio.json` e compila ogni campo. Lascia `"segreteria": ""`: il generatore crea un percorso casuale e lo salva.
- Logo: `node <kit>/strumenti/prepara_logo.js <file del logo> studio/`.
- Colori: basta `colori.primario`; le varianti si ricavano da sole. Il generatore avvisa se il contrasto è insufficiente.

### 4. Listini
- Converti le tabelle in `studio/listini.json` (formato in `listini/FORMATO.md`). Se esiste un adattatore adatto in `listini/adattatori/`, usalo. Altrimenti scrivine uno nuovo, salvalo **nel kit** (servirà ad altri studi con lo stesso istituto) e controlla ogni riga.
- Confronta a mano 3 righe a caso per prodotto con il PDF e riporta all'utente il riepilogo: righe, importi minimo e massimo, righe USURA.

### 5. Testi
`python3 <kit>/strumenti/testi.py studio/studio.json --scrivi`, poi rileggi i testi con l'utente. Gli esempi rappresentativi contengono «[DA CONFERMARE CON LA FINANZIARIA]» sul totale dovuto: resta un punto aperto finché lo studio non lo fornisce dal SECCI.

### 6. Generazione e test
```bash
python3 <kit>/strumenti/genera.py studio/studio.json sito
node <kit>/strumenti/test/regole.js sito <cartella temporanea>
node <kit>/strumenti/test/e2e.js sito <cartella temporanea>
node <kit>/strumenti/test/preventivo.js sito <cartella temporanea>
(cd sito && npm install) && node <kit>/strumenti/test/test-api.mjs sito
```
Guarda gli screenshot (landing, report, pagina del paziente a 390 px) prima di andare avanti. Non mettere `node_modules` nel commit.

### 7. Pubblicazione (dopo l'OK dell'utente)
1. Progetto Vercel collegato al repository dello studio, Root Directory `sito`, con il nome `studio.progetto_vercel`.
2. Archivio Blob **privato** collegato al progetto, che crea `BLOB_READ_WRITE_TOKEN`.
3. `REPORT_ACCESS_CODE`: generalo a caso e salvalo come variabile sensitive. Comunicalo all'utente solo per la consegna alla segreteria.
4. `ANTHROPIC_API_KEY`: la inserisce lo studio nelle impostazioni di Vercel.
5. Push su `main`: Vercel pubblica da solo. Verifica online con chiamate reali: landing con `?importo=`, una lettura del preventivo con un PDF inventato, un link creato e riaperto.

### 8. Consegna
- Bozza di email per chi presenta i preventivi: indirizzi (landing, segreteria, report, flusso), codice di accesso da conservare, uso passo passo (appunti → AI, preventivo → voci, immagini, stampa, link WhatsApp, messaggio dei 10 giorni, promemoria).
- Elenco dei punti aperti di conformità (`manuale/02-conformita.md`) con chi deve chiuderli.
- README del repository dello studio aggiornato.
