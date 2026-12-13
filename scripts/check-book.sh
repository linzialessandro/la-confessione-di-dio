#!/usr/bin/env bash
# Controlli automatici sul libro. Uso: bash scripts/check-book.sh [percorso/del.pdf]
# Richiede un build già fatto (bash scripts/build-pdf.sh --check) per il log LaTeX.
set -uo pipefail
cd "$(dirname "$0")/.."
PDF="${1:-libro/.build/main.pdf}"
LOG="libro/.build/main.log"
MIN_WORDS="${MIN_WORDS:-65000}"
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
	if [ "$n" -eq 0 ]; then ok "log: nessun '$pat'"; else bad "log: $n volte '$pat'"; fi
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
check_absent "anni dalla tesi: sono ventidue, non venticinque" "venticinque anni fa"
check_absent "Henkin: anno non verificato" "Henkin nel 1952"
[ -d "$SRC/capitoli/giorni" ] && check_absent "Rina sepolta il mattino della prima notte, non il giorno dopo" "domattina viene sepolta"  # solo con le scene del giorno
[ -d "$SRC/capitoli/giorni" ] && check_absent "don Aldo sapeva della tesi" "Questo non l'ho detto a nessuno"  # solo con le scene del giorno
check_absent "mentitore presentato come frase di Gödel" "frase di Gödel è il (paradosso del )?mentitore"
check_absent "'ogni sistema abbastanza complesso è incompleto'" "abbastanza complesso è incompleto"
check_absent "lineette come trattino di dialogo" "—"

check_absent "figlio di Ernesto morto nel 1994 (con 'trent'anni' di candele deve essere 1988)" "febbre, nel 1994|sei anni, 1994"
check_absent "don Aldo ha ottantotto anni, non ottantanove" "Ottantanove anni"
check_absent "il parroco di San Rocco non si chiama Paolo (è il nome del figlio di Ernesto)" "don Paolo di San Rocco"
check_absent "Giulia non era al bar venerdì con Aldo" "a Giulia venerdì, al bar"

[ -d "$SRC/capitoli/giorni" ] && check_absent "Lucas già discusso con Giulia domenica: la decima notte non può dirlo nuovo" "ho sempre voluto discutere con qualcuno"  # solo con le scene del giorno
check_absent "voto di laurea su 30 invece che su 110" "Trenta su trenta|Mi diede trenta"

# Il sito deve dichiarare il numero di pagine vero del PDF
for want in "Seconda edizione (2026), $pages pagine" "\"numberOfPages\": $pages,"; do
	if grep -qF "$want" index.html; then ok "index.html: $want"; else bad "index.html non dice: $want"; fi
done

# Indice: ogni parte una volta sola (bug: voci doppie da \part* più \addcontentsline)
np=$(grep -c '{part}' libro/.build/main.toc 2>/dev/null || echo 0)
if [ "$np" -eq 3 ]; then ok "indice: 3 parti"; else bad "indice: $np voci di parte (attese 3)"; fi

# Bibliografia: solo voci verificate, almeno 11
nb=$(grep -c '\\bibitem' libro/backmatter/bibliografia.tex)
if [ "$nb" -ge 11 ]; then ok "bibliografia: $nb voci"; else bad "bibliografia: $nb voci (< 11)"; fi
if grep -qi "da verificare" libro/backmatter/bibliografia.tex; then bad "bibliografia contiene 'da verificare'"; else ok "bibliografia senza voci non verificate"; fi

rm -f "$TXT"
exit $fail
