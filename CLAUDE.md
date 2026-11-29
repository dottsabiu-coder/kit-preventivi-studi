# Istruzioni per Claude in questo repository

- Lingua: italiano. Risposte complete, analitiche e chiare: l'utente lavora su strategie economiche e di marketing per studi odontoiatrici.
- Per creare il sistema per un nuovo studio usa la skill `nuovo-studio`; per modificare uno studio attivo, `aggiorna-studio`.
- Le modifiche al sito si fanno in `modello/` (o nella configurazione dello studio), mai nei siti generati.
- Dopo ogni modifica a `modello/` o `strumenti/`: rigenera `studi/esempio`, esegui i test (`manuale/04-tecnica.md`) e verifica che la configurazione di Siragusa (repository `siragusa-rate`, cartella `studio/`) rigeneri il sito identico, salvo le differenze volute.
- Nel kit niente dati di studi reali: solo `studi/esempio` con dati inventati.
- Mai copiare da uno studio all'altro nomi, sconti, condizioni o infrastruttura.
- Il contributo dello studio non deve mai comparire nelle pagine dei pazienti.
- Pazienti di prova inventati e indicati solo con il nome di battesimo.
- Segreti mai in chat; email solo come bozze; pubblicazione per i pazienti solo dopo l'OK.
