#!/usr/bin/env python3
"""Genera il sito completo di uno studio dal modello del kit.

Uso: python3 strumenti/genera.py studi/<studio>/studio.json <cartella di uscita>

La cartella di uscita è pronta per Vercel (Root Directory del progetto). Contiene:
landing con calcolatore, calcolatore della segreteria, report del preventivo, flusso, pagina del paziente /r/, funzioni api/.
Accanto, in <uscita>/../interno/, la tabella CSV con il contributo dello studio (uso interno, non pubblicare).
"""
import json, os, re, sys, shutil, subprocess, secrets, csv

KIT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(KIT, 'strumenti'))
import codifica_listini as cod
import testi as testi_mod

def it_num(v, dec=0):
    s = f'{v:,.{dec}f}'; return s.replace(',', '§').replace('.', ',').replace('§', '.')

import colorsys
def colori_completi(c):
    """Ricava le varianti mancanti (tema chiaro e scuro) dal colore principale."""
    h_, l_, s_ = colorsys.rgb_to_hls(*[int(c['primario'][i:i + 2], 16) / 255 for i in (1, 3, 5)])
    hx = lambda l, s: '#' + ''.join(f'{round(x * 255):02x}' for x in colorsys.hls_to_rgb(h_, l, s))
    base = {'primario_scuro': hx(l_ * 0.72, s_), 'tinta': hx(0.94, min(s_, 0.45)), 'primario_dark': hx(0.74, min(s_ + 0.1, 0.7)),
            'primario_scuro_dark': hx(0.84, min(s_ + 0.1, 0.7)), 'titoli_dark': hx(0.78, min(s_ + 0.1, 0.7)),
            'tinta_dark': hx(0.14, min(s_, 0.4)), 'su_primario_dark': hx(0.08, min(s_, 0.5))}
    return {**base, **c}

def contrasto(a, b):
    def lum(h):
        c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
        c = [x / 12.92 if x <= 0.03928 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
        return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
    l1, l2 = sorted([lum(a), lum(b)], reverse=True); return (l1 + 0.05) / (l2 + 0.05)

def carica(path):
    cfg = json.load(open(path, encoding='utf-8'))
    base = os.path.dirname(os.path.abspath(path)); cfg.setdefault('testi', {})
    obbl = ['studio.tipo', 'studio.nome_breve', 'studio.ragione_sociale', 'studio.indirizzo', 'studio.citta', 'studio.telefono', 'studio.orari',
            'studio.slug', 'studio.progetto_vercel', 'persone.presenta', 'persone.clinico', 'gestionale', 'preventivo.sconto', 'preventivo.validita',
            'preventivo.richiamo', 'finanza.soglia', 'finanza.prodotti', 'finanza.regole', 'colori']
    for k in obbl:
        v = cfg
        for p in k.split('.'):
            if not isinstance(v, dict) or p not in v: sys.exit(f'Manca nella configurazione: {k}')
            v = v[p]
    return cfg, base

def controlla_finanza(cfg, D):
    f = cfg['finanza']; dil = f.get('dilazione')
    codici = {p['codice'] for p in f['prodotti']} | ({'pagodil'} if dil else set())
    for k, v in f['regole'].items():
        if v not in codici: sys.exit(f'Regola {k}: prodotto {v} non definito')
    for p in f['prodotti']:
        if p['codice'] not in D: sys.exit(f'Prodotto {p["codice"]}: manca nei listini')

def valori(cfg, D):
    f = cfg['finanza']; dil = f.get('dilazione'); prods = f['prodotti']
    righe = []
    if dil: righe.append(f'  pagodil: {{ nome: {json.dumps(dil["nome_pazienti"], ensure_ascii=False)}, breve: {json.dumps(dil["breve"], ensure_ascii=False)} }}')
    righe += [f'  {p["codice"]}: {{ nome: {json.dumps(p["nome"], ensure_ascii=False)}, breve: {json.dumps(p["breve"], ensure_ascii=False)}, tab: LISTINI.{p["codice"]} }}' for p in prods]
    prodotti_js = 'const PRODOTTI = {\n' + ',\n'.join(righe) + '\n};\n'
    interni = (f'PRODOTTI.pagodil.nome = {json.dumps(dil["nome_interno"], ensure_ascii=False)};\n' if dil else '') + ''.join(
        f'PRODOTTI.{p["codice"]}.nome = {json.dumps(p["nome_interno"], ensure_ascii=False)}; PRODOTTI.{p["codice"]}.breve = {json.dumps(p["breve_interno"], ensure_ascii=False)};\n' for p in prods)
    menu = (f'<option value="pagodil">{dil["menu"]}</option>' if dil else '') + ''.join(f'<option value="{p["codice"]}">{p["menu"]}</option>' for p in prods)
    st = cfg['studio']; pv = cfg['preventivo']
    # preposizione articolata davanti al nome: «dello Studio …», «del Centro …», «dell'Ambulatorio …»
    t0 = st['tipo'].strip().lower()
    art = ("dell'", "all'") if t0[:1] in 'aeiou' else ('dello', 'allo') if re.match(r'(s[^aeiou]|z|gn|ps|x|y)', t0) else ('del', 'al')
    pr = st.get('preposizioni', {}); art = (pr.get('del', art[0]), pr.get('al', art[1]))  # es. «della», «alla» per «Clinica»
    ne = f'{st["tipo"]} {st["nome_breve"]}'; sp = lambda a: a if a.endswith("'") else a + ' '
    calc = {'nome_esteso': ne, 'del_nome': sp(art[0]) + ne, 'al_nome': sp(art[1]) + ne, 'tipo_br': st['tipo'].replace(' ', '<br>'),
            'indirizzo_url': re.sub(r'\s+', '+', st['indirizzo'].replace(',', '')), 'ultima_chiamata': pv['validita'] - 5,
            # calcolatore della rata: si spegne con "finanza": {"calcolatore": false} (es. finché mancano le tabelle vere)
            'rate': f.get('calcolatore', True) is not False, 'tel': re.sub(r'[^\d+]', '', st['telefono'])}
    calc['rimando_pagamento'] = 'al calcolatore della rata e alla segreteria' if calc['rate'] else 'alla segreteria'
    calc['ricordo_10gg'] = 'Ricorda che può calcolare la rata e fare domande.' if calc['rate'] else 'Ricorda che può fare domande, anche sulle modalità di pagamento.'
    v = dict(cfg); v['calc'] = calc; v['colori'] = colori_completi(cfg['colori'])
    for a, b, nome in (('primario', '#ffffff', 'testo bianco sul colore principale'), ('primario_dark', '#171e2d', 'colore principale nel tema scuro')):
        if contrasto(v['colori'][a], b) < 4.5: print(f'ATTENZIONE: contrasto basso ({contrasto(v["colori"][a], b):.1f}:1) per {nome}: scurire o schiarire il colore')
    v['gen'] = {'prodotti_js': prodotti_js, 'prodotti_interni_js': interni, 'menu_prodotti': menu}
    v['finanza'] = dict(f); v['finanza']['soglia_testo'] = it_num(f['soglia']) + ' €'
    if not dil: v['finanza']['dilazione'] = {'nome': '', 'istituto': '', 'min_rate': 3, 'max_rate': 24}
    return v

def sostituisci(testo, v, nome):
    def get(path):
        x = v
        for p in path.split('.'):
            if not isinstance(x, dict) or p not in x: raise KeyError(path)
            x = x[p]
        return x
    def r(m):
        path, filt = m.group(1), m.group(2)
        try: x = get(path)
        except KeyError: sys.exit(f'{nome}: segnaposto senza valore {{{{{path}}}}}')
        if filt == 'js': return json.dumps(x, ensure_ascii=False)
        return str(x)
    out = re.sub(r'\{\{([a-z0-9_.]+)(?:\|(js))?\}\}', r, testo)
    out = re.sub(r'\{\{([a-z0-9_.]+)(?:\|(js))?\}\}', r, out)  # i testi della configurazione possono contenere segnaposti
    if '{{' in out and re.search(r'\{\{[a-z0-9_.|]+\}\}', out): sys.exit(f'{nome}: segnaposti non risolti')
    return out

def tabella_csv(D, cfg, dest):
    nomi = {p['codice']: p['menu'] for p in cfg['finanza']['prodotti']}
    it = lambda x, d=2: ('%.*f' % (d, x)).replace('.', ',')
    with open(dest, 'w', newline='', encoding='utf-8-sig') as fh:
        w = csv.writer(fh, delimiter=';')
        w.writerow(['prodotto', 'importo_richiesto', 'spese_istruttoria', 'importo_finanziato', 'durata_mesi', 'rata', 'prima_rata', 'totale_rate', 'TAN', 'TAEG', 'contributo_studio', 'netto_erogato', 'offribile'])
        for p in cfg['finanza']['prodotti']:
            k = p['codice']
            for x in sorted(D[k], key=lambda x: (x['imp'], x['n'])):
                ist = x.get('ist', 0) or 0
                w.writerow([nomi[k], it(x['imp']), it(ist), it(x['imp'] + ist), x['n'], it(x['rata']), it(x['rata']), it(x['rata'] * x['n']), it(x['tan'], 3),
                            'USURA' if x['taeg'] is None else it(x['taeg']), it(-(x.get('contr') or 0)), it(x['liq']), 'no (usura)' if x['taeg'] is None else 'sì'])

def main(conf, out):
    cfg, base = carica(conf)
    if not cfg.get('segreteria'):
        cfg['segreteria'] = 'segreteria-' + secrets.token_hex(4)
        json.dump(cfg, open(conf, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        print('Creato il percorso riservato della segreteria:', cfg['segreteria'])
    D = json.load(open(os.path.join(base, cfg.get('listini', 'listini.json'))))
    controlla_finanza(cfg, D)
    mancanti = [k for k in testi_mod.predefiniti(cfg, D) if k not in cfg['testi']]
    if mancanti:
        pre = testi_mod.predefiniti(cfg, D); cfg['testi'] = {**{k: pre[k] for k in mancanti}, **cfg['testi']}
        print('Testi predefiniti usati per:', ', '.join(mancanti))
    v = valori(cfg, D)
    mod = os.path.join(KIT, 'modello')
    if os.path.exists(out):
        for e in os.listdir(out):
            if e in ('node_modules', '.vercel'): continue
            p = os.path.join(out, e); shutil.rmtree(p) if os.path.isdir(p) else os.remove(p)
    for root, _, files in os.walk(mod):
        rel = os.path.relpath(root, mod)
        rel_out = rel.replace('segreteria', cfg['segreteria'], 1) if rel.startswith('segreteria') else rel
        os.makedirs(os.path.join(out, rel_out), exist_ok=True)
        for fn in files:
            src = os.path.join(root, fn); dst = os.path.join(out, rel_out, fn)
            if fn.endswith(('.html', '.js', '.json')):
                open(dst, 'w', encoding='utf-8').write(sostituisci(open(src, encoding='utf-8').read(), v, os.path.join(rel, fn)))
            else: shutil.copyfile(src, dst)
    for k, fn in (('logo', 'logo.png'), ('icona', 'icon.png')):
        shutil.copyfile(os.path.join(base, cfg['studio'].get(k, fn)), os.path.join(out, fn))
    ordine = [p['codice'] for p in cfg['finanza']['prodotti']]
    pub, priv, h = cod.codifica(D, ordine); js, pj = cod.scrivi(pub, priv, h, ordine)
    open(os.path.join(out, 'dati.js'), 'w').write(js); open(os.path.join(out, cfg['segreteria'], 'contributi.js'), 'w').write(pj)
    r = subprocess.run(['node', os.path.join(KIT, 'strumenti', 'verifica_listini.js'), out, cfg['segreteria'], os.path.join(base, cfg.get('listini', 'listini.json'))], capture_output=True, text=True)
    print('Verifica listini:', r.stdout.strip())
    if r.returncode: sys.exit('Listini non verificati: sito non valido')
    interno = os.path.join(os.path.dirname(os.path.abspath(out)), 'interno'); os.makedirs(interno, exist_ok=True)
    tabella_csv(D, cfg, os.path.join(interno, f'tabella-interna-{cfg["studio"]["slug"]}.csv'))
    print(f'Sito generato in {out} · segreteria /{cfg["segreteria"]}/ · codice di controllo listini {h}')

if __name__ == '__main__':
    if len(sys.argv) != 3: sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
