# Raccolta dati per un nuovo studio

Da compilare con lo studio prima di generare il sito. Tra parentesi la chiave di `studio.json`.

## Identità

- [ ] Tipo e nome come appare ai pazienti: «Studio Odontoiatrico» + «Rossi» (`studio.tipo`, `studio.nome_breve`)
- [ ] Preposizione davanti al nome: il kit la ricava da `studio.tipo` («dello Studio», «del Centro», «dell'Ambulatorio»). Per un nome femminile va indicata: `"preposizioni": {"del": "della", "al": "alla"}` in `studio`
- [ ] Ragione sociale (`studio.ragione_sociale`)
- [ ] Indirizzo completo e città (`studio.indirizzo`, `studio.citta`)
- [ ] Telefono della segreteria e orari (`studio.telefono`, `studio.orari`)
- [ ] Logo in PNG o SVG, possibilmente quadrato e su sfondo trasparente. Il kit ne ricava `logo.png` (128×120) e `icon.png` (32×32).
- [ ] Colori del marchio: almeno il colore principale. Il kit ricava le varianti per il tema scuro (`colori`).
- [ ] Nome breve per i sistemi, in minuscolo e senza spazi (`studio.slug`) e nome del progetto Vercel (`studio.progetto_vercel`, es. `rate-studio-rossi`)

## Organizzazione

- [ ] Chi presenta i preventivi (`persone.presenta`) e come firmano i clinici (`persone.clinico`)
- [ ] Gestionale usato (`gestionale`: AlfaDocs, XDent, Dentalpro, …), se esporta il preventivo in PDF, e chi può farlo
- [ ] Validità del preventivo in giorni (`preventivo.validita`, di solito 30)
- [ ] Primo richiamo in giorni (`preventivo.richiamo`, di solito 3)
- [ ] Sconto per pagamento totale anticipato in % (`preventivo.sconto`): va confermato con l'istituto se si pubblicizza anche il tasso zero (vedi conformità)

## Finanziamenti

- [ ] Istituti convenzionati e prodotti, con le **tabelle complete** (PDF, Excel o CSV) e la data dei listini (`finanza.data_listini`)
- [ ] Per ogni prodotto: codice, se c'è contributo a carico dello studio, spese di istruttoria, durate disponibili
- [ ] Dilazione senza tabella (es. PagoDil), se c'è: nome, istituto, numero minimo e massimo di rate, carte accettate (`finanza.dilazione`)
- [ ] Soglia tra «piccoli» e «grandi» importi (`finanza.soglia`)
- [ ] Matrice delle regole carta × soglia (`finanza.regole`)
- [ ] Se le tabelle vere non ci sono ancora: si pubblica con il calcolatore spento (`"finanza": {"calcolatore": false}`) e lo si accende quando arrivano
- [ ] Totale dovuto degli esempi rappresentativi (dal SECCI) e approvazione dei testi pubblicitari da parte dell'istituto

## Account (intestati allo studio)

- [ ] GitHub: repository privato dello studio (es. `rate-studio-rossi`)
- [ ] Vercel: team o account dello studio; progetto con Root Directory `sito`
- [ ] Anthropic: chiave API dello studio (`ANTHROPIC_API_KEY`). La inserisce lo studio nelle impostazioni di Vercel: **mai in chat**.
- [ ] Archivio Vercel Blob privato per i link (`BLOB_READ_WRITE_TOKEN`, creato da Vercel)
- [ ] Codice di accesso per la segreteria (`REPORT_ACCESS_CODE`, generato a caso e salvato come variabile sensibile)
- [ ] Dominio personalizzato (facoltativo)
