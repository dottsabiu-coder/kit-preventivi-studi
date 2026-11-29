---
name: aggiorna-studio
description: Aggiorna il sito di uno studio già attivo creato con questo kit. Serve quando cambiano i listini, le condizioni (soglia, sconto, validità, prodotti), i testi o il modello del kit (una correzione o una funzione nuova da portare a tutti gli studi). Usala quando l'utente chiede di aggiornare listini, regole o testi di uno studio, o di "portare a tutti gli studi" una modifica.
---

# Aggiornare uno studio esistente

Il sito di ogni studio si genera da `modello/` del kit e da `studio/studio.json` dello studio. **Non modificare a mano i file in `sito/`**: le modifiche andrebbero perse alla rigenerazione successiva. Si modifica la configurazione dello studio oppure il modello del kit.

## Casi

| Cosa cambia | Dove si interviene |
|---|---|
| Nuovi listini | `studio/listini.json` (con l'adattatore), `finanza.data_listini`; rivedere gli esempi rappresentativi (`testi.esempi_html`) |
| Soglia, sconto, validità, richiamo, chi presenta, contatti | `studio/studio.json` |
| Testi legati ai finanziamenti | `testi` in `studio/studio.json` (`strumenti/testi.py` propone le versioni predefinite) |
| Correzione o funzione nuova per tutti | `modello/` del kit, poi rigenerare ogni studio |

## Procedura

1. Collega alla sessione il repository del kit e quello dello studio.
2. Esegui la modifica nel posto giusto (tabella sopra).
3. Se hai toccato il modello, verifica prima che non cambi nulla di inatteso. Rigenera lo studio in una cartella temporanea e confronta con il suo `sito/` attuale: le differenze devono essere solo quelle volute.
4. `python3 <kit>/strumenti/genera.py studio/studio.json sito`, poi i test di `manuale/04-tecnica.md`.
5. Commit nel repository dello studio, push su `main` (Vercel pubblica), verifica online.
6. Se la modifica nasce da un problema nuovo, aggiungilo a `manuale/05-lezioni-apprese.md` del kit.
