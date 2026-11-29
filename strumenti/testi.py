#!/usr/bin/env python3
"""Testi predefiniti legati ai finanziamenti (esempi rappresentativi, domande frequenti, regole per la segreteria).

Il generatore li usa per le chiavi di "testi" che mancano in studio.json.
Uso da riga di comando: python3 strumenti/testi.py studi/<studio>/studio.json [--scrivi]
  senza --scrivi stampa le proposte; con --scrivi le aggiunge a studio.json (solo le chiavi mancanti), così si possono rifinire a mano.
Gli esempi rappresentativi lasciano «[DA CONFERMARE CON LA FINANZIARIA]» sul totale dovuto: va letto nel SECCI o chiesto all'istituto.
"""
import json, os, sys

def it(v, d=0):
    s = f'{v:,.{d}f}'; return s.replace(',', '§').replace('.', ',').replace('§', '.')
def eur(v): return it(v, 0 if float(v).is_integer() else 2) + ' €'

def _info(D, k):
    rows = D[k]; ok = [r for r in rows if r['taeg'] is not None]
    return {'zero': all(r['tan'] < 0.05 for r in rows), 'max_n': max(r['n'] for r in ok), 'max_imp': max(r['imp'] for r in rows),
            'min_imp': min(r['imp'] for r in rows), 'ok': ok}

def predefiniti(cfg, D):
    f = cfg['finanza']; dil = f.get('dilazione'); S = eur(f['soglia']); reg = f['regole']
    P = {p['codice']: p for p in f['prodotti']}
    def desc(c, lungo=True):
        if c == 'pagodil': return f'{dil["nome"]}, a tasso zero fino a {dil["max_rate"]} rate'
        i = _info(D, c); return f'un finanziamento{" a tasso zero" if i["zero"] else ""} fino a {i["max_n"]} mesi'
    def interno(c):
        if c == 'pagodil': return f'{dil["nome"]} (tasso zero, {dil["min_rate"]}–{dil["max_rate"]} rate)'
        return P[c]['menu']
    def esempio(c, carta, sopra):
        quando = f'({carta}, {"oltre" if sopra else "fino a"} {S})'
        if c == 'pagodil':
            imp = min(3000, f['soglia']); n = 12 if dil['min_rate'] <= 12 <= dil['max_rate'] else dil['max_rate']
            return f'<p><strong>{dil["nome"]} {quando}.</strong> Importo {eur(imp)} in {n} rate mensili da {it(imp / n, 2)} €. TAN fisso 0,000%, TAEG 0,00%. Importo totale dovuto {it(imp, 2)} €.</p>'
        i = _info(D, c); obiettivo = f['soglia'] + 3000 if sopra else min(5000, f['soglia'])
        cand = [r for r in i['ok'] if (r['imp'] > f['soglia']) == sopra] or i['ok']
        imp = min({r['imp'] for r in cand}, key=lambda a: abs(a - obiettivo))
        righe = sorted([r for r in cand if r['imp'] == imp], key=lambda r: (abs(r['n'] - 36), r['n'])); r = righe[0]
        ist = r.get('ist') or 0
        importo = f'Importo richiesto {eur(imp)}, spese di istruttoria {eur(ist)}, importo finanziato {eur(imp + ist)}' if ist else f'Importo finanziato {eur(imp)}'
        cosa = 'spese e imposte' if r['tan'] < 0.05 else 'interessi, spese e imposte'
        return (f'<p><strong>{P[c]["nome"]} {quando}.</strong> {importo} in {r["n"]} rate mensili da {it(r["rata"], 2)} €. TAN fisso {it(r["tan"], 3)}%, TAEG {it(r["taeg"], 2)}%. '
                f'Importo totale dovuto [DA CONFERMARE CON LA FINANZIARIA], comprensivo di {cosa}.</p>')
    deb, alt = 'con bancomat', 'senza bancomat'
    per_ist = f' (per {dil["nome"]}, {dil["istituto"]})' if dil and dil.get('istituto') else ''
    esempi = '\n      '.join([esempio(reg['debito_sotto'], deb, False), esempio(reg['debito_sopra'], deb, True), esempio(reg['altro_sotto'], alt, False), esempio(reg['altro_sopra'], alt, True)])
    t = {
        'esempi_html': esempi,
        'faq_soluzioni_html': f"<details><summary>Quali soluzioni ci sono?</summary><p>Dipende dall'importo da dividere in rate e dalla carta con cui pagherebbe. Con bancomat o carta di debito: fino a {S} {desc(reg['debito_sotto'])}; oltre {S} {desc(reg['debito_sopra'])}. Con carta di credito, prepagata o senza carta: fino a {S} {desc(reg['altro_sotto'])}; oltre {S} {desc(reg['altro_sopra'])}.</p></details>",
        'faq_carte_html': (f'<details><summary>Quali carte accetta {dil["nome"]}?</summary><p>{dil["nome"]} funziona con bancomat e carte di debito, anche del circuito Postamat. Non funziona con le carte di credito né con le carte prepagate, come Postepay. Se non ha una carta adatta, il calcolatore le mostra le altre soluzioni.</p></details>'
                           if dil else '<details><summary>Perché mi chiedete la carta?</summary><p>Alcune soluzioni di pagamento accettano solo bancomat e carte di debito collegate al conto. In base alla Sua risposta il calcolatore Le mostra le soluzioni disponibili.</p></details>'),
        'faq_istituto_html': f"<details><summary>Chi approva la richiesta?</summary><p>Ogni soluzione è soggetta all'approvazione dell'istituto che la eroga{per_ist}. La segreteria le indica i documenti necessari e la accompagna in tutti i passaggi.</p></details>",
        'nota_simulazione': ('Simulazione indicativa, non costituisce offerta di credito. La simulazione usa '
                             + (f'{dil["nome"]} (tasso zero, da {dil["min_rate"]} a {dil["max_rate"]} rate) e ' if dil else '')
                             + "i listini dei finanziamenti in uso dallo studio, in base all'importo e alla carta indicata. Per importi non presenti in tabella il calcolo usa il primo importo disponibile superiore. Il totale delle rate non comprende eventuali spese di incasso e imposte, indicate nel modulo SECCI. Le condizioni definitive sono quelle del modulo SECCI consegnato prima della firma."),
        'banner_listini': 'Listini ' + ', '.join(sorted(P)) + (f' ({f["data_listini"]}).' if f.get('data_listini') else '.'),
        'regole_segreteria': (f'Regole: fino a {S} {interno(reg["debito_sotto"])}; senza bancomat {interno(reg["altro_sotto"])}. Oltre {S} {interno(reg["debito_sopra"])}; senza bancomat {interno(reg["altro_sopra"])}. '
                              f"Sconto del {cfg['preventivo']['sconto']}% per pagamento totale anticipato. La soglia dei {S} si applica all'importo da finanziare, cioè dopo l'anticipo."),
        'massimi_altri_prodotti': ', '.join(f'{P[c]["breve_interno"]} arriva a {eur(_info(D, c)["max_imp"])}' for c in P),
        'flusso_pagamenti_html': (f'<tr><td>A rate, con bancomat</td><td>{interno(reg["debito_sotto"])}</td><td>{interno(reg["debito_sopra"])}</td></tr>\n'
                                  f'        <tr><td>A rate, senza bancomat (credito, prepagata, Postepay)</td><td>{interno(reg["altro_sotto"])}</td><td>{interno(reg["altro_sopra"])}</td></tr>'),
    }
    return t

if __name__ == '__main__':
    conf = sys.argv[1]; cfg = json.load(open(conf, encoding='utf-8'))
    D = json.load(open(os.path.join(os.path.dirname(os.path.abspath(conf)), cfg.get('listini', 'listini.json'))))
    t = predefiniti(cfg, D); cfg.setdefault('testi', {})
    nuovi = {k: v for k, v in t.items() if k not in cfg['testi']}
    for k, v in t.items(): print(f'## {k}{"" if k in nuovi else " (già presente in studio.json: non modificato)"}\n{v}\n')
    if '--scrivi' in sys.argv:
        cfg['testi'].update(nuovi); json.dump(cfg, open(conf, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        print('Aggiunte a studio.json:', ', '.join(nuovi) or 'nessuna')
