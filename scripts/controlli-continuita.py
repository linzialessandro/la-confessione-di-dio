#!/usr/bin/env python3
"""Controlli di continuita' aggiuntivi per La confessione di Dio (swarm 13 dic 2026).
Uso: python3 controlli-continuita.py [cartella libro/]   Esce 1 se un controllo fallisce."""
import re,sys,glob,os
base=sys.argv[1] if len(sys.argv)>1 else os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','libro')
def rd(n):
    return open(os.path.join(base,n),encoding='utf8').read()
T={os.path.basename(f)[:-4]:rd(os.path.relpath(f,base)) for f in glob.glob(base+'/*/*.tex')}
U={'zero':0,'un':1,'uno':1,'due':2,'tre':3,'quattro':4,'cinque':5,'sei':6,'sette':7,'otto':8,'nove':9,'dieci':10,'undici':11,'dodici':12,'tredici':13,'quattordici':14,'quindici':15,'sedici':16,'diciassette':17,'diciotto':18,'diciannove':19}
TENS={'venti':20,'trenta':30,'quaranta':40,'cinquanta':50,'sessanta':60}
def num(w):
    w=w.lower()
    if w in U: return U[w]
    if w in TENS: return TENS[w]
    for t,v in TENS.items():
        if w.startswith(t[:-1]):
            r=w[len(t)-1:] if w[len(t)-1:] in U else w[len(t):]
            if r in U: return v+U[r]
    return None
fails=[]
def fail(n,msg): fails.append((n,msg))
# C1 il timer del 14 dicembre: cap.4 e cap.12 devono dire lo stesso minuto del salto
m4=re.search(r"conta i secondi: (\w+) minuti e (\w+)",T['04-gaudete'])
m12=re.search(r"cursore a (?:un'ora e )?(\w+) minut",T['12-laetare'])
if m4 and m12:
    a=(num(m4.group(1)),num(m4.group(2)))
    ora=re.search(r"cursore a (un'ora e )?",T['12-laetare']).group(1)
    b=num(m12.group(1))+(60 if ora else 0)
    if a[0]!=b: fail('C1',f"salto al minuto {a[0]}:{a[1]} nel cap.4, cursore al minuto {b} nel cap.12")
# C2 durata totale: cap.4 dice 48 minuti per il file originale; cap.12 non puo' dire un'ora e dodici
if re.search(r"quarantotto minuti",T['04-gaudete']) and re.search(r"un'ora, dodici minuti",T['12-laetare']):
    fail('C2',"durata del file del 14 dicembre: 48 minuti nel cap.4, 1h12 nel cap.12")
# C3 ora d'inizio: il salto e' alle 21.19; inizio + timer deve dare 21.19
st=re.search(r"Le (nove) e (venti) di sera",T['04-gaudete'])
if st and m4:
    start=21*60+20; at=start+num(m4.group(1))
    if abs(at-(21*60+19))>2: fail('C3',f"inizio 21.20 + {m4.group(1)} minuti = {at//60}.{at%60:02d}, ma il cap.12/13 dicono 21.19")
st2=re.search(r"Le nove meno (\w+) di sera",T['04-gaudete'])
if st2 and m4:
    at=21*60-num(st2.group(1))+num(m4.group(1))
    if at!=21*60+19: fail('C3b',f"inizio + {m4.group(1)} minuti = {at//60}.{at%60:02d}, non 21.19")
elif not st2: fail('C3b',"cap.4: manca l'ora d'inizio 'Le nove meno ... di sera'")
# C2b durata coerente: 48:00 con il taglio, 47:40 senza
if not (re.search(r"quarantasette minuti e quaranta secondi",T['12-laetare']) and re.search(r"Questo dura quarantotto minuti",T['12-laetare'])): fail('C2b',"cap.12: durate 47:40 / 48:00 assenti")
# C4 Gloria in Avvento (non si dice la domenica Gaudete)
for f in ('03-primi-vespri','04-gaudete'):
    for i,l in enumerate(T[f].split('\n'),1):
        if re.search(r"(cantare|finisce|canta(no)?) il Gloria",l): fail('C4',f"{f}:{i} Gloria in Avvento")
# C5 Bruno: lettere pubblicate
if re.search(r"Non te le hanno mai pubblicate",T['prologo']): fail('C5',"prologo: 'mai pubblicate' contro 'undici pubblicate' (cap.2)")
# C6 rintocchi: 24 ore, ore+mezze = 180
if re.search(r"Seicentoquarantotto ogni giorno, con le mezz",T['03-primi-vespri']): fail('C6',"cap.3: 648 rintocchi al giorno con le mezz'ore; sono 180")
# C7 le parole della frase mancante non devono comparire (ne' intere ne' in coda)
for k,t in T.items():
    for pat in (r"non ci credevo",r"mia madre ti vedeva",r"io non vedevo niente",r"perch[ée] tornino",r"come mio padre teneva i conti"):
        if re.search(pat,t,re.I): fail('C7',f"{k}: frammento della frase mancante: {pat}")
    if re.search(r"cento persone",t): fail('C7b',f"{k}: 'cento persone' e' una parola della frase mancante; Ernesto darebbe il numero esatto")
# C8 anni di sacerdozio: 24 nel 2026; cap.19 dice 'in vent'anni' (prete dal 2002); ammesso solo se riferito a San Biagio (dal 2006)
for i,l in enumerate(T['19-cristo-re'].split('\n'),1):
    if re.search(r"in vent'anni, se non dal mio confessore",l): fail('C8',f"19-cristo-re:{i} Michele: vent'anni; prete dal 2002 = ventiquattro (o 'dal 2006' se parla di San Biagio)")
# C9 Ernesto in pensione dal 2009: nel 2012 non puo' aver contato i fascicoli
if re.search(r"Nel 2012 ho contato tutti i fascicoli",T['19-cristo-re']): fail('C9',"cap.19: nel 2012 Ernesto era in pensione dal 2009 (cap.7, cap.16)")
# C10 'il trascrittore e' la Giulia' contro metodo/cap.19
if re.search(r"il trascrittore è la Giulia",T['prologo']) and re.search(r"Bruno Ghidoni",T['metodo']): fail('C10',"prologo: trascrittore=Giulia; metodo e cap.19: trascrittore=Bruno")
# C11 Matilde il 29 novembre 2025: in chiesa (cap.3), non in sacrestia (epilogo)
if re.search(r"Tu eri in sacrestia con la cotta storta",T['epilogo']) and re.search(r"Alla messa c'era Matilde",T['03-primi-vespri']): fail('C11',"epilogo: Matilde in sacrestia; cap.3: Matilde alla messa, davanti a 22 persone")
# C12 Vangelo di Cristo Re 2026 (anno A: Mt 25), non Gv 18
if re.search(r"Il suo regno non è di questo mondo",T['19-cristo-re']): fail('C12',"cap.19: 22 nov 2026 e' anno A (Mt 25,31-46); 'Il suo regno non e' di questo mondo' e' Gv 18 (anno B)")
# C13 quindici/sedici anni di sacrestia nel novembre 2026
if re.search(r"In quindici anni non l'ho mai visto",T['19-cristo-re']): fail('C13',"cap.19: nel nov 2026 sono sedici anni di sacrestia (Michele dice sedici)")
# C15 i timer del telefono nel cap.1 crescono (12:30 prima di 10:40 e' impossibile)
tm=[(m.start(),m.group(0)) for m in re.finditer(r"(conta i minuti: \w+ e \w+|segna \w+ minuti e \w+ secondi)",T['01-il-giorno-dei-morti'])]
if len(tm)>=2:
    a=re.findall(r"(\w+) e (\w+)$|(\w+) minuti e (\w+) secondi",tm[0][1]); b=re.findall(r"(\w+) e (\w+)$|(\w+) minuti e (\w+) secondi",tm[1][1])
    def mm(x):
        t=x[0]; return num(t[0] or t[2])
    if mm(a)>mm(b): fail('C15',f"cap.1: timer '{tm[0][1]}' poi '{tm[1][1]}': il tempo torna indietro")
for n,msg in fails: print(f"FAIL {n}: {msg}")
print(f"{len(fails)} controlli falliti")
sys.exit(1 if fails else 0)
