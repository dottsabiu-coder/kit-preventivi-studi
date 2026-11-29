# Adattatore per le tabelle PDF dei finanziamenti con codici H92, H95, H96 (convertite con: pdftotext -layout).
# Uso: python3 listini/adattatori/tabelle_h9x.py <cartella con H92.txt H95.txt H96.txt> <listini.json>
# Controlla: gruppi di 7 durate per importo, importo + contributo = netto erogato, righe USURA (TAEG = null).
# Per un altro istituto si scrive un adattatore nuovo che produca lo stesso listini.json (vedi listini/FORMATO.md).
import re,sys,json
def num(s): return float(s.replace('.','').replace(',','.'))
def parse(path, kind):
    rows=[]; cur=None; pend=[]
    for line in open(path):
        t=line.split()
        if not t: continue
        # find durata index: first token that is integer 2-digit and followed by money
        nums=[x for x in t]
        try:
            # tokens like money, %, USURA
            m=re.match(r'^\s*(.*)$',line)
        except: pass
        toks=t
        # locate durata: token matching ^\d{1,2}$
        idx=[i for i,x in enumerate(toks) if re.fullmatch(r'\d{1,2}',x)]
        if not idx: continue
        i=idx[0]; pre=toks[:i]; post=toks[i:]
        r={'n':int(post[0]),'rata':num(post[1]),'tan':num(post[2].rstrip('%'))}
        r['taeg']=None if post[3]=='USURA' else num(post[3].rstrip('%'))
        rest=post[4:]
        if kind=='H92': r['liq']=num(rest[0]); r['contr']=0.0
        else: r['contr']=-num(rest[0].lstrip('-')) if rest[0].startswith('-') else num(rest[0]); r['liq']=num(rest[1])
        if kind=='H95':
            if len(pre)==3: cur=(num(pre[0]),num(pre[1])); 
            r['fin']=num(pre[-1])
        else:
            if pre: cur=num(pre[0])
        r['pre']=pre
        rows.append(r)
    # assign importo: for H92/H96 importo appears on the middle row (4th of 7) -> group by 7
    out=[]
    for g in range(0,len(rows),7):
        grp=rows[g:g+7]
        assert len(grp)==7,(path,g)
        assert [x['n'] for x in grp]==([12,18,24,36,48,60,72] if kind!='H95' else [12,15,18,24,30,36,48]),(path,g,[x['n'] for x in grp])
        mid=[x for x in grp if (len(x['pre'])>= (3 if kind=='H95' else 1))]
        assert len(mid)==1,(path,g)
        if kind=='H95':
            imp=num(mid[0]['pre'][0]); ist=num(mid[0]['pre'][1])
        else:
            imp=num(mid[0]['pre'][0]); ist=0.0
        for x in grp:
            x=dict(x); x.pop('pre'); x['imp']=imp; x['ist']=ist
            if kind=='H95': assert abs(x['fin']-imp-ist)<0.01
            out.append(x)
    return out
D={k:parse(f'{sys.argv[1]}/{k}.txt',k) for k in ['H92','H95','H96']}
json.dump(D,open(sys.argv[2],'w'))
for k,v in D.items():
    imps=sorted({x['imp'] for x in v})
    print(k,len(v),'righe',len(imps),'importi',imps[0],imps[-1],'passi',sorted({round(b-a,2) for a,b in zip(imps,imps[1:])}),'USURA',sum(x['taeg'] is None for x in v))
    # checks
    bad=[x for x in v if abs(x['imp']+x['contr']-x['liq'])>0.011] if k!='H95' else [x for x in v if abs(x['imp']+x['contr']-x['liq'])>0.011]
    print('  check imp+contr=liq fails:',len(bad), bad[:2])
