#!/usr/bin/env python3
"""Codifica i listini dei finanziamenti per il sito.

Uso: python3 strumenti/codifica_listini.py <listini.json> <cartella del sito> <cartella segreteria> [ordine prodotti, es. H96,H92,H95]

Ingresso: listini.json nel formato standard del kit (vedi listini/FORMATO.md):
  { "H96": [ {"imp": 2500, "n": 12, "rata": 224.67, "tan": 8.201, "taeg": 9.12 | null, "contr": -33.93, "liq": 2466.07, "ist": 0}, ... ], ... }
Uscita:
  <sito>/dati.js                    rate, TAN, TAEG e spese di istruttoria (pubblico), con codice di controllo
  <sito>/<segreteria>/contributi.js contributo a carico dello studio (solo segreteria)
I dati sono compressi (differenze successive + LZ) per tenere leggera la pagina dei pazienti.
Se il file arriva alterato, il codice di controllo non torna e il calcolatore si disattiva con un messaggio.
"""
import json, sys, math

AL = "#%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[]^_abcdefghijklmnopqrstuvwxyz{|}"
H = len(AL) // 2
MOD = 1000000007

def jsround(x): return int(math.floor(x + 0.5))
def ei(v): return AL[v + H] if -H <= v < len(AL) - H else '~%d~' % v
def es(vals, o):  # differenze di ordine o: le prime o teste, poi le differenze
    d = list(vals); heads = []
    for _ in range(o): heads.append(d[0]); d = [b - a for a, b in zip(d, d[1:])]
    return ''.join(ei(x) for x in heads + d)

def lz(s, minlen=5, win=4000):
    out = []; i = 0; n = len(s)
    while i < n:
        best = (0, 0); j = s.find(s[i:i + minlen], max(0, i - win), i)
        while j != -1 and j < i:
            l = 0
            while i + l < n and s[j + l] == s[i + l]: l += 1
            if l > best[1]: best = (i - j, l)
            j = s.find(s[i:i + minlen], j + 1, i)
        if best[1] >= minlen:
            tok = '!%d,%d;' % best
            if len(tok) < best[1]: out.append(tok); i += best[1]; continue
        out.append(s[i]); i += 1
    return ''.join(out)

def unlz(t):
    o = []; i = 0
    while i < len(t):
        if t[i] == '!':
            j = t.index(';', i); d, l = map(int, t[i + 1:j].split(','))
            for _ in range(l): o.append(o[-d])
            i = j + 1
        else: o.append(t[i]); i += 1
    return ''.join(o)

def codifica(D, ordine):
    pub, priv, h = {}, {}, 0
    for k in ordine:
        rows = D[k]
        imps = sorted({x['imp'] for x in rows}); ns = sorted({x['n'] for x in rows})
        assert all(float(a).is_integer() for a in imps), f'{k}: gli importi devono essere in euro interi'
        imps = [int(a) for a in imps]
        idx = {(int(x['imp']), x['n']): x for x in rows}
        mancano = [(a, n) for a in imps for n in ns if (a, n) not in idx]
        assert not mancano, f'{k}: tabella incompleta, mancano {mancano[:5]}'
        assert len(idx) == len(rows), f'{k}: righe doppie'
        ist = [jsround(idx[(a, ns[0])].get('ist', 0) or 0) for a in imps]
        for a in imps:
            assert all(jsround(idx[(a, n)].get('ist', 0) or 0) == ist[imps.index(a)] for n in ns), f'{k} {a}: spese di istruttoria diverse tra le durate'
        F = {'rata': lambda x: jsround(x['rata'] * 100), 'tan': lambda x: jsround(x['tan'] * 1000),
             'taeg': lambda x: None if x['taeg'] is None else jsround(x['taeg'] * 100), 'contr': lambda x: jsround(-(x.get('contr') or 0) * 100)}
        ORD = {'rata': 2, 'tan': 1, 'taeg': 1, 'contr': 2}
        m = {'a': lz(es(imps, 2)), 'na': len(imps), 'ns': ns}
        us = []
        for fld in ['rata', 'tan', 'taeg', 'contr']:
            s = ''
            for j, n in enumerate(ns):
                vv, last = [], None
                for i, a in enumerate(imps):
                    v = F[fld](idx[(a, n)])
                    if v is None: us.append(i * len(ns) + j); v = last if last is not None else 0
                    vv.append(v); last = v
                s += es(vv, ORD[fld])
            if fld == 'contr':
                if any(F['contr'](x) for x in rows): priv[k] = lz(s)
            else: m[fld] = lz(s)
        m['us'] = us
        if any(ist): m['ist'] = lz(es(ist, 1))
        pub[k] = m
        # codice di controllo, calcolato come nel browser
        for i, a in enumerate(imps):
            h = (h * 31 + ist[i]) % MOD
            for n in ns:
                x = idx[(a, n)]; te = F['taeg'](x)
                h = (h * 31 + F['rata'](x) + F['tan'](x) * 7 + (-1 if te is None else te) * 13) % MOD
    return pub, priv, h

DEC = r'''const AL=%s,H=%d,M={};for(let i=0;i<AL.length;i++)M[AL[i]]=i-H;
function unlz(t){let o="";for(let i=0;i<t.length;){if(t[i]==="!"){const j=t.indexOf(";",i),q=t.slice(i+1,j).split(",").map(Number);for(let k=0;k<q[1];k++)o+=o[o.length-q[0]];i=j+1}else o+=t[i++]}return o}
function dec(s){s=unlz(s);const o=[];for(let i=0;i<s.length;){if(s[i]==="~"){const j=s.indexOf("~",i+1);o.push(+s.slice(i+1,j));i=j+1}else o.push(M[s[i++]])}return o}
function unser(v,L,o){const out=[];for(let p=0;p<v.length;p+=L){let d=v.slice(p,p+L);for(let k=o;k>0;k--){const r=[d[k-1]];for(let i=k;i<d.length;i++)r.push(r[r.length-1]+d[i]);d=d.slice(0,k-1).concat(r)}out.push(d)}return out}
''' % (json.dumps(AL), H)

def scrivi(pub, priv, h, ordine):
    js = ("// Dati dei listini (rate, TAN, TAEG). Generato da codifica_listini.py: non modificare a mano.\n(function(){" + DEC
          + "const P=" + json.dumps(pub, separators=(',', ':'), ensure_ascii=False) + ",O=" + json.dumps(ordine) + ";\n"
          + r'''const T={};for(const k of O){const m=P[k],L=m.na,nn=m.ns.length,f=(s,o)=>unser(dec(s),L,o);const A=f(m.a,2)[0],ra=f(m.rata,2),ta=f(m.tan,1),te=f(m.taeg,1),us=new Set(m.us),ist=m.ist?f(m.ist,1)[0]:null,tab={};
for(let i=0;i<L;i++){const rows=[];for(let j=0;j<nn;j++)rows.push([m.ns[j],ra[j][i]/100,us.has(i*nn+j)?null:te[j][i]/100,ta[j][i]/1000]);tab[A[i]]=ist?{ist:ist[i],r:rows}:rows}T[k]=tab}
let h=0;for(const k of O){const t=T[k];for(const a of Object.keys(t).map(Number).sort((x,y)=>x-y)){const v=t[a],r=Array.isArray(v)?v:v.r;h=(h*31+(v.ist||0))%1000000007;for(const x of r)h=(h*31+Math.round(x[1]*100)+Math.round(x[3]*1000)*7+(x[2]===null?-1:Math.round(x[2]*100))*13)%1000000007}}
window.LISTINI_CHECK=h;window._dec=[dec,unser,P];
if(h!==''' + str(h) + r'''){window.LISTINI={};document.addEventListener("DOMContentLoaded",function(){const r=document.getElementById("results");if(r)r.innerHTML='<div class="alert"><p>Il calcolatore non è disponibile in questo momento: la segreteria le indica le rate al telefono.</p></div>';document.querySelectorAll("input,select").forEach(function(e){e.disabled=true})});return}
window.LISTINI=T})();
''')
    pj = ("// Contributo a carico dello studio: solo uso interno. Generato da codifica_listini.py.\n(function(){const[dec,unser,P]=window._dec,C="
          + json.dumps(priv, separators=(',', ':')) + r''';
for(const k in P){const tab=window.LISTINI[k];if(!tab)continue;const m=P[k],L=m.na,A=unser(dec(m.a),L,2)[0],c=C[k]?unser(dec(C[k]),L,2):null;
for(let i=0;i<L;i++){const a=A[i],v=tab[a],rows=Array.isArray(v)?v:v.r;rows.forEach((r,j)=>{const x=c?c[j][i]/100:0;r[4]=x?-x:0;r[5]=Math.round((a-x)*100)/100})}}})();
''')
    return js, pj

if __name__ == '__main__':
    src, sito, seg = sys.argv[1:4]
    D = json.load(open(src))
    ordine = sys.argv[4].split(',') if len(sys.argv) > 4 else list(D)
    pub, priv, h = codifica(D, ordine)
    js, pj = scrivi(pub, priv, h, ordine)
    open(f'{sito}/dati.js', 'w').write(js); open(f'{sito}/{seg}/contributi.js', 'w').write(pj)
    print(f'dati.js {len(js)} caratteri · contributi.js {len(pj)} · codice di controllo {h}')
