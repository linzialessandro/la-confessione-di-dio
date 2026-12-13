#!/usr/bin/env bash
# Controlli automatici sul libro (seconda edizione, FINALE/CONTINUITA.md). Uso: bash scripts/check-book.sh [percorso/del.pdf]
# Richiede un build già fatto (bash scripts/build-pdf.sh --check) per il log LaTeX.
set -uo pipefail
cd "$(dirname "$0")/.."
PDF="${1:-libro/.build/main.pdf}"
LOG="libro/.build/main.log"
MIN_WORDS="${MIN_WORDS:-85000}"
# TODO: passata di approfondimento. Il PDF ha 93.127 parole (sopra la soglia), ma la narrativa ne ha 76.506 (detex) contro le 84.300 del piano.
fail=0
ok()  { printf 'OK    %s\n' "$1"; }
bad() { printf 'FAIL  %s\n' "$1"; fail=1; }

[ -f "$PDF" ] || { echo "FAIL  manca $PDF: esegui prima scripts/build-pdf.sh --check"; exit 1; }
TXT="$(mktemp)"; pdftotext "$PDF" "$TXT"
words=$(wc -w < "$TXT")
pages=$(pdfinfo "$PDF" | awk '/^Pages:/{print $2}')
echo "INFO  parole: $words, pagine: $pages"
if [ "$words" -ge "$MIN_WORDS" ]; then ok "parole >= $MIN_WORDS"; else bad "parole $words < $MIN_WORDS"; fi

# Log LaTeX: overfull, glifi mancanti, riferimenti non definiti
for pat in "Overfull" "Missing character" "Reference .* undefined" "Citation .* undefined" "There were undefined references"; do
	n=$(grep -cE "$pat" "$LOG" || true)
	if [ "$n" -eq 0 ]; then ok "log: nessun '$pat'"; else bad "log: $n volte '$pat'"; grep -E "$pat" "$LOG" | sort | uniq -c | head -5; fi
done

# Tic verbali della prima edizione: massimo per 10.000 parole
check_tic() { # parola soglia
	local n per
	n=$(tr 'A-ZÀ-Ý' 'a-zà-ý' < "$TXT" | grep -oiwE "$1" | wc -l)
	per=$(awk -v n="$n" -v w="$words" 'BEGIN{printf "%.1f", n*10000/w}')
	if awk -v p="$per" -v s="$2" 'BEGIN{exit !(p<=s)}'; then ok "tic '$1': $n ($per per 10k, soglia $2)"; else bad "tic '$1': $n ($per per 10k, soglia $2)"; fi
}
check_tic "forse" 4
check_tic "eppure" 1
check_tic "mosaico" 0.5
check_tic "vuoto|vuota" 2
check_tic "tormenta|tormento" 0.5
check_tic "paradosso|paradossi" 1
check_tic "riflesso|riflessi" 1

# Affermazioni sbagliate già corrette: non devono tornare (regressioni)
SRC="libro"
check_absent() { # descrizione regex
	if grep -rqiE --include='*.tex' "$2" "$SRC"; then bad "regressione: $1"; grep -rniE --include='*.tex' "$2" "$SRC" | head -3; else ok "assente: $1"; fi
}
check_absent "seconda lettera a Tito (ce n'è una sola)" "seconda lettera a Tito"
check_absent "Leo-II/prova di Gödel: scoperta datata 2016 (fu nel 2013)" "Nel 2016 (due informatici|le macchine|hanno trovato)"
check_absent "sette vizi 'in tutte le liste da Gregorio Magno'" "tutte le liste che contano|da Gregorio Magno in poi"
check_absent "secondo teorema con solo 'abbastanza aritmetica'" "contieni abbastanza aritmetica, non puoi dimostrare"
check_absent "Fibonacci 'nel nome di Dio' (non verificato)" "cominciato nel nome di Dio"
check_absent "Chaitin 'argentino e americano' (non verificato)" "argentino e americano"
check_absent "graffito attribuito a Bologna (inventato)" "stazione di Bologna"
check_absent "anni dalla tesi: ventinove (1996-2025)" "ventidue anni fa|venticinque anni fa"
check_absent "Henkin: anno non verificato" "Henkin nel 1952"
check_absent "prima edizione ancora scaricabile (rimossa il 13/12/2026)" "prima edizione resta scaricabile"
if [ -e public/assets/la-confessione-di-dio-prima-edizione.pdf ] || grep -q "prima-edizione" index.html; then bad "sito: la prima edizione è stata rimossa e non deve tornare"; else ok "sito: nessuna prima edizione"; fi
[ -d "$SRC/capitoli/giorni" ] && check_absent "Rina sepolta il mattino della prima notte, non il giorno dopo" "domattina viene sepolta"  # solo con le scene del giorno
[ -d "$SRC/capitoli/giorni" ] && check_absent "don Aldo sapeva della tesi" "Questo non l'ho detto a nessuno"  # solo con le scene del giorno
check_absent "mentitore presentato come frase di Gödel" "frase di Gödel è il (paradosso del )?mentitore"
check_absent "'ogni sistema abbastanza complesso è incompleto'" "abbastanza complesso è incompleto"
check_absent "lineette e trattini lunghi" "—|–"

check_absent "figlio di Ernesto morto nel 1994 (con 'trent'anni' di candele deve essere 1988)" "febbre, nel 1994|sei anni, 1994"
check_absent "don Aldo ha ottantotto anni, non ottantanove" "Ottantanove anni"
check_absent "il parroco di San Rocco non si chiama Paolo (è il nome del figlio di Ernesto)" "don Paolo di San Rocco"
check_absent "Giulia non era al bar venerdì con Aldo" "a Giulia venerdì, al bar"

[ -d "$SRC/capitoli/giorni" ] && check_absent "Lucas già discusso con Giulia domenica: la decima notte non può dirlo nuovo" "ho sempre voluto discutere con qualcuno"  # solo con le scene del giorno
check_absent "voto di laurea su 30 invece che su 110" "Trenta su trenta|Mi diede trenta"

# --- Continuità seconda edizione (FINALE/CONTINUITA.md) ---
# Persone, età, date
check_absent "Ernesto ha 76 anni nel 2025" '\bErnesto[^.]{0,40}(settantacinque|settantasette|settantuno) anni'
# Maiuscole contano: «la rosa» è la candela d'Avvento, «la Rosa» sarebbe una persona (falso positivo trovato al montaggio)
check_absent_cs() { # descrizione regex, senza -i
	if grep -rqE --include='*.tex' "$2" "$SRC"; then bad "regressione: $1"; grep -rnE --include='*.tex' "$2" "$SRC" | head -3; else ok "assente: $1"; fi
}
check_absent_cs "Rosa non è la moglie di Ernesto" "(la|sua|mia) (moglie|Rosa)[^.]{0,20}Rosa\b|\bla Rosa\b"
check_absent "quarantasei anni di matrimonio" "(quarantacinque|quarantasette|quarantun) anni e non me l'hai"
check_absent "Paolino: 1988, sei anni" "Paolino[^.]{0,60}(1994|cinque anni|sette anni)|da trent'anni accendo"
check_absent "Giulia è maggiorenne" 'Giulia[^.]{0,30}diciassette anni|ho diciassette anni'
check_absent "Giulia è una Rossetti" 'Giulia Malaguti|Giulia Bonfanti'
check_absent "Matilde ha 9 anni, poi 10" 'Matilde[^.]{0,30}(otto|undici) anni'
check_absent "Nando è lo zio, non il nonno" 'nonno Nando|bisnonno'
check_absent "Nando muore sabato santo" 'Nando[^.]{0,40}(venerdì santo|domenica di Pasqua)'
check_absent "madre di Michele: Teresa" '\bIne(s|sse)\b|signora Ines'
check_absent "cognomi della seconda edizione" 'don Michele (Sartori|Ferro)\b|Ernesto (Bonfanti|Calò)'
check_absent "Ernesto non era tornitore" 'tornitore'
check_absent "una sola demenza (Agnese)" '(Lucia|Teresa|Lidia)[^.]{0,40}(demenza|Alzheimer|non mi riconosce)'
if grep -rqP --include='*.tex' 'monsignor (?!(Giacomo |Ottavio )?(Ansaldi|Bergonzi))[A-Z][a-z]+' "$SRC"; then bad "regressione: monsignore sconosciuto"; grep -rnP --include='*.tex' 'monsignor (?!(Giacomo |Ottavio )?(Ansaldi|Bergonzi))[A-Z][a-z]+' "$SRC" | head -3; else ok "assente: monsignore sconosciuto"; fi

# Chi sa che cosa, e quando
check_absent "Ernesto non sente mai Dio" '\\Sac\{[^}]*(ti ho sentito|l.ho sentit[oa] parlare|mi ha detto Dio)'
check_absent "la frase che manca non è mai nel libro" 'non ci credevo\. Ho detto a cento persone|perché tornino\.'
early=$(ls "$SRC"/capitoli/0[1-9]-*.tex "$SRC"/capitoli/1[01]-*.tex 2>/dev/null || true)
if [ -n "$early" ] && grep -qiE 'venti secondi' $early; then bad "venti secondi prima del cap. 12"; grep -niE 'venti secondi' $early | head -3; else ok "venti secondi solo dal cap. 12"; fi
early_i=$(ls "$SRC"/capitoli/0[1-5]-*.tex 2>/dev/null || true)
if [ -n "$early_i" ] && grep -qE '\\Irene\{[^}]*ti sento' $early_i; then bad "Irene sente Dio prima del 31 dicembre"; else ok "Irene non sente Dio prima del cap. 6"; fi
bad_pr=$(grep -lE '\\(pageref|citapagina)' -r "$SRC" --include='*.tex' | grep -vE 'prologo|/19-|epilogo' || true)
[ -z "$bad_pr" ] && ok "pagine citate solo da prologo, cap. 19, epilogo" || bad "pagine citate in: $(echo $bad_pr)"

# Logica
check_absent "T+G coerente se G vero" '(più|\+) ?G[^.]{0,40}coerente[^.]{0,30}se G è ver'
check_absent "T+Con(T) coerente solo perché T coerente" 'coerente,? anche [^.]{0,30}(più|\+) ?(la sua coerenza|Con)'
check_absent "coerente quindi incompleto" 'coerente,? quindi incomplet|sei incomplet[oa] perché sei scritt|perché sei scritt'
check_absent "Prov non è decidibile" '(la )?dimostrabilità è decidibile|decidere se una frase è dimostrabile è un conto'
check_absent "codice fiscale come numerazione" 'come (un|il) codice fiscale'
check_absent "Rosser cinque anni dopo" 'quattro anni dopo, nel 1936'
check_absent "Turing 1939, non 1938" 'Turing[^.]{0,60}1938'
check_absent "halting: nessuno poteva" '[Nn]essuno poteva (saperlo|prevederlo)?\.|Nessuno poteva\.'
check_absent "liar finto" 'mento sempre, tranne'
check_absent "Q non viene da Dio solo sa" 'Dio solo sa'
check_absent "niente analogie su morenti e malati" '(Nando|Agnese|Lucia|Lidia)[^.]{0,30}(è come G|è una teoria|è un programma|è incomplet)'
check_absent "punto 3: Dio non è il registro" '(Dio|io) (sono|è) (solo )?il registro|le frasi fuori dal registro non sono'
check_absent "Dio non legge pensieri né facce" '(so|sapevo) (cosa|che cosa) (pensi|pensavi)|ti vedo\b|ho visto la tua faccia|sentito la tua faccia'
check_absent "calco 'ipotesi giuste'" 'con le ipotesi giuste'
check_absent "niente soliloqui" 'begin\{soliloquio\}'

# Razioni (soglie assolute sul sorgente)
check_max() { # descrizione regex massimo
	local n; n=$(grep -rhoiE --include='*.tex' "$2" "$SRC" | wc -l)
	if [ "$n" -le "$3" ]; then ok "$1: $n (max $3)"; else bad "$1: $n (max $3)"; fi
}
check_exact() { # descrizione regex atteso
	local n; n=$(grep -rhoiE --include='*.tex' "$2" "$SRC" | wc -l)
	if [ "$n" -eq "$3" ]; then ok "$1: $n"; else bad "$1: $n (attesi $3)"; fi
}
check_max "Adesso ce l'ho" "Adesso ce l'ho" 12
check_max "è entrata/o" 'è entrat[ao]' 20
check_max "Pausa" '\(Pausa\.\)|did\{Pausa\.\}' 20
check_max "Va bene." 'Va bene\.' 25
check_max "Ricapitoliamo" 'Ricapitoliamo' 0
check_max "vertigine" 'vertigine' 1
check_max "frase del funerale" 'non ha più bisogno di credere' 3
check_exact "Mi accuso di" 'Mi accuso di' 3
check_exact "frase del cimitero" 'la ridirei, e stavolta la direi a te' 1
check_exact "ultima battuta" 'Per me stai in piedi lo stesso\.' 1
last_sac=$(grep -E '\\Sac\{' "$SRC/capitoli/epilogo.tex" 2>/dev/null | tail -n 1)
case "$last_sac" in *"Per me stai in piedi lo stesso."*) ok "epilogo: l'ultima battuta di Ernesto";; *) bad "epilogo: l'ultima battuta di Ernesto non è quella attesa";; esac

# Regressioni trovate al montaggio della seconda edizione (13 dicembre 2026)
check_absent "Nando sposato nel 1966, non nel 1967" 'millenovecentosessantasette|(sposat|matrimonio)[^.]{0,60}sessantasette'
check_absent "la Punto grigia è di Irene, non di Nando o Lele" 'sedile della Punto|Punto (del|di) (Nando|Lele)'
check_absent "Bruno: quarantatré lettere dal 1992" 'quaranta lettere alla Gazzetta'
check_absent "patatine: promessa del seminario, non dei funerali" "promesso tutti e due gli anni che sono morti"
check_max "Se voleva parlarmi, sapeva dove trovarmi (ritornello)" 'sapeva dove trovarmi' 2
check_absent "riga 214: è la colletta delle Ceneri, non il Salmo 51" 'Pietà di me, o Dio, nel tuo amore'
check_exact "Gödel a ventiquattro anni: promesso e mantenuto (cap. 3, 4, 9)" 'ragazzo di ventiquattro anni' 4
# Lo stesso personaggio non parla due volte di fila (nel PDF sembra un errore di stampa)
python3 - "$SRC" <<'PY' || fail=1
import re, glob, sys
pat = re.compile(r'^\\(Dio|Voce|Prete|Sac|Giulia|Bruno|Irene|Lele|Nando|Lidia|Matilde|Aldo|Vescovo|battuta\{[^}]*\})\{')
bad = 0
for f in sorted(glob.glob(sys.argv[1] + '/capitoli/*.tex')):
    prev = None
    for i, l in enumerate(open(f, encoding='utf-8'), 1):
        if not l.strip(): continue
        m = pat.match(l); sp = m.group(1) if m else None
        if sp and sp == prev: print(f'FAIL  stesso personaggio due volte di fila: {f}:{i}'); bad = 1
        prev = sp
print('OK    nessun personaggio parla due volte di fila' if not bad else '', end='\n' if not bad else '')
sys.exit(bad)
PY

# Glifi: il font della CI (fonts-ebgaramond) non ha greco né latino esteso aggiuntivo; nel testo solo fino a U+017F (trovato al montaggio: ω, ḥ, ṣ)
python3 - "$SRC" <<'PY' || fail=1
import glob, sys
ok_extra = set('«»’‘“”…')
bad = [(f, i, ch) for f in glob.glob(sys.argv[1] + '/**/*.tex', recursive=True) for i, l in enumerate(open(f, encoding='utf-8'), 1) for ch in l if ord(ch) > 0x17F and ch not in ok_extra]
for f, i, ch in bad[:5]: print(f'FAIL  glifo fuori dal font della CI {ch!r} in {f}:{i} (usa la matematica o una traslitterazione semplice)')
print('OK    nessun glifo fuori dal font della CI' if not bad else '', end='\n' if not bad else '')
sys.exit(1 if bad else 0)
PY

# La frase che manca, anche nel PDF (sillabazione e virgolette normalizzate)
python3 - "$TXT" <<'PY' || fail=1
import re, sys, unicodedata
t = open(sys.argv[1], encoding='utf-8', errors='ignore').read()
t = unicodedata.normalize('NFC', t).replace('-\n', '').replace('\u00ad', '')
t = re.sub(r'\s+', ' ', re.sub(r'[«»"“”‘’]', '', t)).lower()
bad = [s for s in ["non ci credevo. ho detto a cento persone", "dico messa come mio padre teneva i conti"] if s in t]
print('FAIL  la frase che manca compare nel PDF' if bad else 'OK    la frase che manca non è nel PDF'); sys.exit(1 if bad else 0)
PY

# Citazioni di pagina: ogni \citapagina{lab}{testo} deve stare, parola per parola, nella pagina di lab
python3 - "$PDF" <<'PY' || fail=1
import re, subprocess, sys, glob, unicodedata
pdf = sys.argv[1]
aux = open('libro/.build/main.aux', encoding='utf-8', errors='ignore').read()
pages = {m.group(1): m.group(2) for m in re.finditer(r'\\newlabel\{([^}]*)\}\{\{[^}]*\}\{([^}]*)\}', aux)}
def norm(s):
    s = unicodedata.normalize('NFC', s).replace('-\n', '').replace('\u00ad', '')
    # apostrofo tipografico (PDF) e dritto (sorgente) sono lo stesso segno; le virgolette si tolgono
    s = s.replace('’', "'").replace('‘', "'")
    s = re.sub(r'[«»"“”]', '', s); s = s.replace('\\enquote', '').replace('{', '').replace('}', '')
    return re.sub(r'\s+', ' ', s).strip()
npages = int(re.search(r'Pages:\s+(\d+)', subprocess.run(['pdfinfo', pdf], capture_output=True, text=True).stdout).group(1))
cache = {}
def page_text(i):
    if i not in cache: cache[i] = subprocess.run(['pdftotext', '-f', str(i), '-l', str(i), pdf, '-'], capture_output=True, text=True).stdout
    return cache[i]
def physical(p):
    # la prima pagina fisica >= p il cui piede (ultima riga non vuota) finisce con il numero p
    for i in range(p, npages + 1):
        lines = [l for l in page_text(i).splitlines() if l.strip()]
        m = re.search(r'(\d+)\s*$', lines[-1]) if lines else None
        if m and int(m.group(1)) == p: return i
    return None
bad = n = 0
for f in sorted(glob.glob('libro/**/*.tex', recursive=True)):
    for lab, txt in re.findall(r'\\citapagina\{([^}]*)\}\{([^}]*)\}', open(f, encoding='utf-8').read()):
        n += 1; p = pages.get(lab)
        if not p or not p.isdigit():
            print(f'FAIL  citazione {lab}: etichetta senza pagina araba'); bad = 1; continue
        # \pageref dà il numero stampato (logico); pdftotext vuole la pagina fisica.
        # Bug trovato nel test: le pagine romane dell'apparato iniziale spostano tutto.
        phys = physical(int(p))
        if phys is None:
            print(f'FAIL  citazione {lab}: pagina stampata {p} non trovata nel PDF'); bad = 1; continue
        if norm(txt) in norm(page_text(phys)): print(f'OK    citazione {lab} a pagina {p} (fisica {phys})')
        else: print(f'FAIL  citazione {lab}: non trovata a pagina {p} (fisica {phys})'); bad = 1
print(f'INFO  citazioni di pagina controllate: {n}')
sys.exit(bad)
PY
for lab in lab:primariga lab:ladro lab:candela lab:salto lab:riga1 lab:G lab:fiducia; do
	grep -q "\\\\newlabel{$lab}" libro/.build/main.aux 2>/dev/null && ok "etichetta $lab" || bad "manca l'etichetta $lab"
done

# Lunghezza per capitolo: nessun capitolo oltre 5.200 parole
for f in "$SRC"/capitoli/[0-9][0-9]-*.tex; do
	[ -f "$f" ] || continue
	if command -v detex >/dev/null; then w=$(detex "$f" | wc -w); else w=$(sed 's/\\[a-zA-Z]*//g' "$f" | wc -w); fi
	[ "$w" -le 5200 ] && ok "lunghezza $(basename "$f"): $w" || bad "lunghezza $(basename "$f"): $w > 5200"
done

# Il sito deve dichiarare il numero di pagine vero del PDF: ogni numero di pagine in index.html
# (JSON-LD numberOfPages e testo "NNN pagine") deve essere quello del PDF, e ce ne devono essere almeno due.
site_pages=$( { grep -oE '"numberOfPages"[[:space:]]*:[[:space:]]*[0-9]+' index.html | grep -oE '[0-9]+$'; grep -oE '[0-9]+[[:space:]]+pagine' index.html | grep -oE '^[0-9]+'; } )
n_site=$(printf '%s\n' "$site_pages" | grep -c . || true)
wrong=$(printf '%s\n' "$site_pages" | grep -v "^$pages$" | grep . || true)
if [ "$n_site" -ge 2 ] && [ -z "$wrong" ]; then ok "index.html: $n_site menzioni, tutte $pages pagine"; else bad "index.html: pagine dichiarate [$(echo $site_pages)] invece di $pages"; fi

# Fatti verificati in fase 2 (VERIFICA-FATTI.md): ogni errore trovato diventa un controllo
CAP="$SRC/capitoli"
need() { # descrizione file stringa-fissa minimo
	local n; n=$(grep -cF -- "$3" "$2" || true)
	if [ "$n" -ge "$4" ]; then ok "$1"; else bad "$1 (trovate $n, attese >= $4)"; fi
}
COLLETTA='O Dio, nostro Padre, concedi al popolo cristiano di iniziare con questo digiuno un cammino di vera conversione, per affrontare vittoriosamente con le armi della penitenza il combattimento contro lo spirito del male.'
need "colletta delle Ceneri completa nel cap. 9 (due volte)" "$CAP/09-ceneri.tex" "$COLLETTA" 2
need "colletta delle Ceneri identica nel registro (riga 214)" "$SRC/backmatter/registro.tex" "$COLLETTA" 1
need "unzione: prima parte della formula" "$CAP/15-sabato-santo.tex" "Per questa santa unzione e la sua piissima misericordia ti aiuti il Signore con la grazia dello Spirito Santo." 1
need "unzione: seconda parte della formula" "$CAP/15-sabato-santo.tex" "E, liberandoti dai peccati, ti salvi e nella sua bontà ti sollevi." 1
need "riga 214: stessa ora nel cap. 9 e nel registro (7.06)" "$CAP/09-ceneri.tex" "Le sette e sei." 1
need "riga 214: stessa ora nel registro" "$SRC/backmatter/registro.tex" "alle 7.06 del 18 febbraio 2026" 1
need "riga 402: la fonte nel registro è Michele, non Dio (Ernesto non sente la voce)" "$SRC/backmatter/registro.tex" "Fonte: don Michele, dal colloquio nella cappella della reposizione" 1
check_absent "riga 214 scritta a metà con i puntini (il registro la riporta intera)" "metto i puntini"
check_absent "refuso 'lo detto' per 'l'ho detto' o 'lo dico'" "Stanotte lo detto"
need "unzione: imposizione delle mani in silenzio" "$CAP/15-sabato-santo.tex" "in silenzio" 1
need "unzione: stola bianca" "$CAP/15-sabato-santo.tex" "stola bianca" 1
need "cinque che sentono la voce a Capodanno (Lele no)" "$CAP/06-te-deum.tex" "Sono cinque persone che dicono di sentire la stessa cosa" 1
check_absent "formula d'unzione sbagliata ('e per la sua piissima')" "e per la sua piissima"
if grep -qi "stola viola" "$CAP/15-sabato-santo.tex"; then bad "stola viola nell'unzione (cap. 15)"; else ok "nessuna stola viola nell'unzione"; fi
check_absent "scuse 'a Pasqua' nel cap. 19 (fu la notte del giovedì santo)" "scusa a Pasqua"
check_absent "Robinson datato 1950 (Q è in TMR 1953)" "Robinson[^.]{0,60}(1950|millenovecentocinquanta)"
check_absent "capelli 'al centimetro' (sono per centimetro quadrato)" "capelli al centimetro"
need "capelli per centimetro quadrato (cap. 9)" "$CAP/09-ceneri.tex" "per centimetro quadrato" 1
check_absent "Karim che dice 'diciamo lo stesso'" "diciamo lo stesso"
check_absent "anno della prima edizione inventato" "pubblicata nel 2025|prima edizione[^.]{0,30}(2025|duemilaventicinque)"
check_absent "irreperibili contati diversamente da undici" "(quattro|cinque|sei|sette|otto|nove|dieci|dodici) irreperibili"
check_absent "qualcuno che dice di aver sentito 'davvero' la voce (Lele mentiva)" "l'ho sentit[oa] davvero"
check_absent "Morgenstern citato come parole testuali" "Morgenstern[^.]{0,80}(disse|scrisse): «"
# Due battute sulla stessa riga: un comando di personaggio a metà riga è un errore di montaggio
mid=$(grep -rnE --include='*.tex' '[^[:space:]]\\(Prete|Sac|Dio|Voce|Giulia|Bruno|Irene|Lele|Nando|Lidia|Matilde|Aldo|Vescovo)\{' "$CAP" | grep -v '^[^:]*:[0-9]*:%' || true)
[ -z "$mid" ] && ok "nessuna battuta incollata a metà riga" || { bad "battute a metà riga"; echo "$mid" | head -3; }

# Indice: sei parti, ognuna una volta sola
np=$(grep -c '{part}' libro/.build/main.toc 2>/dev/null || echo 0)
if [ "$np" -eq 6 ]; then ok "indice: 6 parti"; else bad "indice: $np voci di parte (attese 6)"; fi

# Invito: le regole della chat sono le 17 regole di Dio della bibbia
if [ -f "$SRC/backmatter/invito.tex" ]; then
	nr=$(grep -c '^\\item' "$SRC/backmatter/invito.tex")
	[ "$nr" -eq 17 ] && ok "invito: 17 regole" || bad "invito: $nr regole (attese 17)"
fi

# Bibliografia: solo voci verificate, almeno 11, ognuna con la sua riga di verifica
BIB="$SRC/backmatter/bibliografia.tex"
nb=$(grep -c '\\bibitem' "$BIB")
if [ "$nb" -ge 11 ]; then ok "bibliografia: $nb voci"; else bad "bibliografia: $nb voci (< 11)"; fi
if grep -qi "da verificare" "$BIB"; then bad "bibliografia contiene 'da verificare'"; else ok "bibliografia senza voci non verificate"; fi
VER=$(ls "$SRC/backmatter/VERIFICA-BIBLIO.md" docs/VERIFICA-BIBLIO.md 2>/dev/null | head -n 1)
if [ -n "$VER" ]; then
	miss=$(grep -o '\\bibitem{[^}]*}' "$BIB" | sed 's/.*{\(.*\)}/\1/' | while read -r k; do grep -q "| $k |" "$VER" || echo "$k"; done)
	[ -z "$miss" ] && ok "bibliografia: ogni voce ha la verifica in $VER" || bad "voci senza verifica: $(echo $miss)"
else
	bad "manca VERIFICA-BIBLIO.md (libro/backmatter/ o docs/)"
fi

# Fase 3 (swarm di lettori avversari, FINALE/swarm/DECISIONI.md): ogni classe di errore diventa un controllo
CAP="$SRC/capitoli"
check_absent "punto fisso: Dio non è (né era) il registro" "([Dd]io|[Ii]o|[Ii]eri|[Ss]tasera|[Oo]ggi|[Dd]omani) (sono|ero|sarò|è|era|sarà) (solo )?il registro"
check_absent "G_214 non è 'la frase della riga 214'" "frase della riga duecentoquattordici"
n214=$(grep -c "riga duecentoquattordici" "$CAP"/1[2-8]-*.tex | awk -F: '{s+=$2} END{print s+0}')
[ "$n214" -eq 0 ] && ok "dopo il cap. 11 nessuno parla di T_214 come registro corrente" || bad "riga duecentoquattordici nei capp. 12-18: $n214"
check_absent "riga 731 senza indice" "registro di Dio è coerente"
need "riga 731 con indice (cap. 19)" "$CAP/19-cristo-re.tex" "Il registro di Dio fino alla riga settecentotrenta è coerente. Lo credo." 1
check_absent "fermata→incompletezza: basta la coerenza" "(serve|richiede|ci vuole)[^.]{0,80}(sia corretta, non|dimostri solo frasi vere)"
fef=$(awk 'BEGIN{RS=""} /Feferman/ && !/riflession|fiducia|bibitem/ {print FILENAME}' $(find "$SRC" -name '*.tex'))
[ -z "$fef" ] && ok "Feferman sempre con la riflessione" || bad "Feferman senza riflessione: $fef"
need "D2/D3 in forma interna (cap. 13)" "$CAP/13-le-palme.tex" "il registro dimostra che, se certifica" 1
check_absent "Presburger: barrare il prodotto non completa il canone" "candidato alla completezza|per tornare complet|di nuovo complet"
check_absent "prova ontologica: logica modale di ordine superiore" "modale del secondo ordine"
check_absent "Löb: niente 'vero' dentro il registro" "allora questa frase è vera"
check_absent "lavagna: ipotesi vaga" "se qualcuno è coerente"
# Liturgia
for f in 04-gaudete 09-ceneri 10-commissione 11-un-altro-giro 12-laetare 13-le-palme; do
	if grep -qw "Gloria" "$CAP/$f.tex"; then bad "Gloria in Avvento/Quaresima: $f"; grep -nw Gloria "$CAP/$f.tex" | head -2; else ok "niente Gloria in $f"; fi
done
need "Fil 4,4 nella CEI 2008" "$CAP/04-gaudete.tex" "Siate sempre lieti nel Signore, ve lo ripeto: siate lieti." 1
need "formula delle Ceneri (Messale)" "$CAP/09-ceneri.tex" "Ricordati, uomo, che polvere tu sei e in polvere ritornerai." 1
need "formula di san Biagio con la chiusa trinitaria" "$CAP/08-candelora.tex" "dal mal di gola e da ogni altro male. Nel nome del Padre e del Figlio e dello Spirito Santo." 3
check_absent "ceneri sulla fronte (in Italia si impongono sul capo)" "cenere (un po' storta )?(sulla|in) fronte|portate in fronte"
check_absent "Cristo Re 2026 è anno A (Mt 25), non Gv 18" "regno non è di questo mondo"
check_absent "decreto: dopo le Norme DDF 2024 il vescovo non dichiara autentiche le voci" "dichiara autentiche"
check_absent "L'eterno riposo: 'splenda a lui'" "splenda ad esso"
check_absent "sigillo: nessun confessore dice 'non faccio nomi'" "Non faccio nomi"
check_absent "la curia non paga il gasolio" "lo paga la curia"
# Continuità (anche scripts/controlli-continuita.py)
if python3 scripts/controlli-continuita.py "$SRC" > /tmp/cc.out; then ok "controlli di continuità: $(tail -1 /tmp/cc.out)"; else bad "controlli di continuità"; cat /tmp/cc.out | head -8; fi
check_absent "rivelazione solo al cap. 19: niente 'non credevo' prima" "che non credevo|non ci credeva\."
check_absent "Bruno: undici lettere pubblicate, mai 'mai pubblicate'" "mai pubblicate"
check_absent "Ernesto in pensione dal 2009" "Nel 2012 ho contato"
check_absent "portacandele al cimitero" "lucine del portacandele si vedono"
# Redazione
q=$(grep -l '"' "$CAP"/*.tex || true); [ -z "$q" ] && ok "nessuna virgoletta dritta nei capitoli" || bad "virgolette dritte in: $q"
e=$(grep -c '\.\.\.' "$CAP"/*.tex | awk -F: '{s+=$2} END{print s+0}'); [ "$e" -eq 0 ] && ok "puntini: solo …" || bad "puntini '...' : $e"
check_absent "brioche, non cornetto" "cornett[oi]"
check_absent "niente 'ciò' veneto" "\bciò[,.]"
g=$(grep -n "gnocco" "$CAP"/*.tex | grep -v '\\Lele{' || true); [ -z "$g" ] && ok "'il gnocco' solo in bocca a Lele" || bad "gnocco fuori da Lele: $g"
check_absent "ed eufonica davanti a Ernesto" "(^|[^[:alpha:]])[Ee] Ernesto"
pied=$(cat $(ls "$CAP"/*.tex | grep -v epilogo) | grep -oE "(sta|stia|stanno|stare|stava|sto|stai) in piedi" | wc -l)
fis=$(cat "$CAP"/*.tex | grep -oE "Stai in piedi da un'ora|Sto bene in piedi" | wc -l)
pm=$((pied - fis)); [ "$pm" -le 12 ] && ok "'in piedi' (coerente) prima dell'epilogo: $pm ≤ 12" || bad "'in piedi' metaforico: $pm > 12"
ls_=$(grep -o "lo stesso\." "$CAP/epilogo.tex" | wc -l); [ "$ls_" -le 2 ] && ok "epilogo: 'lo stesso.' $ls_ ≤ 2 (con l'ultima riga)" || bad "epilogo: 'lo stesso.' $ls_ volte"
cg=$(cat "$CAP"/*.tex | grep -o "mio cognato" | wc -l); [ "$cg" -le 7 ] && ok "'mio cognato' $cg ≤ 7" || bad "'mio cognato' $cg"
last=$(grep -v '^[[:space:]]*$' "$CAP/epilogo.tex" | tail -1)
[ "$last" = '\Sac{Per me stai in piedi lo stesso.}' ] && ok "ultima riga del libro intatta" || bad "ultima riga cambiata: $last"
check_absent "frase mancante: nessun frammento" "mia madre ti vedeva|io non vedevo niente|come mio padre teneva i conti"
# Percorso: ogni A.n citato esiste, e il titolo tra parentesi è quello della sezione
if python3 - "$SRC" <<'PY'
import re,sys,glob
src=sys.argv[1]
app=open(src+'/backmatter/appendice.tex').read()
tit=[t.lower() for t in re.findall(r'\\section\{([^}]*)\}',app)]
bad=0
for f in glob.glob(src+'/**/*.tex',recursive=True):
    s=open(f).read()
    for m in re.finditer(r'\bA\.(\d+)\b(?:\s*\(([^)]*)\))?',s):
        n=int(m.group(1))
        if n<1 or n>len(tit): print('A.%d non esiste (%s)'%(n,f)); bad=1; continue
        if m.group(2):
            w=re.sub(r'[^a-zà-ù ]','',m.group(2).lower()).split()
            if w and w[0][:5] not in tit[n-1]: print('A.%d (%s) ma la sezione è «%s» (%s)'%(n,m.group(2),tit[n-1],f)); bad=1
sys.exit(bad)
PY
then ok "rimandi A.n: esistono e hanno il titolo giusto"; else bad "rimandi A.n"; fi
if python3 scripts/controllo-pagine.py "$PDF" > /tmp/cp.out; then ok "citazioni di pagina sul PDF: $(tail -1 /tmp/cp.out)"; else bad "citazioni di pagina"; cat /tmp/cp.out | head -5; fi
need "chi è chi nel retro" "$SRC/main.tex" "\input{backmatter/chiechi}" 1

rm -f "$TXT"
exit $fail
