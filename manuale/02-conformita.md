# Conformità: cosa controllare prima di pubblicare

Questa è una lista di controllo operativa, non un parere legale. I punti marcati ⚠️ vanno confermati con l'istituto finanziario e con il consulente dello studio prima di mettere online la pagina per i pazienti.

## Credito ai consumatori e pubblicità

- [ ] **Esempi rappresentativi** (art. 123 TUB e disposizioni di trasparenza della Banca d'Italia). Per ogni soluzione pubblicizzata servono: importo, numero e importo delle rate, TAN, TAEG e **importo totale dovuto**. Il kit li prepara dalle tabelle e lascia «[DA CONFERMARE CON LA FINANZIARIA]» sul totale dovuto, che comprende spese di incasso e imposte. ⚠️ Va letto nel SECCI o chiesto all'istituto.
- [ ] **Diciture**: «Messaggio pubblicitario con finalità promozionale», «salvo approvazione dell'istituto», consegna del SECCI prima della firma. Sono già nel modello.
- [ ] ⚠️ **Testi pubblicitari approvati dall'istituto**. Molte convenzioni richiedono che l'istituto approvi i materiali con il suo nome.
- [ ] ⚠️ **«Tasso zero» insieme allo sconto per pagamento anticipato.** Se chi paga subito ottiene uno sconto, chi finanzia «a tasso zero» paga di più. Questa differenza può dover entrare nel costo del credito (TAEG). Va chiarito con l'istituto prima di pubblicizzare insieme le due cose.
- [ ] ⚠️ **Ruolo dello studio** nella promozione del credito (convenzione con l'istituto, eventuali obblighi di iscrizione o formazione del personale). Da verificare con l'istituto.
- [ ] **Righe USURA** escluse: il calcolatore le nasconde se nei listini il TAEG è `null`. Controllare che l'adattatore le marchi tutte.
- [ ] **Listini aggiornati**: le tabelle cambiano. Annotare la data in `finanza.data_listini` e rigenerare il sito a ogni nuovo listino.

## Dati personali e sanitari (GDPR)

- **Titolare del trattamento.** Ogni studio è titolare dei dati dei suoi pazienti. Ha quindi il suo progetto Vercel, il suo archivio Blob, la sua chiave Anthropic e, se serve, il suo database. **Mai** usare l'infrastruttura di un altro studio, nemmeno temporaneamente: è il caso della pagina paziente di Siragusa collegata al database di un'altra società, da evitare.
- **Minimizzazione.** Nel report e negli appunti per l'AI si usano solo il nome di battesimo e nessun altro dato anagrafico. L'AI che legge il preventivo è istruita a non riportare cognome, codice fiscale, indirizzo e telefono.
- **Link cifrati.** Il report del paziente viene cifrato nel browser (AES-GCM). Sul server resta solo il testo cifrato; la chiave è dopo il `#` del link e non arriva mai al server. Il link scade con il preventivo e l'archivio lo cancella da solo.
- **Nessun salvataggio** del testo inviato all'AI né del file del preventivo: le funzioni del server li elaborano e li scartano.
- [ ] ⚠️ **Fornitori.** Informativa ai pazienti e nomina a responsabile del trattamento (DPA) per Vercel (hosting, archivio) e Anthropic (AI). Per l'AI conviene usare un'organizzazione Anthropic intestata allo studio, con le impostazioni di conservazione dei dati verificate.
- [ ] **Pagine della segreteria.** Hanno un indirizzo casuale e non sono indicizzate, ma senza password chi ha il link le apre. L'AI e la creazione dei link richiedono il codice di accesso. Se lo studio lo vuole, attivare la protezione con password di Vercel solo sulla cartella della segreteria.

## Comunicazione sanitaria

- Nessuna promessa di risultato o di durata garantita; niente confronti con altri studi. Le istruzioni dell'AI lo vietano già.
- Il report è un documento personale: lo dice il piè di pagina. Non va pubblicato né usato come esempio con dati veri. Gli esempi si fanno con pazienti inventati.
