# Il metodo: dalla prima visita alla risposta del paziente

Questo è il know-how commerciale del kit. Vale per qualsiasi studio; nomi, sconti e condizioni vanno decisi con ciascuno studio e **mai copiati** da un altro.

## 1. Principi

1. **Prima il percorso, poi il prezzo.** Il paziente legge cosa ha raccontato, cosa abbiamo visto, le opzioni e il percorso. L'investimento arriva per ultimo, insieme alla rata.
2. **Le parole del paziente.** Il report si apre con quello che il paziente ha detto, tra virgolette. Il paziente si riconosce e sente di essere stato ascoltato.
3. **Almeno due opzioni.** Il clinico propone almeno due soluzioni con vantaggi, limiti e tempi. La scelta resta del paziente.
4. **Una sola persona presenta tutti i preventivi**, a ogni importo. Il messaggio resta coerente, il paziente ha un riferimento e i numeri sono misurabili.
5. **La rata parte dal paziente.** La domanda non è «può permetterselo?» ma «quanto è sereno pagare al mese?». Il calcolatore mostra in quante rate completa il pagamento.
6. **Nessun giudizio di convenienza.** Il paziente dice con quale carta pagherebbe. Il calcolatore mostra solo le soluzioni compatibili e non suggerisce quale «conviene».
7. **Il contributo dello studio non si mostra mai al paziente.** Si vede solo nel calcolatore interno e nella tabella CSV.
8. **Scadenza vera.** Il preventivo vale un numero fisso di giorni (di solito 30). Il link del paziente scade con lui.

## 2. Il flusso

| Momento | Chi | Cosa |
|---|---|---|
| Prima visita | Clinico | Ascolto, esame, Rx e scansione. Almeno due opzioni. Appunti liberi (anche dettati). |
| Preventivo | Clinico e segreteria | Preventivo nel gestionale. Report del percorso con l'AI: appunti → testi, preventivo (PDF o foto) → voci e totali. |
| Presentazione | Chi presenta | Consegna il report stampato con il QR, invia il link WhatsApp, fissa il primo richiamo. |
| Esito | Chi presenta | Nel gestionale: accettato, in valutazione o non accettato, con la data del prossimo contatto. |
| Giorno 3 | Chi presenta | Telefonata: domande, dubbi, rata. Se serve rifà il calcolo con il paziente. |
| Giorno 10 | Chi presenta | Messaggio WhatsApp personalizzato (scritto dall'AI) con il link al percorso e al calcolatore. |
| Giorno 25 | Chi presenta | Ultima chiamata: il preventivo scade tra 5 giorni. |
| Giorno 30 | Chi presenta | Scaduto: stato «non accettato» e motivo (costo, tempi, paura, altro studio, altro). |
| Ogni lunedì | Chi presenta → direzione | Richiami della settimana, preventivi in scadenza, accettati e persi con il motivo. Numeri: presentati, accettati, % di accettazione. |

Il report genera da solo i tre promemoria (file .ics per il calendario) a 3, 10 e 25 giorni. Il foglio `segreteria-…/report/flusso.html` è la versione stampabile del flusso, da appendere in segreteria.

## 3. Il report del percorso di cura

Pagine A4, stampabili e consegnabili:

1. **Cosa ci ha raccontato**: le parole del paziente, cosa desidera.
2. **Cosa abbiamo visto**: radiografia e foto impaginate in automatico (senza ritagli), con le didascalie.
3. **In sintesi**: la buona notizia, il problema, l'obiettivo.
4. **Le opzioni**: 2-3 opzioni con punti, tempi e importo.
5. **Il percorso**: le fasi dell'opzione consigliata.
6. **Le prestazioni del preventivo**: le voci estratte dal PDF o dalla foto. Stanno nella pagina dell'investimento se c'è spazio, altrimenti in una pagina propria.
7. **L'investimento**: totale per opzione, prezzo con lo sconto per pagamento anticipato, QR del calcolatore con l'importo già inserito, validità, data del richiamo, firme.
8. **Domande frequenti**: 5 domande che *questo* paziente probabilmente farà.

Il link WhatsApp apre la stessa storia sul telefono del paziente: leggibile, con il pulsante «Calcoli la rata» e il telefono dello studio sempre a portata.

## 4. Il calcolatore della rata

- Il paziente inserisce l'importo (o lo trova già inserito dal QR o dal link), l'eventuale anticipo, la carta e la cifra mensile sostenibile.
- Le regole sono una matrice **carta × soglia**:

| | Fino alla soglia | Oltre la soglia |
|---|---|---|
| Bancomat o carta di debito | Dilazione a tasso zero (es. PagoDil, 3-24 rate) | Finanziamento con listino (es. compensato) |
| Carta di credito, prepagata o nessuna | Finanziamento con listino (interessi al paziente) | Finanziamento a tasso zero con listino |

- La soglia si applica all'importo **da finanziare**, cioè dopo l'anticipo.
- Le righe dei listini con TAEG oltre la soglia d'usura («USURA») non vengono mai mostrate ai pazienti.
- Il calcolatore interno della segreteria mostra contributo dello studio e netto erogato. Ha un menu per provare un prodotto diverso da quello automatico (per esempio se la pratica non passa).
- **Sconto per pagamento anticipato** (es. 10%): compare nel calcolatore, nel report e nel link.

## 5. L'AI nel flusso

| Funzione | Ingresso | Uscita | Regole chiave |
|---|---|---|---|
| Rielabora la prima visita | Appunti del clinico, nome di battesimo, chi presenta, voci del preventivo | Testi del report, 5 FAQ, messaggio dei 10 giorni, note per lo staff | Solo fatti presenti negli appunti. Dove manca qualcosa lascia vuoto e lo segnala nelle note. Nessuna finanziaria, nessun tasso, nessuna promessa di risultato. |
| Legge il preventivo | PDF del gestionale o foto | Voci (prestazione, opzione A/B/comune, quantità, prezzo), numero del preventivo | Non inventa righe. Toglie i codici interni e i dati del paziente. Segnala i dubbi allo staff. |

Il messaggio dei 10 giorni riprende un desiderio o una preoccupazione detta dal paziente. Non insiste e non contiene cifre o date: link e scadenza li aggiunge il sistema.

## 6. Cosa misurare

- Preventivi presentati, accettati e percentuale di accettazione, per mese e per importo (sotto/sopra la soglia).
- Tempo medio tra presentazione e risposta.
- Motivi dei «non accettato».
- Quanti pagano in anticipo, quanti a rate e con quale prodotto. Contributo medio pagato dallo studio sui finanziamenti compensati o a tasso zero.

Questi numeri dicono se cambiare la soglia, lo sconto o i prodotti. Le decisioni vanno prese con i numeri dello studio, non per analogia con un altro.
