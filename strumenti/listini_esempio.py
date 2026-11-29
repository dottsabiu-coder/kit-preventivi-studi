#!/usr/bin/env python3
"""Crea listini INVENTATI per lo studio di esempio (solo prove: non sono condizioni reali di alcun istituto).
Uso: python3 strumenti/listini_esempio.py studi/esempio/listini.json"""
import json, sys

def rata(c, tan, n):
    i = tan / 1200
    return round(c / n, 2) if i == 0 else round(c * i / (1 - (1 + i) ** -n), 2)
def taeg(ricevuto, r, n):  # tasso annuo effettivo: ricevuto = somma delle rate attualizzate
    lo, hi = 0.0, 1.0
    for _ in range(80):
        m = (lo + hi) / 2; i = (1 + m) ** (1 / 12) - 1
        v = sum(r / (1 + i) ** k for k in range(1, n + 1))
        lo, hi = (m, hi) if v > ricevuto else (lo, m)
    return round(lo * 100, 2)
SOGLIA_USURA = 16.0
D = {'FA': [], 'FB': [], 'FZ': []}
for imp in range(1000, 20001, 50):
    for n in (12, 18, 24, 36, 48, 60, 72):
        r = rata(imp, 7.9, n); te = taeg(imp, r, n)  # compensato: lo studio versa un contributo
        contr = -round(imp - sum(r / (1 + 0.115 / 12) ** k for k in range(1, n + 1)), 2)
        D['FA'].append({'imp': imp, 'n': n, 'rata': r, 'tan': 7.9, 'taeg': te, 'contr': contr, 'liq': round(imp + contr, 2), 'ist': 0})
        r = rata(imp, 11.5, n); te = taeg(imp - 150, r, n)  # interessi a carico del paziente, 150 € di spese nel TAEG
        D['FB'].append({'imp': imp, 'n': n, 'rata': r, 'tan': 11.5, 'taeg': te if te <= SOGLIA_USURA else None, 'contr': 0, 'liq': imp, 'ist': 0})
for imp in range(1000, 15001, 50):
    ist = 50 if imp < 5000 else 80
    for n in (12, 15, 18, 24, 30, 36, 48):  # tasso zero: spese di istruttoria al paziente, contributo allo studio
        r = rata(imp + ist, 0, n); te = taeg(imp, r, n)
        contr = -round(imp - sum(r / (1 + 0.10 / 12) ** k for k in range(1, n + 1)), 2)
        D['FZ'].append({'imp': imp, 'n': n, 'rata': r, 'tan': 0.0, 'taeg': te, 'contr': contr, 'liq': round(imp + contr, 2), 'ist': ist})
json.dump(D, open(sys.argv[1], 'w'))
print({k: len(v) for k, v in D.items()}, 'righe USURA in FB:', sum(r['taeg'] is None for r in D['FB']))
