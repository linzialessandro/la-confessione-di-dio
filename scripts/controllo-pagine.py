#!/usr/bin/env python3
"""Ogni «a pagina N: «frase»» del PDF: la frase deve stare sulla pagina con numero stampato N.
Uso: python3 scripts/controllo-pagine.py libro/.build/main.pdf   Esce 1 se una citazione non torna."""
import re,subprocess,sys
pdf=sys.argv[1] if len(sys.argv)>1 else 'libro/.build/main.pdf'
t=subprocess.run(['pdftotext',pdf,'-'],capture_output=True,text=True).stdout
pages=t.split('\f')
def norm(s):
    s=s.replace('\u2019',"'").replace('\u00ad','')
    s=re.sub(r'-\n','',s); s=re.sub(r'\s+',' ',s)
    return s.replace('«','').replace('»','').replace('“','').replace('”','')
printed={}
for i,p in enumerate(pages,1):
    m=re.findall(r'\n\s*(\d+)\s*$',p.rstrip())
    printed[i]=int(m[-1]) if m else None
np_=[norm(p) for p in pages]
bad=0; n=0
for i,p in enumerate(pages,1):
    for m in re.finditer(r'a pagina (\d+): «([^»]+)»',re.sub(r'\s+',' ',p)):
        n+=1; want=int(m.group(1)); q=norm(m.group(2))[:50]
        hits=[printed[j] for j,pp in enumerate(np_,1) if q in pp and j!=i]
        if want not in hits:
            bad=1; print(f'FAIL pagina PDF {i}: cita p. {want} «{q}», trovata a {hits}')
print(f'{n} citazioni con frase controllate')
sys.exit(bad)
