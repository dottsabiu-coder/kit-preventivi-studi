# Formato standard dei listini (`listini.json`)

Ogni istituto manda tabelle diverse: un **adattatore** le converte in questo formato. Il resto del kit legge solo questo.

```json
{
  "H96": [
    { "imp": 2500, "n": 12, "rata": 224.67, "tan": 8.201, "taeg": 9.12, "contr": -33.93, "liq": 2466.07, "ist": 0 },
    { "imp": 2500, "n": 18, "rata": 152.40, "tan": 8.201, "taeg": null, "contr": -45.10, "liq": 2454.90, "ist": 0 }
  ],
  "H95": [ … ]
}
```

| Campo | Significato |
|---|---|
| chiave (`H96`) | Codice del prodotto, uguale a `finanza.prodotti[].codice` in `studio.json` |
| `imp` | Importo richiesto dal paziente, in euro interi |
| `n` | Numero di rate mensili |
| `rata` | Rata mensile in euro |
| `tan` | TAN in % (es. 8.201) |
| `taeg` | TAEG in %, oppure `null` se la riga è oltre la soglia d'usura: **non offribile**, il calcolatore dei pazienti la nasconde |
| `contr` | Contributo a carico dello studio (negativo), 0 se non c'è. **Solo uso interno** |
| `liq` | Netto erogato allo studio = `imp + contr` |
| `ist` | Spese di istruttoria a carico del paziente (0 se assenti), uguali per tutte le durate dello stesso importo |

Regole che il codificatore controlla:
- per ogni prodotto, ogni importo ha tutte le durate (tabella completa) e non ci sono righe doppie;
- importi in euro interi; il passo può essere qualsiasi (non serve che sia 50 €).

La dilazione senza tabella (es. PagoDil: rata = importo / numero rate, tasso zero) **non** va nei listini: si configura in `finanza.dilazione`.

## Scrivere un adattatore per un nuovo istituto

1. Convertire il PDF in testo: `pdftotext -layout tabella.pdf tabella.txt` (oppure leggere un Excel/CSV se l'istituto lo fornisce: è più sicuro).
2. Leggere le righe e produrre la lista di oggetti sopra. Controllare **ogni** riga: importo + contributo = netto (al centesimo), numero di durate per importo, righe USURA.
3. Stampare un riepilogo (righe, importo minimo e massimo, passo, righe USURA) e confrontarlo a campione con il PDF: 3 righe a caso per prodotto, a mano.
4. Salvare l'adattatore in `listini/adattatori/` con un nome che dica l'istituto o il tipo di tabella.

Esempio funzionante: `adattatori/tabelle_h9x.py` (tabelle H92, H95, H96 con gruppi di 7 durate per importo).
